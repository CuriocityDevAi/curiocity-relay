// M3-1218-A · U10 · 가짜 WhatsApp(Cloud API 모양) 통로.
// 나가는 쪽: 앱이 `POST /<버전>/<보내는 번호 id>/messages` 로 보내는 글 · 버튼 · 목록을 받아 성공 답을 주고 말 목록에 쌓는다.
// 들어오는 쪽: 손님 · 직원 말을 앱 웹훅 모양 요청으로 만들어 준다(보내는 주소는 설정 chat.channel.inbound).
// 말 목록 모양 = U9 대화 레인(lanes/chat/model.mjs)의 { at, from, to, kind, text|buttons|list } + thread · id.
// 참가자 · 번호 · 경로는 전부 레인 설정에서 온다. 번호는 참가자 칸의 시험 번호만 받는다(실번호 0).
import crypto from 'node:crypto';

const TEST_MARK = /시험|test|sim/i;
/**
 * 시험 번호 무늬: 국가 번호(1~3자리) 바로 뒤가 000 (예 +62 000 0000 0001). 실번호는 이 자리에 0 이 셋 오지 않는다.
 * 표시("(시험 번호)")만 붙인 실번호를 걸러 내려고 표시와 무늬를 둘 다 본다(M3-1218-C nit 1).
 */
export const TEST_NUMBER = /^\d{1,3}000\d{4,}$/;
/** 참가자 주소가 시험 번호인가: 표시 + 무늬 둘 다. */
export const isTestNumber = (address) => TEST_MARK.test(String(address ?? '')) && TEST_NUMBER.test(digitsOf(address));

/** "+62 000 0000 0001 (시험 번호)" → "6200000000001" */
export const digitsOf = (address) => String(address ?? '').replace(/\(.*?\)/g, '').replace(/\D/g, '');

/**
 * 레인 목록에서 이 가짜를 쓰는 대화 레인을 찾고 참가자 번호표를 만든다.
 * 번호가 시험 번호로 표시되지 않았으면 띄우지 않는다(실번호 의심).
 */
export function channelOf(lanes, fakeName) {
  const lane = (lanes || []).find((l) => l?.kind === 'chat' && l.chat?.channel?.fake === fakeName);
  if (!lane) throw new Error(`가짜 ${fakeName} 을 쓰는 대화 레인(chat.channel.fake)이 없다`);
  const participants = lane.chat.participants || [];
  const app = participants.filter((p) => p.role === 'app');
  if (app.length !== 1) throw new Error(`레인 ${lane.id}: role "app" 참가자가 1명이어야 한다(지금 ${app.length})`);
  const byNumber = new Map();
  for (const p of participants) {
    if (p.role === 'app' || p.address == null) continue;
    if (!TEST_MARK.test(String(p.address))) throw new Error(`레인 ${lane.id}: 참가자 ${p.id} 번호가 시험 번호로 표시되지 않았다(실번호 의심 · 띄우지 않음)`);
    const n = digitsOf(p.address);
    if (!n) throw new Error(`레인 ${lane.id}: 참가자 ${p.id} 번호를 못 읽었다`);
    if (!TEST_NUMBER.test(n)) throw new Error(`레인 ${lane.id}: 참가자 ${p.id} 번호 ${n} 가 시험 번호 무늬(국가번호 뒤 000)가 아니다(표시만 붙인 실번호 의심 · 띄우지 않음)`);
    byNumber.set(n, p.id);
  }
  return { lane, appId: app[0].id, byNumber, threads: lane.chat.channel.threads || 'one', inbound: lane.chat.channel.inbound || null };
}

/** 줄기 열쇠. per_pair = 두 참가자 짝마다 따로 · 그 밖 = 하나. */
export function threadKey(mode, a, b) {
  return mode === 'per_pair' ? [a, b].sort().join('~') : 'all';
}

/** Cloud API 보내기 몸통 → 말 한 개(at · from · to 빼고). 모르는 type 이면 null. */
export function messageFromSend(body) {
  if (!body || typeof body !== 'object') return null;
  if (body.type === 'text' || (body.type == null && body.text)) return { kind: 'text', text: String(body.text?.body ?? '') };
  if (body.type === 'interactive') {
    const it = body.interactive || {};
    const text = String(it.body?.text ?? '');
    if (it.type === 'button') {
      return { kind: 'button', text, buttons: (it.action?.buttons || []).map((b) => ({ id: b?.reply?.id ?? null, title: b?.reply?.title ?? '' })) };
    }
    if (it.type === 'list') {
      return {
        kind: 'list', text,
        list: {
          button: it.action?.button ?? '',
          sections: (it.action?.sections || []).map((s) => ({
            title: s?.title ?? '',
            rows: (s?.rows || []).map((r) => ({ id: r?.id ?? null, title: r?.title ?? '', ...(r?.description ? { description: r.description } : {}) })),
          })),
        },
      };
    }
  }
  return null;
}

/**
 * 가짜 만들기(hub 가 부른다).
 * @param fake  readFakes 한 칸
 * @param ctx   { lanes, now(), nextId(prefix), record(entry), fail(entry) }
 */
export function createWhatsappFake(fake, ctx) {
  const ch = channelOf(ctx.lanes, fake.name);
  const messages = [];
  const push = (m) => { messages.push(m); ctx.record({ kind: 'message', message: m }); return m; };

  function handle(req) {
    const m = /^\/[^/]+\/([^/]+)\/messages\/?$/.exec(req.path);
    if (req.method !== 'POST' || !m) return null; // hub 가 "모르는 길" 로 빨강
    const body = req.json;
    const to = digitsOf(body?.to);
    const who = ch.byNumber.get(to);
    if (!who) {
      ctx.fail({ reason: '시험 번호 아님', to: String(body?.to ?? '') });
      return { status: 400, body: { error: { message: 'sim fake: 시험 번호가 아니다', code: 131030 } } };
    }
    const msg = messageFromSend(body);
    if (!msg) {
      ctx.fail({ reason: '모르는 메시지 종류', type: String(body?.type ?? '') });
      return { status: 400, body: { error: { message: 'sim fake: 모르는 메시지 종류', code: 100 } } };
    }
    const id = ctx.nextId('wamid.SIM');
    push({ id, at: ctx.now(), from: ch.appId, to: [who], thread: threadKey(ch.threads, ch.appId, who), status: 'sent', ...msg });
    return { status: 200, body: { messaging_product: 'whatsapp', contacts: [{ input: String(body.to), wa_id: to }], messages: [{ id }] } };
  }

  /**
   * 사람 말 → 앱 웹훅 요청(Cloud API webhook 모양). 말 목록에도 쌓는다.
   * @param who   참가자 id(human_sim)
   * @param say   { text } | { reply: { id, title } }(버튼 · 목록 고름) · reply.kind = 'button'|'list'
   * @param opts.baseUrl  앱 주소(backend) · opts.secret 시험용 서명 열쇠(있으면 X-Hub-Signature-256)
   */
  function inbound(who, say, { baseUrl, secret = null } = {}) {
    const entry = [...ch.byNumber].find(([, id]) => id === who);
    if (!entry) throw new Error(`참가자 ${who} 는 번호 있는 사람 참가자가 아니다`);
    if (!ch.inbound?.path || /TODO/.test(ch.inbound.path)) throw new Error('chat.channel.inbound.path 가 비었다');
    if (!baseUrl) throw new Error('inbound: baseUrl(앱 주소) 이 없다');
    const [number] = entry;
    const id = ctx.nextId('wamid.SIM-IN');
    const at = ctx.now();
    const ts = String(Math.floor(Number(new Date(at)) / 1000));
    let waMsg;
    let logMsg;
    if (say?.reply) {
      const kind = say.reply.kind === 'list' ? 'list_reply' : 'button_reply';
      waMsg = { type: 'interactive', interactive: { type: kind, [kind]: { id: say.reply.id, title: say.reply.title } } };
      logMsg = { kind: 'text', text: String(say.reply.title ?? ''), reply_to: say.reply.id };
    } else {
      waMsg = { type: 'text', text: { body: String(say?.text ?? '') } };
      logMsg = { kind: 'text', text: String(say?.text ?? '') };
    }
    const body = {
      object: 'whatsapp_business_account',
      entry: [{ id: 'SIM-WABA', changes: [{ field: 'messages', value: {
        messaging_product: 'whatsapp',
        metadata: { display_phone_number: 'SIM', phone_number_id: 'SIM-PHONE' },
        contacts: [{ profile: { name: who }, wa_id: number }],
        messages: [{ from: number, id, timestamp: ts, ...waMsg }],
      } }] }],
    };
    const raw = JSON.stringify(body);
    const headers = { 'content-type': 'application/json' };
    if (secret) headers['x-hub-signature-256'] = `sha256=${crypto.createHmac('sha256', secret).update(raw).digest('hex')}`;
    push({ id, at, from: who, to: [ch.appId], thread: threadKey(ch.threads, who, ch.appId), ...logMsg });
    const url = new URL(ch.inbound.path, baseUrl).toString();
    return { method: ch.inbound.method || 'POST', url, headers, body: raw };
  }

  return {
    handle,
    inbound,
    /** 말 목록(복사본) */
    messages: () => messages.map((m) => structuredClone(m)),
    /** 줄기별 말 목록 */
    threads: () => messages.reduce((acc, m) => { (acc[m.thread] ||= []).push(structuredClone(m)); return acc; }, {}),
  };
}

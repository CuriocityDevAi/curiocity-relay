#!/usr/bin/env node
// scripts/sim-channel-watch.mjs — M1-1216-C · 설계심 채널 감시 장치 1단계.
// 채널(curiocity-sim-channel)에 새로 들어온 실패 케이스(fails/FC-…) · 말풍선(bubbles/BB-…)을 찾아
// relay queue/<허브>/<ID>.md 정형 일감으로 바꿔 쉬는 허브에 넣는다. 토큰 0 · LLM 호출 없음.
// 2단계(M1-1217-TA · M1-1217-UA): 채널에 intake/<app>/<id>.json(접수 → 작업 중/막힘 → 답 옴)과 intake/_watch.json(살아 있음)을 남긴다.
//   설계심 화면(M0-1217-PA)은 이 파일만 읽는다. 답 · 제안의 answered 는 scripts/sim-reply.mjs 가 쓴다.
//
// 끄는 법 (셋 다 재부팅 뒤에도 꺼진 채 — 꺼져 있으면 pull 도 쓰기도 안 함 · ①② 먼저):
//   ① ds watch off                     (= 아래 OFF 파일을 만든다 · 파일이라 재부팅에도 남음)
//   ② touch ~/.hub-runner/sim-watch/OFF
//   ③ bash scripts/sim-channel-watch-install.sh --remove   (launchd 에서 내리고 plist 삭제 · 또는 launchctl unload -w <plist>)
//   ✖ -w 없는 `launchctl unload <plist>` 는 plist 가 남아 재로그인·재부팅 때 다시 켜지므로 쓰지 않는다(R0-1217-A B2)
//
// CLI:
//   node sim-channel-watch.mjs run        한 번 돌기 (launchd 가 2분마다)
//   node sim-channel-watch.mjs run --dry-run   한 번 돌되 채널 · relay 에 push 안 함 · 상태 안 남김 (SIM_WATCH_HOME 을 따로 주면 설치본과 안 겹침)
//   node sim-channel-watch.mjs on|off|status
//
// 환경변수 (시험용으로 바꿀 수 있음):
//   SIM_WATCH_HOME          상태 폴더 (기본 ~/.hub-runner/sim-watch) — state.json · OFF · lock · channel/ · relay/ (감시 장치 전용 clone)
//   SIM_WATCH_CHANNEL_REPO  채널 주소 (기본 GitHub curiocity-sim-channel)
//   SIM_WATCH_RELAY_REPO    relay 주소 (기본 GitHub curiocity-relay)
//   SIM_WATCH_NOW           지금 시각(ms) · SIM_WATCH_LAUNCHD=skip (status 가 launchctl 을 안 봄)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const TPL = path.join(HERE, 'sim-watch-templates');
export const LABEL = 'com.curiocity.sim-channel-watch';
export const PER_RUN = 3;
export const PER_HOUR = 6;
export const EXCLUDED_HUBS = new Set(['r0']); // R0 = 리뷰 전용
// 오케가 손으로 이미 발부한 것(M1-1216-B) — 처음 켤 때 채널에 없어도 반드시 '본 것'
export const ALREADY_ISSUED = ['FC-20261217-0231-c268', 'BB-20261217-0231-5e5e'];
const HOUR = 3600_000;

export function config(env = process.env) {
  const home = env.SIM_WATCH_HOME ?? path.join(os.homedir(), '.hub-runner', 'sim-watch');
  return {
    home,
    off: path.join(home, 'OFF'),
    state: path.join(home, 'state.json'),
    lock: path.join(home, 'lock'),
    channelDir: path.join(home, 'channel'),
    relayDir: path.join(home, 'relay'),
    channelRepo: env.SIM_WATCH_CHANNEL_REPO ?? 'https://github.com/CuriocityDevAi/curiocity-sim-channel.git',
    relayRepo: env.SIM_WATCH_RELAY_REPO ?? 'https://github.com/CuriocityDevAi/curiocity-relay.git',
    now: () => (env.SIM_WATCH_NOW ? Number(env.SIM_WATCH_NOW) : Date.now()),
    launchd: env.SIM_WATCH_LAUNCHD !== 'skip',
    // 채널 레코드에 app_id · app 이 없을 때 쓰는 앱 이름표 (코드에 앱 이름을 박지 않음 · '_' 로 시작 = 앱이 아닌 자리)
    defaultApp: safeApp(env.SIM_WATCH_DEFAULT_APP) ?? '_unknown',
    dryRun: false, // run --dry-run: 채널 · relay 에 push 안 함 · 상태 안 남김 (읽기 · 로그만)
  };
}

// ── 순수 함수 ────────────────────────────────────────────────────────────────
const readJson = (f, dflt = null) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return dflt; } };
const ID_RE = /^(FC|BB)-\d{8}-\d{4}-[0-9a-z]+$/i;

/** 채널 체크아웃에서 실패 케이스 · 말풍선을 읽는다. _test/ 는 뺀다. */
export function scanChannel(dir) {
  const fails = [], bubbles = [];
  let names = [];
  try { names = fs.readdirSync(path.join(dir, 'fails')); } catch { /* 없음 */ }
  for (const n of names) {
    if (!ID_RE.test(n)) continue;
    const c = readJson(path.join(dir, 'fails', n, 'case.json'));
    if (c) fails.push({ ...c, id: c.id ?? n, _path: `fails/${n}/case.json` });
  }
  try { names = fs.readdirSync(path.join(dir, 'bubbles')); } catch { names = []; }
  for (const n of names) {
    if (!n.endsWith('.json') || !ID_RE.test(n.slice(0, -5))) continue;
    const b = readJson(path.join(dir, 'bubbles', n));
    if (b) bubbles.push({ ...b, id: b.id ?? n.slice(0, -5), _path: `bubbles/${n}` });
  }
  return { fails, bubbles };
}

/**
 * 말풍선이 제안(시안) 위에 달렸으면 {bubble, n} · 아니면 null.
 * 새 모양 = 말풍선의 on_proposal · 옛 모양 = 가리킨 부품 testid[] / targets[] 중 하나의 proposal (M2-1217-AH).
 */
export function proposalOf(b) {
  const ok = (p) => (p && typeof p === 'object' && (p.bubble || p.n != null) ? { bubble: p.bubble ?? null, n: p.n ?? null } : null);
  if (ok(b?.on_proposal)) return ok(b.on_proposal);
  for (const x of [...(Array.isArray(b?.testid) ? b.testid : []), ...(Array.isArray(b?.targets) ? b.targets : [])]) {
    if (ok(x?.proposal)) return ok(x.proposal);
  }
  return null;
}

/** 새 항목 = 일감 1건씩. kind: fail-proposal | fail-issue | re-proposal | bubble
 *  우선순위: 실패 케이스에 묶임(fail-proposal · fail-issue) > 제안 위 말풍선(re-proposal) > 말풍선만(bubble) */
export function newItems({ fails, bubbles }, seen) {
  const items = [], taken = new Set();
  const byId = Object.fromEntries(bubbles.map((b) => [b.id, b]));
  for (const c of fails) {
    if (seen[c.id]) continue;
    const bs = (c.bubbles ?? []).map((x) => ({ ...(byId[x.id] ?? {}), ...x }));
    for (const b of bs) taken.add(b.id);
    const want = Boolean(c.want_proposal ?? bs.some((b) => b.want_proposal));
    items.push({ key: c.id, kind: want ? 'fail-proposal' : 'fail-issue', fc: c, bubbles: bs, at: c.at ?? '', paths: [c._path, ...bs.map((b) => byId[b.id]?._path).filter(Boolean)] });
  }
  for (const b of bubbles) {
    if (seen[b.id] || taken.has(b.id)) continue;
    const fc = b.fail_case_id ? fails.find((c) => c.id === b.fail_case_id) ?? { id: b.fail_case_id } : null;
    const kind = fc ? (b.want_proposal ? 'fail-proposal' : 'fail-issue') : proposalOf(b) ? 're-proposal' : 'bubble';
    items.push({ key: b.id, kind, fc, bubbles: [b], at: b.at ?? '', paths: [b._path] });
  }
  return items.sort((a, b) => String(a.at).localeCompare(String(b.at)) || a.key.localeCompare(b.key));
}

/** 한 항목의 id 전부 (key 먼저 · 딸린 말풍선 · 중복 없음) */
export const itemIds = (it) => [...new Set([it.key, ...it.bubbles.map((b) => b.id).filter(Boolean)])];

/** 모든 FC · BB id (처음 켤 때 '본 것' 표시용) */
export function allIds({ fails, bubbles }) {
  const ids = new Set(ALREADY_ISSUED);
  for (const c of fails) { ids.add(c.id); for (const b of c.bubbles ?? []) ids.add(b.id); }
  for (const b of bubbles) ids.add(b.id);
  return [...ids];
}

/** 쉬는 허브(current 없음) 중 큐 최단 → 없으면 (큐 + 돌고 있는 1) 최단. R0 제외. 같으면 이름 순. */
export function pickHub(status, pending) {
  const hubs = new Set([...Object.keys(status?.hubs ?? {}), ...Object.keys(pending)].filter((h) => /^[a-z]\d+$/.test(h) && !EXCLUDED_HUBS.has(h)));
  const rows = [...hubs].map((h) => ({ h, busy: Boolean(status?.hubs?.[h]?.current), q: pending[h] ?? 0 }));
  if (!rows.length) return null;
  const idle = rows.filter((r) => !r.busy && r.q === 0);
  const pool = idle.length ? idle : rows;
  pool.sort((a, b) => (a.q + a.busy) - (b.q + b.busy) || a.h.localeCompare(b.h));
  return pool[0].h;
}

const lettersToN = (s) => [...s].reduce((n, ch) => n * 26 + (ch.charCodeAt(0) - 64), 0);
const nToLetters = (n) => { let s = ''; while (n > 0) { const r = (n - 1) % 26; s = String.fromCharCode(65 + r) + s; n = Math.floor((n - 1) / 26); } return s; };
/** used = 이미 쓰인 이름들(파일명 등) → 그 날의 다음 알파벳 ID (A…Z 다음 AA…) */
export function nextId(hub, mmdd, used) {
  const pre = `${hub.toUpperCase()}-${mmdd}-`;
  let max = 0;
  for (const u of used) {
    const m = new RegExp(`^${pre}([A-Z]+)(?![A-Za-z])`).exec(u);
    if (m) max = Math.max(max, lettersToN(m[1]));
  }
  return pre + nToLetters(max + 1);
}

export function mmddWIB(ms) {
  const d = new Date(ms + 7 * HOUR); // Air · Kyu = WIB(+07) — 큐 ID 날짜 규칙과 같게
  return String(d.getUTCMonth() + 1).padStart(2, '0') + String(d.getUTCDate()).padStart(2, '0');
}
export function stampWIB(ms) {
  if (!Number.isFinite(ms)) return '시각 모름'; // 채널 파일의 at 이 깨져 있어도 한 차례 전체가 멈추지 않게
  const d = new Date(ms + 7 * HOUR).toISOString();
  return `${d.slice(0, 10)} ${d.slice(11, 16)} WIB`;
}

let maskPhones = (t) => String(t).replace(/(\+?62|0)8[\d\s.-]{7,}\d/g, '[전화번호 가림]');
try { ({ maskPhones } = await import('../sim/core/store/outbox.mjs')); } catch { /* 위의 단순 가림으로 */ }
{ const m0 = maskPhones; maskPhones = (t) => m0(String(t)).replace(/(\+?82[\s.-]?|0)1[016789][\s.-]?\d{3,4}[\s.-]?\d{4}/g, '[전화번호 가림]'); } // 한국형 010-… 도(nit 5)
const quote = (t) => maskPhones(String(t)).split('\n').map((l) => `> ${l}`).join('\n');
const KIND_LABEL = { 'fail-proposal': '실패 케이스 · 화면 제안 받기', 'fail-issue': '실패 케이스 · 이슈만', 're-proposal': '제안 위 말풍선 · 다시 제안', bubble: '말풍선만' };
const TPL_OF = { 'fail-proposal': 'fail-proposal.md', 're-proposal': 're-proposal.md' }; // 나머지 = diagnose.md

/** re-proposal 템플릿 값: 부모 말풍선(chain_from_bubble_id → on_proposal.bubble) · 제안 번호 · 시안 경로(채널 안 상대 경로) · 새 말 원문 */
function reProposalVars(b) {
  const p = proposalOf(b) ?? {};
  const parent = b?.chain_from_bubble_id || p.bubble || null;
  const n = p.n ?? null;
  const ok = (x) => typeof x === 'string' && ID_RE.test(x);
  return {
    PARENT_ID: ok(parent) ? parent : '(모름)',
    PROPOSAL_N: n != null && /^\d+$/.test(String(n)) ? String(n) : '(모름)',
    SIAN_PATH: ok(p.bubble) && n != null && /^\d+$/.test(String(n)) ? `proposals/${p.bubble}/${n}/index.html` : '(모름)',
    ON_TOP_OF: ok(p.bubble) && n != null ? `${p.bubble}/${n}` : '(모름)',
    NEW_TEXT: b?.text || b?.expected ? [b.text ? quote(b.text) : null, b.expected ? `바라는 것:\n${quote(b.expected)}` : null].filter(Boolean).join('\n\n') : '> (글 없음 — 채널 파일을 직접 볼 것)',
  };
}

/** 일감 본문 (머리 + 종류별 몸 + 상시 조항) */
export function renderTask({ id, hub, item, commit, tplDir = TPL }) {
  const t = (n) => fs.readFileSync(path.join(tplDir, n), 'utf8');
  const bs = item.bubbles;
  const quotes = bs.map((b, i) => {
    const parts = [`**말풍선 ${i + 1}** \`${b.id}\`${b.where ? ` · ${maskPhones(b.where)}` : ''}${b.step ?? b.step_id ? ` · 단계 ${b.step ?? b.step_id}` : ''}`];
    if (b.text) parts.push(quote(b.text));
    if (b.expected) parts.push(`바라는 것:\n${quote(b.expected)}`);
    return parts.join('\n\n');
  }).join('\n\n') || '> (말풍선 글 없음 — 채널 파일을 직접 볼 것)';
  const fc = item.fc;
  const facts = [
    fc ? `- 실패 케이스: \`${fc.id}\`${fc.name ? ` · ${fc.name}` : ''}${fc.flow ? ` · ${maskPhones(fc.flow)}` : ''}` : null,
    fc?.version ? `- 케이스가 띄운 코드: ${Object.entries(fc.version).map(([k, v]) => `${k}@\`${v}\``).join(' · ')}` : null,
    `- 채널 파일: ${item.paths.map((p) => `\`${p}\``).join(' · ')}`,
    ...bs.map((b) => {
      const tg = (b.targets ?? b.testid ?? []).map((x) => (typeof x === 'string' ? x : `${x.app ?? ''}:${x.testid ?? ''}`)).filter(Boolean);
      return `- \`${b.id}\`: 종류 ${b.kind ?? '-'} · 화면 ${b.screen_id ?? b.screen ?? '-'} · 길 ${b.path_id ?? fc?.path_id ?? '-'}${tg.length ? ` · 가리킨 부품 ${tg.map((x) => `\`${x}\``).join(' ')}` : ''}`;
    }),
  ].filter(Boolean).join('\n');
  const what = fc ? `실패 케이스 ${fc.id}${bs.length ? ` 말풍선 ${bs.length}개` : ''}` : `말풍선 ${bs[0]?.id}`;
  const where = bs.map((b) => b.where).filter(Boolean).map(maskPhones).join(' / ') || (fc?.name ?? '화면 정보 없음');
  const vars = {
    ID: id, HUB: hub, COMMIT: commit || '?', AT_UTC: Number.isFinite(Date.parse(item.at)) ? `${new Date(Date.parse(item.at)).toISOString().slice(0, 16).replace('T', ' ')} UTC` : '시각 없음',
    WHEN: Number.isFinite(Date.parse(item.at)) ? stampWIB(Date.parse(item.at)).slice(5, 10) : '(시각 모름)', WHAT: what, KIND_LABEL: KIND_LABEL[item.kind], WHERE: where,
    TITLE_REF: fc ? `실패 케이스 ${fc.id}` : `말풍선 ${bs[0]?.id}`, BUBBLE_ID: bs[0]?.id ?? '<BB-…>', QUOTES: quotes, FACTS: facts,
    ...reProposalVars(bs[0]),
  };
  const body = t('head.md') + t(TPL_OF[item.kind] ?? 'diagnose.md') + '\n' + t('tail.md');
  return body.replace(/\{\{(\w+)\}\}/g, (m, k) => (k in vars ? vars[k] : m));
}

/** 상한 — 이번에 낼 수 있는 건수와 막힌 까닭 */
export function capacity(issued, now) {
  const lastHour = issued.filter((x) => now - Date.parse(x.at) < HOUR).length;
  const n = Math.max(0, Math.min(PER_RUN, PER_HOUR - lastHour));
  return { n, lastHour };
}

// ── 2단계: 채널 intake/ ──────────────────────────────────────────────────────
// 한 항목 = 한 파일 intake/<app>/<FC-… 또는 BB-…>.json (덮어씀) · 시험(_test/)이면 intake/_test/<app>/<id>.json — 채널의 다른 폴더와 같은 규칙
// 앱마다 폴더를 나눠 여러 앱(설계심을 쓰는 앱 전부)이 한 채널을 같이 써도 섞이지 않게 한다(R0-1217-AL B1).
// intake/_watch.json 은 앱과 무관한 감시 장치 한 대의 기록이라 앱 폴더 밖 그대로.
// 읽을 때는 옛 평평한 자리 intake/<id>.json 도 본다(intakeOldRel) — 쓸 때는 새 자리만.
export const INTAKE_STATES = ['received', 'working', 'blocked', 'answered'];
export const WATCH_EVERY = 30 * 60_000; // _watch.json 은 값이 바뀌었거나 30분 지났을 때만 커밋
export const INTAKE_KEEP = 7 * 24 * HOUR; // 마지막 상태가 이만큼 묵은 항목은 st.intake 에서 정리(채널 파일은 그대로)
export const intakeRel = (app, id, test = false) => path.join('intake', ...(test ? ['_test'] : []), app, `${id}.json`);
export const intakeOldRel = (id, test = false) => path.join('intake', ...(test ? ['_test'] : []), `${id}.json`);
/** 폴더 이름으로 써도 되는 앱 이름만 (아니면 null) */
export function safeApp(a) { return typeof a === 'string' && /^[A-Za-z0-9][\w.-]*$/.test(a) && !a.includes('..') ? a : null; }
/** 채널 레코드의 앱 이름표: app_id → app → null */
export const appOf = (rec) => safeApp(rec?.app_id) ?? safeApp(rec?.app);
/** 한 항목(일감 1건)의 앱: 항목의 주인 레코드 먼저(FC 면 실패 케이스 · 아니면 말풍선) → 딸린 것 → 기본값 */
export function itemApp(it, dflt) {
  const recs = it.fc && it.key === it.fc.id ? [it.fc, ...it.bubbles] : [...it.bubbles, it.fc];
  for (const r of recs) { const a = appOf(r); if (a) return a; }
  return dflt;
}
/** 채널의 FC · BB id → 앱 (딸린 말풍선은 자기 것 → 실패 케이스 것) */
export function appIndex({ fails, bubbles }) {
  const out = {};
  for (const b of bubbles) if (appOf(b)) out[b.id] = appOf(b);
  for (const c of fails) {
    const a = appOf(c) ?? (c.bubbles ?? []).map((b) => out[b.id] ?? appOf(b)).find(Boolean);
    if (a) out[c.id] = a;
    for (const b of c.bubbles ?? []) if (!out[b.id] && (appOf(b) ?? a)) out[b.id] = appOf(b) ?? a;
  }
  return out;
}
/**
 * 채널 체크아웃에서 intake 하나 읽기 — 서버(sim/core/store/channel.mjs pickIntake)와 같은 규칙 (M0-1217-S · 같은 표로 시험):
 * 옛 평평한 자리 기록의 앱 이름표(app_id → app)가 이 앱과 다르면 버림(이름표 없으면 읽음) → 한 쪽만 answered 면 그것
 * (answered 는 끝 · 고치기 전 sim-reply 가 옛 자리에 씀) → 그 밖에는 새 자리 → 옛 자리 → null.
 */
export function readIntake(dir, app, id, test = false) {
  const rec = (j) => (j && typeof j === 'object' && !Array.isArray(j) ? j : null);
  const cur = rec(readJson(path.join(dir, intakeRel(app, id, test))));
  let old = rec(readJson(path.join(dir, intakeOldRel(id, test))));
  const tag = old?.app_id ?? old?.app;
  if (app && old && tag != null && tag !== app) old = null;
  return old?.state === 'answered' && cur?.state !== 'answered' ? old : cur ?? old;
}
const CLAIM_TO = { started: 'working', blocked: 'blocked', done: 'answered' };

/**
 * prev(채널에 있는 것 · 없으면 null) 에 patch({state, task?, hub?, answer?}) 를 얹은 새 intake.
 * 바뀐 것이 없으면 null(= 커밋 안 함). answered 는 끝 — 감시 장치가 뒤로 돌리지 않는다(force 는 sim-reply 의 새 답).
 */
export function intakeNext(prev, { id, app, state, task, hub, answer, at }, { force = false } = {}) {
  if (!INTAKE_STATES.includes(state)) throw new Error(`모르는 intake 상태: ${state}`);
  if (prev?.state === 'answered' && !force) return null;
  const next = {
    id,
    app: app ?? prev?.app ?? null,
    task: task ?? prev?.task ?? null,
    hub: hub ?? prev?.hub ?? null,
    state,
    at: { ...(prev?.at ?? {}) },
    answer: answer ?? (state === 'answered' ? prev?.answer ?? null : null),
  };
  if (prev?.state !== state || !next.at[state]) next.at[state] = at;
  const out = normIntake(next);
  return prev && JSON.stringify(normIntake(prev)) === JSON.stringify(out) ? null : out;
}
/** 키 순서를 고정한 모양 (같은 값 = 같은 글자 → 커밋 안 함) */
export const normIntake = (o) => ({
  id: o.id, app: o.app ?? null, task: o.task ?? null, hub: o.hub ?? null, state: o.state,
  at: Object.fromEntries(INTAKE_STATES.filter((k) => o.at?.[k]).map((k) => [k, o.at[k]])),
  answer: o.answer ? { kind: o.answer.kind ?? null, ref: o.answer.ref ?? null } : null,
});
export const intakeBody = (o) => JSON.stringify(o, null, 2) + '\n';
export const intakeMsg = (o) => `intake: ${o.id} ${o.state} ${o.task ?? '-'}`;

/** relay claim 상태 → intake 상태 (모르는 값 · issued 는 null) */
export function claimToIntake(claim) {
  return CLAIM_TO[claim?.state] ?? null;
}
/** relay 리포트 자리 (러너 규칙: <허브>/<일감>-report.md · claim 에 report 가 있으면 그것) */
export const reportRef = (claim, task, hub) => claim?.report ?? `${hub ?? String(task).slice(0, 2).toLowerCase()}/${task}-report.md`;

/** _watch.json 을 다시 쓸까 — 값(at 뺀 것)이 바뀌었거나 30분 지남 */
export function watchDue(prev, next, now) {
  if (!prev) return true;
  if (prev.ok !== next.ok || prev.version !== next.version) return true;
  const last = Date.parse(prev.at);
  return !Number.isFinite(last) || now - last >= WATCH_EVERY;
}

/**
 * _watch.json 의 version = 감시 장치 스크립트 자체의 마지막 커밋 (R0-1217-AL B2).
 * 설치 clone 의 HEAD(relay main sha)는 몇 분마다 바뀌어 30분 규칙을 깨뜨렸다 — 두 스크립트가 바뀔 때만 바뀌는 값을 쓴다.
 * git 밖이면 두 파일 내용 해시.
 */
export const WATCH_FILES = ['sim-channel-watch.mjs', 'sim-reply.mjs'];
export function watchVersion(dir = HERE) { // 한 차례에 한 번(channelSync 기본값) · git log 하나라 가볍다
  let v = '';
  try { v = execFileSync('git', ['-C', dir, 'log', '-1', '--format=%h', '--', ...WATCH_FILES], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { /* git 밖 */ }
  if (!v) {
    const h = createHash('sha256');
    for (const f of WATCH_FILES) { try { h.update(fs.readFileSync(path.join(dir, f))); } catch { /* 없음 */ } }
    v = `h${h.digest('hex').slice(0, 9)}`;
  }
  return `stage2@${v}`;
}

// ── 상태 · 잠금 ──────────────────────────────────────────────────────────────
// 상태 파일이 날아가도 직전 사본(.bak)으로 이어감 — 없으면 init 이 채널 전부를 baseline 으로 잡아 그 사이 새 항목이 유실됨(R0-1217-A nit 1)
export function loadState(cfg) { return readJson(cfg.state) ?? readJson(`${cfg.state}.bak`); }
function saveState(cfg, st) {
  if (cfg.dryRun) return; // 시험 돌기 — 상태를 안 남김
  fs.mkdirSync(cfg.home, { recursive: true });
  if (fs.existsSync(cfg.state)) fs.copyFileSync(cfg.state, `${cfg.state}.bak`);
  fs.writeFileSync(`${cfg.state}.tmp`, JSON.stringify(st, null, 2));
  fs.renameSync(`${cfg.state}.tmp`, cfg.state);
}
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
function takeLock(cfg) {
  fs.mkdirSync(cfg.home, { recursive: true });
  for (let i = 0; i < 2; i++) {
    try { fs.mkdirSync(cfg.lock); fs.writeFileSync(path.join(cfg.lock, 'pid'), String(process.pid)); return true; } catch (e) { if (e.code !== 'EEXIST') throw e; }
    let pid = null, age = 0;
    try { pid = Number(fs.readFileSync(path.join(cfg.lock, 'pid'), 'utf8').trim()) || null; } catch { /* mkdir 직후 · pid 쓰기 전 */ }
    try { age = Date.now() - fs.statSync(cfg.lock).mtimeMs; } catch { continue; } // 그새 지워짐 → 다시 시도
    if (age < 15 * 60_000 && (pid ? alive(pid) : true)) return false; // 겹쳐 돈 두 번째 실행 = 그냥 끝남 (pid 를 못 읽으면 나이만으로)
    fs.rmSync(cfg.lock, { recursive: true, force: true }); // 죽은 실행이 남긴 잠금
  }
  return false;
}
const dropLock = (cfg) => fs.rmSync(cfg.lock, { recursive: true, force: true });

// ── git ─────────────────────────────────────────────────────────────────────
const BOT = ['-c', 'user.name=sim-watch-bot', '-c', 'user.email=sim-watch-bot@curiocity.local'];
const git = (dir, ...a) => execFileSync('git', ['-C', dir, ...BOT, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
function freshClone(repo, dir, branches) {
  if (!fs.existsSync(path.join(dir, '.git'))) execFileSync('git', ['clone', '-q', repo, dir], { stdio: ['ignore', 'pipe', 'pipe'] });
  git(dir, 'fetch', '-q', 'origin', ...branches.map((b) => `+refs/heads/${b}:refs/remotes/origin/${b}`));
  const main = branches[0];
  git(dir, 'checkout', '-q', '-B', main, `origin/${main}`);
  git(dir, 'reset', '-q', '--hard', `origin/${main}`);
  git(dir, 'clean', '-qfd');
}
const defaultBranch = (repo) => {
  try { return /ref: refs\/heads\/(\S+)\s+HEAD/.exec(execFileSync('git', ['ls-remote', '--symref', repo, 'HEAD'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }))?.[1] ?? 'main'; } catch { return 'main'; }
};
function addedIn(dir, p) { try { return git(dir, 'log', '--diff-filter=A', '--format=%h', '-1', '--', p) || git(dir, 'log', '--format=%h', '-1', '--', p); } catch { return ''; } }

function pendingQueues(relay) {
  const out = {};
  let hubs = [];
  try { hubs = fs.readdirSync(path.join(relay, 'queue')).filter((h) => /^[a-z]\d+$/.test(h)); } catch { /* 없음 */ }
  for (const h of hubs) {
    out[h] = fs.readdirSync(path.join(relay, 'queue', h)).filter((f) => f.endsWith('.md')).filter((f) => {
      const c = readJson(path.join(relay, 'status', 'claims', f.replace(/\.md$/, '.json')));
      return !c || c.state === 'issued'; // 러너 pickNext 와 같은 판정
    }).length;
  }
  return out;
}
function usedNames(relay, hub) {
  const ls = (d) => { try { return fs.readdirSync(path.join(relay, d)); } catch { return []; } };
  return [...ls(`queue/${hub}`), ...ls('status/claims'), ...ls(hub)];
}
function remoteLogged(relay) {
  try { return new Set(fs.readFileSync(path.join(relay, 'ledger', 'sim-watch-log.md'), 'utf8').match(/(FC|BB)-\d{8}-\d{4}-[0-9a-z]+/gi) ?? []); } catch { return new Set(); }
}
const LOG_HEAD = '# 설계심 채널 감시 장치 접수 기록 (scripts/sim-channel-watch.mjs 가 자동으로 씀)\n\n| 시각 | 채널 항목 | 종류 | 만든 일감 | 허브 | 채널 커밋 |\n|---|---|---|---|---|---|\n';
const ALERT_HEAD = '# 설계심 채널 감시 장치 경고 (scripts/sim-channel-watch.mjs 가 자동으로 씀)\n\n';
const append = (f, head, line) => { fs.mkdirSync(path.dirname(f), { recursive: true }); if (!fs.existsSync(f)) fs.writeFileSync(f, head); fs.appendFileSync(f, line + '\n'); };

// ── 한 번 돌기 ───────────────────────────────────────────────────────────────
const push = (cfg, dir, say, ...a) => { if (cfg.dryRun) { say(`(dry-run) ${path.basename(dir)} push 안 함`); return; } git(dir, 'push', '-q', 'origin', ...a); };

export function run(cfg = config(), say = console.log) {
  if (fs.existsSync(cfg.off)) { say('꺼져 있음(OFF) — 아무것도 안 함'); return { status: 'off' }; }
  if (!takeLock(cfg)) { say('다른 실행이 도는 중 — 그냥 끝남'); return { status: 'locked' }; }
  try {
    const now = cfg.now(), nowIso = new Date(now).toISOString();
    let st = loadState(cfg);
    const chBranch = defaultBranch(cfg.channelRepo);
    freshClone(cfg.channelRepo, cfg.channelDir, [chBranch]);
    const scan = scanChannel(cfg.channelDir);
    if (!st) { // 처음 켜기 = 지금까지 들어온 것을 모두 '본 것'으로 (옛것을 쏟아내지 않기 · intake 도 소급 안 함)
      const seen = Object.fromEntries(allIds(scan).map((id) => [id, { at: nowIso, baseline: true }]));
      st = { initialized_at: nowIso, seen, issued: [], last_run_at: nowIso, last_task: null, alerted: {}, intake: {} };
      saveState(cfg, st);
      say(`처음 켜짐 — 채널의 ${Object.keys(seen).length}개를 '본 것'으로 표시 · 일감 0건`);
      channelSync(cfg, st, { now, ok: true, branch: chBranch, say });
      return { status: 'init', seen: Object.keys(seen).length };
    }
    st.last_run_at = nowIso;
    let relayReady = false;
    const relay = () => { if (!relayReady) { freshClone(cfg.relayRepo, cfg.relayDir, ['main', 'runner-status']); relayReady = true; } return cfg.relayDir; };

    let made = [], left = 0, alert = null, relayErr = null;
    const items0 = newItems(scan, st.seen);
    if (items0.length) {
      try { ({ made, left, alert } = issue(cfg, st, items0, relay, now, say)); } catch (e) { relayErr = e; }
    }
    if (!relayErr) {
      // 일감 커밋이 올라간 뒤에만 '본 것' 기록 (짝지음) · 같은 차례에 채널 intake received
      st.intake ??= migrateIntake(st, relay, say); // 1단계 상태에서 처음 올라온 판: 진행 중인 자기 일감만 이어 봄(소급 안 함)
      const apps = appIndex(scan); // 이름표 없이 남은 항목(1단계 · B1 고치기 전 상태)은 채널 레코드에서 채움
      for (const [id, r] of Object.entries(st.intake)) r.app ??= apps[id] ?? cfg.defaultApp;
      for (const m of made) {
        for (const id of m.ids) {
          st.seen[id] = { at: nowIso, task: m.id, hub: m.hub };
          st.intake[id] = { app: m.app, task: m.id, hub: m.hub, state: 'received', at: { received: nowIso }, answer: null };
        }
        st.issued.push({ at: nowIso, key: m.key, task: m.id, hub: m.hub });
        st.last_task = m.id;
      }
      try { followClaims(st, relay, nowIso); } catch (e) { say(`claim 읽기 실패 — 다음 차례에: ${String(e.stderr || e.message).split('\n')[0]}`); }
      st.issued = st.issued.filter((x) => now - Date.parse(x.at) < 24 * HOUR);
      // 마지막 상태가 7일 묵으면 정리 — answered 뿐 아니라 받고 멈춘 received · working · blocked 도 (R0-1217-AL nit 2) · state:null(이어 보는 중)은 시각이 없어 남김
      for (const [id, r] of Object.entries(st.intake)) if (r.state && now - Date.parse(r.at?.[r.state] ?? 0) > INTAKE_KEEP) delete st.intake[id];
      saveState(cfg, st);
    }
    if (fs.existsSync(cfg.off)) { say('도는 중에 꺼짐(OFF) — 채널에 안 씀'); if (relayErr) throw relayErr; return { status: 'off' }; }
    let chErr = null;
    try { channelSync(cfg, st, { now, ok: !relayErr, branch: chBranch, say }); } catch (e) { chErr = e; }
    if (chErr) channelAlert(cfg, st, relay, now, chErr, say);
    if (relayErr) throw relayErr; // relay 일감 push 실패 = 1단계와 같이 다음 차례에 다시
    for (const m of made) say(`일감 ${m.id} → ${m.hub} · ${m.key} · ${KIND_LABEL[m.kind]}`);
    if (alert) say(`경고: ${alert}`);
    if (!items0.length) { say('새 항목 없음'); return { status: 'idle', made: [], channel: !chErr }; }
    return { status: 'ran', made, left, channel: !chErr };
  } finally { dropLock(cfg); }
}

/** 새 항목 → relay 일감 (1단계 그대로) · push 실패면 throw */
function issue(cfg, st, items0, relay, now, say) {
  relay();
  const logged = remoteLogged(cfg.relayDir); // 상태 파일이 사라져도(push 뒤 · 저장 전에 죽어도) relay 기록으로 두 번 안 냄
  const items = items0.filter((it) => !logged.has(it.key));
  // 이미 나간 항목은 딸린 말풍선 id 까지 모두 '본 것' — FC 만 넣으면 다음 차례에 그 말풍선이 따로 새 일감이 됨(R0-1217-A B1)
  for (const it of items0) if (logged.has(it.key)) for (const id of itemIds(it)) st.seen[id] = { at: st.last_run_at, from: 'relay-log' };
  let status = null;
  try { status = JSON.parse(git(cfg.relayDir, 'show', 'origin/runner-status:all.json')); } catch { /* 없으면 큐 길이로만 */ }
  const pending = pendingQueues(cfg.relayDir);
  const { n, lastHour } = capacity(st.issued, now);
  const take = items.slice(0, n);
  const left = items.length - take.length;
  const made = [];
  for (const it of take) {
    const hub = pickHub(status, pending);
    if (!hub) { say('허브를 못 고름(runner-status · queue 없음)'); break; }
    const id = nextId(hub, mmddWIB(now), usedNames(cfg.relayDir, hub));
    const commit = addedIn(cfg.channelDir, it.paths[0]);
    fs.mkdirSync(path.join(cfg.relayDir, 'queue', hub), { recursive: true });
    fs.writeFileSync(path.join(cfg.relayDir, 'queue', hub, `${id}.md`), renderTask({ id, hub, item: it, commit }));
    const extra = itemIds(it).slice(1); // 로그에도 말풍선 id 를 적어 다음 차례 remoteLogged 가 읽게
    append(path.join(cfg.relayDir, 'ledger', 'sim-watch-log.md'), LOG_HEAD, `| ${stampWIB(now)} | ${it.key}${extra.length ? ` (${extra.join(', ')})` : ''} | ${KIND_LABEL[it.kind]} | ${id} | ${hub} | \`${commit || '?'}\` |`);
    pending[hub] = (pending[hub] ?? 0) + 1;
    if (status?.hubs?.[hub]) status.hubs[hub].current ??= '(방금 발부)';
    made.push({ key: it.key, id, hub, kind: it.kind, ids: itemIds(it), app: itemApp(it, cfg.defaultApp) });
  }
  let alert = null, alertBucket = null;
  if (left > 0) {
    const why = take.length < PER_RUN && lastHour + take.length >= PER_HOUR ? `시간당 ${PER_HOUR}건 상한` : `한 번에 ${PER_RUN}건 상한`;
    const bucket = `${why}@${new Date(now).toISOString().slice(0, 13)}`;
    if (!st.alerted?.[bucket]) {
      alert = `- ${stampWIB(now)} · ${why}에 걸려 멈춤 · 이번에 ${made.length}건 냄 · 남은 ${left}건(다음 차례에 이어서): ${items.slice(take.length).map((x) => x.key).join(', ')}`;
      append(path.join(cfg.relayDir, 'ledger', 'sim-watch-alerts.md'), ALERT_HEAD, alert);
      alertBucket = bucket; // '보냈음'은 push 가 된 뒤에만 (R0-1217-AL nit 1)
    }
  }
  if (made.length || alert) {
    if (fs.existsSync(cfg.off)) { say('도는 중에 꺼짐(OFF) — 올리지 않음'); return { made: [], left, alert: null }; }
    git(cfg.relayDir, 'add', 'queue', 'ledger');
    git(cfg.relayDir, 'commit', '-q', '-m', made.length ? `queue: 설계심 채널 감시 · ${made.map((m) => `${m.id}(${m.key})`).join(' · ')}` : 'ledger: sim-watch 상한 경고');
    push(cfg, cfg.relayDir, say, 'HEAD:main'); // 실패하면 throw → 상태를 안 적으니 다음 차례에 다시
  }
  if (alertBucket) st.alerted = { ...(st.alerted ?? {}), [alertBucket]: st.last_run_at };
  return { made, left, alert };
}

/** 1단계 상태 → 2단계: 옛 항목은 intake 를 만들지 않는다. 아직 끝나지 않은 자기 일감(state.issued)만 이어 본다(state:null = 아직 안 씀). */
function migrateIntake(st, relay, say) {
  const out = {};
  const open = (st.issued ?? []).filter((x) => x.task);
  if (!open.length) return out;
  const dir = relay();
  for (const x of open) {
    const claim = readJson(path.join(dir, 'status', 'claims', `${x.task}.json`));
    if (claim?.state === 'done') continue; // 이미 끝난 옛 일감 = 소급 안 함
    for (const [id, v] of Object.entries(st.seen)) if (v?.task === x.task) out[id] = { task: x.task, hub: x.hub, state: null, at: {}, answer: null };
  }
  say(`2단계 처음 — 진행 중인 자기 일감 ${new Set(Object.values(out).map((r) => r.task)).size}건만 이어 봄 · 옛 항목 intake 소급 없음`);
  return out;
}

/** 자기가 만든 일감의 relay claim → working · blocked · answered(report). 바뀐 것만. */
function followClaims(st, relay, nowIso) {
  const live = Object.values(st.intake).filter((r) => r.state !== 'answered' && r.task);
  if (!live.length) return;
  const dir = relay();
  const claims = {};
  for (const r of live) {
    const claim = (claims[r.task] ??= readJson(path.join(dir, 'status', 'claims', `${r.task}.json`)));
    const s = claimToIntake(claim);
    if (!s || s === r.state) continue;
    r.state = s;
    r.at = { ...(r.at ?? {}), [s]: nowIso };
    if (s === 'answered') r.answer = { kind: 'report', ref: reportRef(claim, r.task, r.hub) };
  }
}

/** 채널 intake/ 를 st.intake 에 맞춘다 (바뀐 것만 커밋 · 한 번 push) + _watch.json(값 바뀜 · 30분) */
export function channelSync(cfg, st, { now, ok, branch = 'main', say = () => {}, version = watchVersion() }) {
  const dir = cfg.channelDir, nowIso = new Date(now).toISOString();
  const wrote = [];
  const put = (rel, body, msg) => {
    fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    fs.writeFileSync(path.join(dir, rel), body);
    git(dir, 'add', '-f', '--', rel);
    git(dir, 'commit', '-q', '-m', msg);
    wrote.push(msg);
  };
  for (const [id, r] of Object.entries(st.intake ?? {})) {
    if (!r.state) continue;
    const app = r.app ?? cfg.defaultApp;
    const prev = readIntake(dir, app, id);
    if (prev?.state === 'answered' && r.state !== 'answered') { // sim-reply 가 먼저 답함 → 더 안 봄
      r.state = 'answered'; r.at = { ...(r.at ?? {}), ...(prev.at ?? {}) };
      const here = readJson(path.join(dir, intakeRel(app, id)));
      if (here?.state !== 'answered') { const moved = normIntake({ ...prev, app }); put(intakeRel(app, id), intakeBody(moved), intakeMsg(moved)); } // 옛 자리의 답을 새 자리로 옮겨 적음
      continue;
    }
    const next = intakeNext(prev, { id, app, state: r.state, task: r.task, hub: r.hub, answer: r.answer, at: r.at?.[r.state] ?? nowIso });
    if (next) put(intakeRel(app, id), intakeBody(next), intakeMsg(next));
  }
  const wRel = path.join('intake', '_watch.json');
  const wNext = { at: nowIso, ok, version };
  if (watchDue(readJson(path.join(dir, wRel)), wNext, now)) put(wRel, JSON.stringify(wNext, null, 2) + '\n', `intake: _watch ${ok ? 'ok' : 'fail'} ${wNext.version}`);
  if (!wrote.length) return { wrote };
  try { push(cfg, dir, say, `HEAD:${branch}`); } catch {
    try { git(dir, 'pull', '-q', '--rebase', 'origin', branch); } // 설계심 서버 · sim-reply 가 그새 올림 — 파일이 달라 충돌은 드묾
    catch (e) { try { git(dir, 'rebase', '--abort'); } catch { /* 진행 중 아님 */ } throw e; } // 같은 intake 를 동시에 씀 → 다음 차례에 새로 받아 다시 견줌
    push(cfg, dir, say, `HEAD:${branch}`);
  }
  saveState(cfg, st);
  for (const w of wrote) say(`채널 ${w}`);
  return { wrote };
}

/** 채널 push 실패 — relay 일감은 그대로 · 경고 기록에 한 줄(시간당 1번) · 다음 차례에 다시 (채널 clone 은 다음 차례에 원격으로 되돌려짐) */
function channelAlert(cfg, st, relay, now, err, say) {
  const why = String(err.stderr || err.message).split('\n')[0].slice(0, 200);
  say(`채널 intake 못 씀 — 다음 차례에 다시: ${why}`);
  const bucket = `channel@${new Date(now).toISOString().slice(0, 13)}`;
  if (st.alerted?.[bucket]) return;
  try {
    const dir = relay();
    append(path.join(dir, 'ledger', 'sim-watch-alerts.md'), ALERT_HEAD, `- ${stampWIB(now)} · 채널 intake 쓰기 실패(relay 일감은 그대로 · 다음 차례에 다시): ${why}`);
    git(dir, 'add', 'ledger');
    git(dir, 'commit', '-q', '-m', 'ledger: sim-watch 채널 intake 쓰기 실패');
    push(cfg, dir, say, 'HEAD:main');
    st.alerted = { ...(st.alerted ?? {}), [bucket]: new Date(now).toISOString() };
    saveState(cfg, st);
  } catch (e) { say(`경고 기록도 못 올림: ${String(e.stderr || e.message).split('\n')[0]}`); }
}

// ── on · off · status ──────────────────────────────────────────────────────
export function status(cfg = config()) {
  const st = loadState(cfg), now = cfg.now();
  const lines = [fs.existsSync(cfg.off) ? '감시 장치: 꺼짐 (OFF 파일 있음 · 켜려면 ds watch on)' : '감시 장치: 켜짐'];
  if (cfg.launchd) {
    let loaded = false;
    try { execFileSync('launchctl', ['print', `gui/${process.getuid()}/${LABEL}`], { stdio: 'ignore' }); loaded = true; } catch { /* 없음 */ }
    lines.push(`launchd 항목: ${loaded ? '올라가 있음' : '안 올라가 있음(2분 주기 실행 없음)'}`);
  }
  if (!st) { lines.push('아직 한 번도 안 돎'); return lines.join('\n'); }
  const ago = (iso) => `${Math.round((now - Date.parse(iso)) / 60000)}분 전`;
  lines.push(`마지막 실행: ${stampWIB(Date.parse(st.last_run_at))} (${ago(st.last_run_at)})`);
  lines.push(`마지막 만든 일감: ${st.last_task ?? '없음'}`);
  lines.push(`지난 1시간 만든 일감: ${capacity(st.issued ?? [], now).lastHour}건 (상한 ${PER_HOUR}건/시 · ${PER_RUN}건/회)`);
  return lines.join('\n');
}

export function main([cmd, ...rest] = [], cfg = config()) {
  const dry = cmd === '--dry-run' || rest.includes('--dry-run');
  if (cmd === 'run' || cmd === '--dry-run') { try { run(dry ? { ...cfg, dryRun: true } : cfg); return 0; } catch (e) { console.error(`실패: ${String(e.stderr || e.message).split('\n')[0]}`); return 1; } }
  if (cmd === 'off') { fs.mkdirSync(cfg.home, { recursive: true }); fs.writeFileSync(cfg.off, `ds watch off ${new Date(cfg.now()).toISOString()}\n`); console.log('감시 장치 꺼짐 — 채널 pull · 일감 쓰기 모두 멈춤 · 재부팅 뒤에도 꺼진 채 (켜려면 ds watch on · launchd 항목까지 없애려면 sim-channel-watch-install.sh --remove)'); return 0; }
  if (cmd === 'on') { fs.rmSync(cfg.off, { force: true }); console.log('감시 장치 켜짐 — 다음 차례(2분 안)부터 돎'); console.log(status(cfg)); return 0; }
  if (cmd === 'status') { console.log(status(cfg)); return 0; }
  console.error('사용: sim-channel-watch.mjs run [--dry-run]|on|off|status');
  return 2;
}
if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  process.exitCode = main(process.argv.slice(2));
}

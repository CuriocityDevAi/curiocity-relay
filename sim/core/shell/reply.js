// sim/core/shell/reply.js — 응답 화면 (D5 · D6): 말풍선 밑에 쌓이는 오케의 답 · ✓(정답지로 올리기 · 되돌리기)/✕ · 머리줄 "확인해줘 N".
// 화면 정본 = sim/design/flow-20261212/Reply.dc.html(왼쪽 · 오른쪽 아래) · Main.dc.html(머리줄) · 자리 이름과 쓰는 법 = plans/sim-flow2-contract.md 2절

const REPLY_ASK_MS = 25_000;    // 이 안에 답이 없으면 끊긴 것으로 본다
const REPLY_SAVE_MS = 60_000;   // 저장은 채널에 올리는 것까지 기다린다
const REPLY_LATE_MS = 60_000;   // 이만큼 못 받으면 머리줄에 알린다

let replyItems = [];            // [{ bubble, replies: [{ n, color, …, verdict }], acked }]
let replyPanel = false;
const replyUi = new Map();      // '<BB>-<n>' → { open ✕ 적는 칸, text, busy, error, tried 도구를 다시 해봄, sure ✓ 를 한 번 더 묻는 중 }
const replyNet = { okAt: Date.now(), failing: false, asking: false, head: null, draw: false, drawn: null };

const replyKey = (r) => r.bubble + '-' + r.n;
const uiOf = (r) => { if (!replyUi.has(replyKey(r))) replyUi.set(replyKey(r), { text: '' }); return replyUi.get(replyKey(r)); };
const lastReply = (item) => item.replies.at(-1);
const isWaiting = (item) => !!lastReply(item) && !lastReply(item).verdict;
const waitingCount = () => replyItems.filter(isWaiting).length;
const isTyping = () => ['TEXTAREA', 'INPUT'].includes(document.activeElement?.tagName);

// ── 받아 오기 ────────────────────────────────────────────────────────────────
// 셸의 getJson 은 답이 영영 안 오면 기다리기만 한다. 여기서 부르는 것은 모두 시간을 정해 둔다.
async function askInTime(url) {
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), REPLY_ASK_MS);
  try {
    const res = await fetch(url, { signal: stop.signal });
    if (!res.ok) throw new Error('status ' + res.status);
    return await res.json();
  } finally { clearTimeout(timer); }
}

async function loadReplies() {
  const { items } = await askInTime('/sim/replies');
  const changed = JSON.stringify(items) !== JSON.stringify(replyItems);
  if (changed) replyItems = items;
  return changed;
}

// 셸의 30초 받기(ui.js checkUpdates)가 답 없는 요청 하나에 걸려 멈춰도 답은 계속 온다. 얼마나 못 받았는지도 여기서 안다.
async function watchReplies() {
  if (document.hidden || replyNet.asking) return;
  replyNet.asking = true;
  try {
    const r = await askInTime('/sim/updates');
    if (!r.ok) throw new Error(r.error);
    if (r.head !== replyNet.head) {
      checkUpdates(); // 다른 화면도 지금 알게 — 여기서 먼저 받아 두면 셸은 다음 차례까지 모른다
      if (await loadReplies()) replyNet.draw = true;
      replyNet.head = r.head;
    }
    Object.assign(replyNet, { okAt: Date.now(), failing: false });
  } catch (e) {
    console.warn('[shell] 답 받아 오기 실패', e?.message);
    replyNet.failing = true;
  } finally { replyNet.asking = false; }
  if ((replyNet.draw || lateText() !== replyNet.drawn) && !isTyping()) { replyNet.draw = false; render(); }
}
const lateText = () => {
  const late = Date.now() - replyNet.okAt;
  return replyNet.failing && late >= REPLY_LATE_MS ? '받아 오지 못함 ' + Math.floor(late / 60_000) + '분' : null;
};
if (!window.__sim_api__) {
  setInterval(watchReplies, 30_000);
  document.addEventListener('visibilitychange', watchReplies);
}

// ── ✓ / ✕ ───────────────────────────────────────────────────────────────────
async function saveInTime(url, body) {
  let timer;
  const done = await Promise.race([
    postJson(url, body),
    new Promise((res) => { timer = setTimeout(() => res({ ok: false, error: '서버가 답하지 않아요 — 다시 눌러 주세요' }), REPLY_SAVE_MS); }),
  ]);
  clearTimeout(timer);
  return done;
}
const replyNow = (r) => replyItems.flatMap((i) => i.replies).find((x) => replyKey(x) === replyKey(r));

async function sendVerdict(r, ok) {
  const ui = uiOf(r), text = ok ? '' : ui.text.trim();
  if (ui.busy) return;
  if (!ok && !text) { ui.error = '어디가 아직 틀린지 한 줄 적어 주세요'; render(); return; }
  Object.assign(ui, { busy: true, error: null });
  render();
  const done = await saveInTime('/sim/verdicts/' + r.bubble + '/' + r.n, { ok, text, ...(ok && ui.sure ? { confirmed: true } : {}) });
  ui.busy = false;
  if (done.ok) {
    Object.assign(ui, { open: false, sure: false, text: '', later: !!done.error });
    const now = replyNow(r);
    if (now) Object.assign(now, { verdict: { ok, text: text || null, not_promoted: done.not_promoted, old_after: done.old_after, apart: done.apart }, path_id: done.path_id ?? null });
  } else ui.error = '저장하지 못했어요 · ' + done.error;
  // 이미 답했거나 새 응답이 와 있으면 그것을 보여 준다. 못 읽어도 다음 받기 때 온다.
  await loadReplies().catch(() => {});
  render();
}

// 잘못 누른 ✓ — 정답지에서 내리고 다시 "확인해줘"로.
async function undoVerdict(r) {
  const ui = uiOf(r);
  if (ui.busy) return;
  Object.assign(ui, { busy: true, error: null });
  render();
  const done = await saveInTime('/sim/verdicts/' + r.bubble + '/' + r.n + '/undo', {});
  ui.busy = false;
  if (done.ok) {
    ui.later = !!done.error;
    const now = replyNow(r);
    if (now) Object.assign(now, { verdict: null, path_id: null });
  } else ui.error = '되돌리지 못했어요 · ' + done.error;
  await loadReplies().catch(() => {});
  render();
}

function walkAgain() {
  replyPanel = false;
  Object.assign(state, { sentBubbles: null, pathList: null });
  render();
  discardPath(); // 걷던 길이 있으면 버릴지 먼저 묻는다
}

// ── 그리기 ──────────────────────────────────────────────────────────────────
const LOST_AT = (r) => (r.step ? r.step + '단계까지 못 감' : '길이 끊김');
// 판정 딱지. r.judged 는 서버가 정해 준다 (store/judged.mjs — 올리는 명령 · ✓ 문과 같은 규칙). note = 딱지 밑 한 줄 · sure = ✓ 를 한 번 더 물을 때의 까닭 (없으면 묻지 않는다) · block = ✓ 를 못 누르는 까닭 (저장 쪽도 막는다 — store/replies.mjs NO_OK)
const REPLY_JUDGED = {
  fixed: { tone: 'ok', name: '고쳐짐' },
  not_reproduced: { tone: 'same', name: '재현 안 됨', note: '고치기 전에도 맞았어요', block: '고치기 전 코드에서도 맞게 나와서, 이번 수정으로 고쳐졌다고 볼 수 없어요. 그래서 ✓ 는 누를 수 없어요.' },
  not_fixed: { tone: 'bad', name: '안 고쳐짐', block: '기계가 다시 걸었을 때 빨강이라 ✓ 는 누를 수 없어요.' },
  human: { tone: 'ask', name: '사람이 봐야 함', note: '기계가 확인하지 못했어요 · 사진을 보고 판단해 주세요', sure: ['기계가 확인하지 못했어요', '고치기 전과 고친 뒤의 사진을 직접 보고 판단해 주세요.'] },
  none: { tone: 'none', name: '견주지 않음', sure: ['고치기 전과 견주지 않았어요', '고쳐서 맞아진 것인지 기계가 몰라요.'] },
};
const judgedOfReply = (r) => REPLY_JUDGED[r.judged] ?? REPLY_JUDGED.human;
const beforeOf = (r) => ({ same: ['고치기 전 · 정답과 일치', 'same'], human: ['고치기 전 · 사람이 봐야 함', 'ask'], lost: ['고치기 전 · 여기까지 못 감', 'ask'] })[r.before_run?.compare] ?? ['고치기 전', 'bad'];
function resultOf(r) {
  if (r.judged === 'not_reproduced') return { tone: 'same', line: '지금은 정답과 일치 · 고치기 전 코드에서도 맞게 나옴', after: '고친 뒤 · 정답과 일치' };
  if (r.judged === 'fixed' && r.color === 'human') return { tone: 'ok', line: '고침 · 이 자리는 정답과 일치 · 같은 길의 다른 곳은 사람이 봐야 함', after: '고친 뒤 · 정답과 일치' };
  if (r.judged === 'human' && r.color === 'green') return { tone: 'ask', line: '지금은 맞음 · 고쳐서 맞아졌는지는 사람이 봐야 함', after: '고친 뒤 · 정답과 일치' };
  if (r.color === 'green') return { tone: 'ok', line: '고침 · 기계가 같은 경로를 다시 걸음 · ' + r.steps + '단계 모두 통과', after: '고친 뒤 · 정답과 일치' };
  if (r.color === 'human') return { tone: 'ask', line: '고침 · 기계가 끝까지 걸었지만 맞는지는 사람이 봐야 함', after: r.compare === 'same' ? '고친 뒤 · 정답과 일치' : '고친 뒤 · 사람이 봐야 함' };
  if (r.color === 'red') {
    const [line, after] = r.compare === 'same' ? ['이 자리는 맞지만 같은 길의 다른 곳이 빨강', '고친 뒤 · 이 자리는 일치']
      : r.compare === 'lost' ? [LOST_AT(r), '고친 뒤 · ' + LOST_AT(r)]
      : r.compare === 'human' ? ['길에서 빨강이 나옴 · 이 자리는 사람이 봐야 함', '고친 뒤 · 사람이 봐야 함']
      : ['정답과 다름', '고친 뒤 · 아직 정답과 다름'];
    return { tone: 'bad', line: '기계가 다시 걸음 · ' + line, after };
  }
  return { tone: 'none', line: '고침 · 기계가 다시 걷지는 않음', after: '고친 뒤' };
}

function replyPhoto(r, which, label, tone, value) {
  const file = r[which], url = file && '/sim/reply-photos/' + r.bubble + '/' + encodeURIComponent(file);
  return h('div', { class: 'rp-side ' + tone, 'data-testid-reply-photo': which + (file ? '' : '-none') }, [
    h('div', { class: 'rp-cap' }, label),
    file ? h('button', {
      class: 'rp-shot', 'aria-label': label + ' 사진 크게 보기',
      onClick: (e) => { e.stopPropagation(); state.zoom = { url, type: 'image/' + file.split('.').pop(), name: label }; render(); },
    }, h('img', { src: url, alt: label })) : h('div', { class: 'rp-noshot' }, '사진 없음'),
    value ? h('div', { class: 'rp-value' }, value) : null,
  ]);
}

function replyAnswered(r, ui, tool, last) {
  const { ok, text, not_promoted: why, old_after: old, apart } = r.verdict;
  return h('div', { class: 'rp-done ' + (ok ? 'ok' : 'no'), 'data-testid-reply-verdict': ok ? 'ok' : 'no' }, [
    h('b', {}, !ok ? '✕ 아직 틀림' : tool ? '✓ 이제 돼요' : r.path_id ? '✓ 맞아 · 정답지로 올렸어요' : '✓ 맞아'),
    text ? h('div', { class: 'rp-said' }, '"' + text + '"') : null,
    ok && !tool ? h('div', { class: 'rp-note', 'data-testid-reply-promoted': r.path_id ?? '' }, r.path_id ? '이제 [경로 목록]의 정답지에 있어요. 검사할 때 기계가 이 경로를 다시 걸어요.'
      : '정답지에는 없어요' + (why ? ' · ' + why : '')) : null,
    r.path_id && apart?.length ? h('div', { class: 'rp-note', 'data-testid-reply-apart': '1' }, '조건이 달라 따로 올렸어요. 누른 순서가 같은 정답지가 이미 있지만 ' + apart.map((d) => d.what + ' (' + d.was + ' → ' + d.is + ')').join(' · ') + ' 이 달라서 그 정답지는 그대로 두었어요.') : null,
    r.path_id && old?.length ? h('div', { class: 'rp-note', 'data-testid-reply-old-after': old.join() }, '짚은 자리만 바꿨어요. 정답지의 ' + old.join(' · ') + '단계에는 옛 값이 남아 있어요 — 그것도 틀렸으면 [경로 목록]에서 고쳐 주세요.') : null,
    ui.later ? h('div', { class: 'rp-note' }, '이 컴퓨터에 저장했어요. 오케에게는 다음 저장 때 같이 가요.') : null,
    ok && (last || r.path_id) ? h('div', { class: 'rp-actions' }, h('button', {
      class: 'rp-btn small', disabled: !!ui.busy, 'data-testid-reply-undo': '1', onClick: (e) => { e.stopPropagation(); undoVerdict(r); },
    }, ui.busy ? '되돌리는 중…' : r.path_id ? '✓ 되돌리기 — 정답지에서 내리기' : '✓ 되돌리기')) : null,
    ui.error ? h('div', { class: 'rp-error', role: 'alert', 'data-testid-reply-error': '1' }, ui.error) : null,
  ]);
}

// 글 쓰는 중에 앱 쪽 일로 다시 그려져도 쓰던 자리로 돌아온다.
function noInput(r, ui, place) {
  const key = place + ':' + replyKey(r), was = document.activeElement;
  const at = was?.dataset?.replyText === key ? [was.selectionStart, was.selectionEnd] : null;
  const ta = h('textarea', {
    class: 'rp-text', rows: '2', 'data-reply-text': key, 'aria-label': '아직 틀린 점 한 줄', placeholder: '어디가 아직 틀린지 한 줄로 적어 주세요',
    onInput: (e) => { ui.text = e.target.value; },
    onKeydown: (e) => {
      if (e.key === 'Escape') return;
      e.stopPropagation(); // 셸 단축키(C · ⌘Enter …)로 새지 않게
      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && !e.isComposing) { e.preventDefault(); sendVerdict(r, false); }
    },
  });
  ta.value = ui.text;
  if (at || ui.focus === place) {
    ui.focus = null;
    queueMicrotask(() => { ta.focus(); if (at) ta.setSelectionRange(...at); });
  }
  return ta;
}

function replyButtons(r, ui, tool, place) {
  const act = (fn) => (e) => { e.stopPropagation(); fn(); };
  if (tool && !ui.tried) {
    return [h('div', { class: 'rp-actions' }, h('button', {
      class: 'rp-btn', 'data-testid-reply-retry': '1',
      onClick: act(() => { ui.tried = true; replyPanel = false; state.sentBubbles = null; render(); }),
    }, '다시 해보기'))];
  }
  const { block, sure: ask } = tool ? {} : judgedOfReply(r), red = tool ? r.color === 'red' : !!block, green = r.color === 'green';
  return [
    h('div', { class: 'rp-actions' }, [
      h('button', { class: 'rp-btn yes', disabled: red || !!ui.busy || !!ui.sure, 'data-testid-reply-ok': '1', onClick: act(() => { if (!ask) { sendVerdict(r, true); return; } Object.assign(ui, { sure: true, open: false, error: null }); render(); }) },
        tool ? '✓ 이제 돼요' : green ? '✓ 맞아 — 통과 정답지로 올리기' : '✓ 맞아'),
      h('button', { class: 'rp-btn no', disabled: !!ui.busy, 'aria-expanded': String(!!ui.open), 'data-testid-reply-no': '1', onClick: act(() => { ui.open = !ui.open; ui.sure = false; ui.focus = ui.open ? place : null; ui.error = null; render(); }) },
        tool ? '✕ 아직 안 돼요 — 말 더하기' : '✕ 아직 틀림 — 말 더하기'),
      h('span', { class: 'rp-gap' }),
      tool ? null : h('button', { class: 'rp-btn small', 'data-testid-reply-walk': '1', onClick: act(walkAgain) }, '이 경로 직접 다시 걷기'),
    ]),
    ui.sure ? h('div', { class: 'rp-sure', role: 'group', 'aria-label': '한 번 더 확인', 'data-testid-reply-sure': '1' }, [
      h('b', {}, ask[0]),
      h('div', {}, ask[1] + (green ? ' 그래도 정답지로 올릴까요?' : ' 맞으면 남겨 주세요. 기계가 초록으로 확인한 길이 아니라서 정답지에는 안 올라가요.')),
      h('div', { class: 'rp-actions' }, [
        h('button', { class: 'rp-btn yes', disabled: !!ui.busy, 'data-testid-reply-sure-ok': '1', onClick: act(() => sendVerdict(r, true)) }, green ? '그래도 올리기' : '봤어요 — 맞아'),
        h('button', { class: 'rp-btn', disabled: !!ui.busy, 'data-testid-reply-sure-cancel': '1', onClick: act(() => { ui.sure = false; render(); }) }, '취소'),
      ]),
    ]) : null,
    ui.open ? h('div', { class: 'rp-more' }, [
      noInput(r, ui, place),
      h('button', { class: 'rp-btn no', disabled: !!ui.busy, 'data-testid-reply-no-send': '1', onClick: act(() => sendVerdict(r, false)) }, '보내기'),
    ]) : null,
    ui.busy ? h('div', { class: 'rp-note', role: 'status' }, '저장하는 중…') : null,
    ui.error ? h('div', { class: 'rp-error', role: 'alert', 'data-testid-reply-error': '1' }, ui.error) : null,
    block ? h('div', { class: 'rp-blocked', 'data-testid-reply-blocked': '1' }, [
      h('b', {}, block),
      h('div', {}, '· 돌려보내기 — ✕ 를 누르고 본 것을 적으면 다음 응답이 아래에 쌓여요.'),
      h('div', {}, '· 새로 보내기 — [이 경로 직접 다시 걷기]로 걸어서 틀린 곳을 짚고 [실패로 저장하고 보내기]를 눌러 주세요.'),
    ]) : null,
    tool || block ? null : h('div', { class: 'rp-note' }, green ? '✓ 를 누르면 이 경로가 통과 정답지가 되고, 앞으로 검사할 때 기계가 다시 걸어요. 다시 걸어서 승인할 필요가 없어요. ✕ 를 누르면 응답 ' + (r.n + 1) + '가 아래에 쌓여요.'
      : '기계가 정답과 같다고 확인한 길이 아니라서 ✓ 를 눌러도 정답지에는 안 올라가요. ✕ 를 누르면 응답 ' + (r.n + 1) + '가 아래에 쌓여요.'),
  ];
}

function renderReply(r, { last, tool, place }) {
  const ui = uiOf(r), result = resultOf(r), waiting = last && !r.verdict, judged = tool ? null : judgedOfReply(r), [beforeCap, beforeTone] = beforeOf(r);
  // "재현 안 됨"의 이유는 딱지 밑 한 줄과 같은 말이라 되풀이하지 않는다
  // 값으로 견줄 수 없는 정답(규칙 글)은 사진을 보기 전에 먼저 읽게 위에 둔다
  const rule = !tool && r.judged === 'human' && r.compare !== 'same' ? r.expected : null;
  const whys = [...new Set([r.why, r.judged === 'not_reproduced' ? null : r.outcome_why])].filter(Boolean);
  return h('div', { class: 'rp-reply' + (waiting ? ' waiting' : ''), 'data-testid-reply': String(r.n), 'data-color': r.color ?? 'none' }, [
    h('div', { class: 'rp-head' }, [h('b', { class: 'rp-n' }, '응답 ' + r.n), judged ? h('span', { class: 'rp-judged ' + judged.tone, 'data-testid-reply-judged': r.judged }, judged.name) : null, h('span', { class: 'rp-result ' + result.tone, 'data-testid-reply-result': result.tone }, tool && !r.color ? '고침' : result.line)]),
    judged?.note ? h('div', { class: 'rp-judged-note', 'data-testid-reply-judged-note': '1' }, judged.note) : null,
    h('div', {}, [h('b', {}, '원인 한 줄'), ' · ' + r.cause]),
    ...whys.map((w) => h('div', { class: 'rp-note', 'data-testid-reply-why': '1' }, w)),
    !tool && r.color === 'green' && !r.outcome ? h('div', { class: 'rp-note', 'data-testid-reply-no-outcome': '1' }, '고치기 전과 견주지 않음 — 지금 값이 맞다는 것만 기계가 확인했어요') : null,
    rule ? h('div', { class: 'rp-rule', 'data-testid-reply-rule': '1' }, [h('b', {}, '나와야 하는 것'), ' · ' + rule]) : null,
    tool && !r.before && !r.after ? null : h('div', { class: 'rp-photos' }, [
      replyPhoto(r, 'before', beforeCap, beforeTone, r.before_run?.seen ? '그때 값 · ' + r.before_run.seen : null),
      h('div', { class: 'rp-arrow', 'aria-hidden': 'true' }, '→'),
      replyPhoto(r, 'after', result.after, result.tone, r.seen ? '지금 값 · ' + r.seen + (r.compare !== 'same' && r.expected && !rule ? ' (나와야 하는 값 · ' + r.expected + ')' : '') : null),
    ]),
    ...(r.verdict ? [replyAnswered(r, ui, tool, last)] : waiting ? replyButtons(r, ui, tool, place) : [h('div', { class: 'rp-note' }, '다음 응답으로 이어졌어요')]),
  ]);
}

function renderReplies({ id, place }) {
  const item = replyItems.find((i) => i.bubble.id === id);
  if (!item?.replies.length) return null;
  const tool = kindOf(item.bubble) === 'tool';
  return h('div', { class: 'rp', 'data-testid-replies': id, 'data-no-jump': '1', onClick: (e) => e.stopPropagation() },
    h('div', { class: 'rp-stack' }, item.replies.map((r) => renderReply(r, { last: r === lastReply(item), tool, place }))));
}

const REPLY_KINDS = { wrong: '틀림', change: '화면 바꾸기', tool: '설계심 도구' };
function stateOf(item, tool) {
  if (isWaiting(item)) return ['check', '확인해줘'];
  if (lastReply(item)?.verdict.ok) return ['solved', '해결됨'];
  return item.acked || item.replies.length ? ['fixing', tool ? '작업 중' : '고치는 중'] : ['sent', '보냄'];
}
function renderReplyCard(item) {
  const b = item.bubble, kind = kindOf(b), tool = kind === 'tool', [mark, name] = stateOf(item, tool);
  const step = b.step ?? b.step_id;
  return h('div', { class: 'rp-card', 'data-testid-reply-card': b.id }, [
    h('div', { class: 'rp-head' }, [
      h('span', { class: 'rp-kind ' + kind }, REPLY_KINDS[kind]),
      h('b', { class: 'rp-where' }, [step ? '단계 ' + step : null, b.where || whereOf(b.targets ?? b.testid ?? [])].filter(Boolean).join(' · ')),
      h('span', { class: 'rp-state ' + mark, 'data-testid-reply-state': mark }, name),
    ]),
    b.text ? h('div', { class: 'rp-quote' }, '"' + b.text + '"') : null,
    b.expected && !tool ? h('div', {}, [h('b', { class: 'fp-want' }, '정답'), ' · ' + b.expected]) : null,
    ...underBubble(b, 'sent'),
    tool ? h('div', { class: 'rp-note' }, '도구 문제는 제품 정답지에 섞지 않아요. 고쳐지면 "다시 해보기" 버튼만 생겨요.') : null,
  ]);
}

// 폰: 셸은 1440px 화면이 통째로 줄어 보인다(index.html 의 viewport). 응답 창이 열려 있는 동안만 폰 폭으로 펴고, 닫으면 되돌린다.
// 경로 목록(library.js)도 케이스를 주소로 열면 폰 폭으로 편다(html.pl-phone). 그래서 ① 이름은 이 블록 안에만 두고(셸 파일은 맨 바깥 이름을 같이 쓴다)
// ② 한 번 그리기가 다 끝난 뒤에 폭을 정하고 ③ 목록이 펴 둔 동안에는 응답 창을 닫아도 줄이지 않는다.
let fitPhone = () => {};
{
  const root = document.documentElement, tag = document.querySelector('meta[name="viewport"]'), wide = tag?.content;
  let mine = false; // 지금 폭을 편 것이 응답 창인가
  const fit = () => {
    if (replyPanel || mine) {
      const want = replyPanel || root.classList.contains('pl-phone') ? 'width=device-width, initial-scale=1, minimum-scale=1' : wide;
      if (tag.content !== want) tag.content = want;
    }
    mine = replyPanel;
    root.classList.toggle('rp-phone-open', replyPanel);
  };
  if (tag && Math.min(screen.width, screen.height) <= 600) {
    root.classList.add('rp-phone');
    fitPhone = () => queueMicrotask(fit);
  }
}

const closeReplyPanel = () => { replyPanel = false; render(); };
function renderReplyPanel() {
  fitPhone();
  if (!replyPanel) return null;
  const order = (i) => (isWaiting(i) ? 0 : lastReply(i)?.verdict.ok ? 2 : 1);
  const items = [...replyItems].sort((a, b) => order(a) - order(b)); // 같은 순서 안에서는 서버가 준 최신순
  const isWrong = (i) => kindOf(i.bubble) === 'wrong';
  const cols = [items.filter(isWrong), items.filter((i) => !isWrong(i))].filter((c) => c.length); // 시안: 왼쪽 = 틀림 · 오른쪽 = 화면 바꾸기와 도구
  const tops = [...document.querySelectorAll('.rp-cols, .rp-col')].map((el) => el.scrollTop);
  if (tops.length) queueMicrotask(() => document.querySelectorAll('.rp-cols, .rp-col').forEach((el, i) => { el.scrollTop = tops[i] ?? 0; }));
  return h('div', { class: 'ap-backdrop', 'data-testid-reply-panel': '1', onClick: (e) => { if (e.target === e.currentTarget) closeReplyPanel(); } },
    h('div', { class: 'ap-modal rp-modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': '응답이 온 말풍선' }, [
      h('div', { class: 'fp-head' }, [
        h('div', { class: 'fp-title rp-title' }, '말풍선'),
        h('span', { class: 'rp-count' }, '확인해줘 ' + waitingCount()),
        h('span', { class: 'fp-sub' }, '자유 테스트를 계속하다가 여기로 돌아오면 돼요. 답은 말풍선 밑에 쌓여요.'),
        h('button', { class: 'ap-close', 'aria-label': '닫기', 'data-testid-reply-panel-close': '1', onClick: closeReplyPanel }, '✕'),
      ]),
      h('div', { class: 'rp-cols' }, cols.map((c) => h('div', { class: 'rp-col' }, c.map(renderReplyCard)))),
    ]));
}

registerPart({
  id: 'reply',
  header: () => {
    const n = waitingCount(), late = replyNet.drawn = lateText();
    return [
      late ? h('button', { class: 'rp-late', 'data-testid-reply-late': '1', title: '오케의 답을 받아 오지 못하고 있어요 — 누르면 바로 다시 해봐요', onClick: watchReplies }, late) : null,
      n ? h('button', { class: 'rp-count', 'data-testid-reply-count': String(n), onClick: () => { replyPanel = true; render(); } }, '확인해줘 ' + n) : null,
    ];
  },
  underBubble: renderReplies,
  overlay: renderReplyPanel,
  escape: () => {
    if (!replyPanel) return false;
    replyPanel = false;
    return true;
  },
  refresh: loadReplies,
});

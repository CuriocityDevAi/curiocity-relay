// sim/core/shell/app-reset.js — M0-1219-A: 앱을 정말 처음 화면으로 돌린다. [새 길 시작] · [버리기] · [실패로 종료] · 승인 뒤가 모두 resetApp 하나를 쓴다.
// iframe 만 다시 부르면 앱이 저장해 둔 것(담던 주문 등)을 되살린다 → 앞 길의 찌꺼기가 다음 길의 정답에 섞인다.
// 무엇을 비우고 어디가 처음 화면인지는 앱 설정 replay.app_reset 가 정한다 (specs/sim/replay-rules.schema.json). 선언이 없는 앱은 새로고침만.
// 순서: 화면 내림(옛 화면이 비운 것을 다시 쓰지 않게) → 서버가 앱의 비우기 명령 실행 → 브라우저 저장소 칸 지움 → 새로 띄움 → 처음 화면 확인 → 걷기 열림.

const START_WAIT = 45_000; // 처음 화면이 뜰 때까지
const START_HOLD = 800;    // 이만큼 계속 처음 화면이어야 한다 — 뜨는 도중의 빈 화면을 처음 화면으로 세지 않게
const AR_TEXT = {
  busy: '처음으로 돌리는 중…',
  failed: '앱을 비우지 못했어요',
  not_test_data: '시험용 자료가 아니라서 앱을 비우지 않았어요. 앞 길에서 담은 것이 남아 있을 수 있어요.',
};

// 레인을 다른 주소로 — 브라우저 기록에 칸을 남기지 않는다 (M2-1219-C).
// iframe.src 를 바꾸면 기록에 about:blank 칸이 쌓이고, 앱이 [뒤로]를 부를 때 그 칸으로 떨어져 화면이 통째로 하얘진다.
function laneGo(iframe, url) {
  try { iframe.contentWindow.location.replace(new URL(url, location.href).href); } catch (_) { iframe.src = url; }
}

let arState = null; // null = 걸어도 된다 · { step: 'busy' | 'failed' | 'not_test_data', done, why }
const appResetting = () => !!arState;
const arWait = (ms) => new Promise((r) => setTimeout(r, ms));
const arFrames = () => selectedApps().map((app) => ({ id: app.id, label: app.label || app.id, iframe: frameRefs[app.id]?.iframe })).filter((f) => f.iframe);

// 레인 하나가 처음 화면인가 — 보여야 할 것이 보이고, 없어야 할 것이 없다.
function arAtStart(doc, rule) {
  const seen = (id) => [...(doc?.querySelectorAll('[data-testid="' + CSS.escape(id) + '"]') ?? [])].some((el) => el.getClientRects().length > 0);
  return seen(rule.shown) && !(rule.absent ?? []).some(seen);
}

// 아직 처음 화면이 아닌 레인들의 이름. 다 닿으면 빈 목록.
async function arWaitStart(rules) {
  const frames = arFrames().filter((f) => rules.some((r) => r.lane === f.id));
  const until = Date.now() + START_WAIT;
  let since = null, late = frames;
  while (Date.now() < until) {
    late = frames.filter((f) => {
      try { return !arAtStart(f.iframe.contentDocument, rules.find((r) => r.lane === f.id)); } catch (_) { return true; }
    });
    since = late.length ? null : since ?? Date.now();
    if (since && Date.now() - since >= START_HOLD) return [];
    await arWait(100);
  }
  return late.map((f) => f.label);
}

async function arBlank() {
  await Promise.all(arFrames().map(({ iframe }) => Promise.race([
    new Promise((r) => { iframe.addEventListener('load', r, { once: true }); laneGo(iframe, 'about:blank'); }), arWait(3000),
  ])));
}

function arEnd(next, done) {
  arState = next;
  render();
  if (!next && done) _showPathToast(done);
}

/** 앱을 처음으로. done = 다 된 뒤 보일 한마디. */
async function resetApp(done = null) {
  const decl = state.config?.replay?.app_reset;
  if (!decl) { remountFrames(); if (done) _showPathToast(done); return; }
  if (arState?.step === 'busy') return;
  arState = { step: 'busy', done };
  render();
  try {
    await arBlank();
    const r = await postJson('/sim/app-reset', {});
    if (!r?.ok) { arEnd({ step: r?.error === 'not_test_data' ? 'not_test_data' : 'failed', done }); return; }
    for (const key of Object.values(decl.forget ?? {}).flat()) localStorage.removeItem(key);
    remountFrames();
    const late = await arWaitStart(decl.start ?? []);
    arEnd(late.length ? { step: 'failed', done, why: late.join(' · ') + ' 이(가) 처음 화면이 아니에요' } : null, done);
  } catch (e) {
    console.error('[shell] 처음으로 돌리기 실패', e);
    arEnd({ step: 'failed', done });
  }
}

// 시험용 자료가 아닐 때만 — 비우지 않은 채 화면을 다시 띄운다.
function arLeaveAsIs() {
  remountFrames();
  arEnd(null);
}

// 걷는 중에 앱 화면이 사라졌는가 — 흰 화면 대신 까닭과 [다시]를 보인다 (M2-1219-C).
const DEAD_HOLD = 1500; // 이만큼 계속 비어 있어야 멈춘 것 — 화면이 바뀌는 순간을 세지 않게
const arLanes = {};     // 레인 → { doc, drawn, since, error, dead }

function arEmpty(doc) {
  const body = doc?.body;
  return !body || (!body.innerText.trim() && ![...body.querySelectorAll('img,svg,canvas,video,input')].some((el) => el.getClientRects().length > 0));
}

function arWatch() {
  let changed = false;
  for (const { id, iframe } of arFrames()) {
    const lane = arLanes[id] ??= {};
    let why = null;
    try {
      const win = iframe.contentWindow, blank = win.location.href === 'about:blank';
      if (lane.doc !== win.document) {
        Object.assign(lane, { doc: win.document, drawn: lane.drawn && blank, since: null, error: null });
        win.addEventListener('error', (e) => { lane.error = String(e.message || '').slice(0, 200); });
      }
      const empty = arEmpty(win.document);
      if (!empty) lane.drawn = true;
      lane.since = empty && lane.drawn && !arState ? lane.since ?? Date.now() : null;
      if (lane.since && Date.now() - lane.since >= DEAD_HOLD) why = blank ? '앱이 빈 페이지로 넘어갔어요' : lane.error || '앱이 아무것도 그리지 않아요';
    } catch (_) { /* 다른 주소로 넘어가는 중 */ }
    if (why !== (lane.dead ?? null)) { lane.dead = why; changed = true; if (why) console.error('[shell] 앱 화면이 멈춤', id, why); }
  }
  if (changed) render();
}
setInterval(arWatch, 500);

function arRevive(appId) {
  const { iframe } = frameRefs[appId];
  arLanes[appId] = {};
  laneGo(iframe, iframe.getAttribute('data-src') + '?_t=' + Date.now());
  render();
}

function arPaint(appId, body) {
  const old = body.querySelector('.ar-cover');
  const dead = arLanes[appId]?.dead;
  if (!arState && dead) {
    if (old?.dataset.sig === 'dead' + dead) return;
    old?.remove();
    const label = selectedApps().find((a) => a.id === appId)?.label || appId;
    body.appendChild(h('div', { class: 'ar-cover bad', role: 'alert', 'data-sig': 'dead' + dead, 'data-testid-app-dead': appId }, [
      h('div', {}, label + ' 화면이 멈췄어요 · ' + dead),
      h('button', { class: 'end-btn', 'data-testid-app-dead-again': appId, onClick: () => arRevive(appId) }, '다시'),
    ]));
    return;
  }
  if (!arState) { old?.remove(); return; }
  const { step, done, why } = arState;
  const sig = step + (why ?? '');
  if (old?.dataset.sig === sig) return;
  old?.remove();
  body.appendChild(h('div', { class: 'ar-cover' + (step === 'busy' ? '' : ' bad'), role: step === 'busy' ? 'status' : 'alert', 'data-sig': sig, 'data-testid-app-reset': step }, [
    h('div', {}, AR_TEXT[step] + (why ? ' · ' + why : '')),
    step === 'failed' ? h('button', { class: 'end-btn', 'data-testid-app-reset-again': '1', onClick: () => resetApp(done) }, '다시') : null,
    step === 'not_test_data' ? h('button', { class: 'end-btn', 'data-testid-app-reset-leave': '1', onClick: arLeaveAsIs }, '비우지 않고 이어 걷기') : null,
  ]));
}

registerPart({ id: 'app-reset', paintFrame: arPaint, pausesWalk: appResetting });

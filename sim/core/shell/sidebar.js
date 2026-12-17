// sim/core/shell/sidebar.js — 왼쪽 사이드바 (M3-1217-B · 설계심 2단계 일감 A).
// 계획서 docs/plans/sim-stage2-plan-20261217.md 3-1 · 3-2 · 4(c) · 시안 sim-stage2-wire-20261217.html ① ②
//   - 폭 260px · 왼쪽 위 [≡] (닫혀도 같은 자리) · ⌘\ / Ctrl+\ 로 열고 닫기
//   - 밀어내기: 열면 본문이 오른쪽으로 (덮지 않는다 — 덮으면 POS 화면이 가려져 Shift+클릭이 막힌다)
//   - localStorage['sim.sidebar.open'] 기억 · 기본 열림 · 창 폭 < 1280px 이면 처음엔 닫힘
//   - 칸: ① 경로 목록 ② 보낸 말풍선 ③ 제안 ④ 접수 상태 — ③ ④ 는 빈 자리.
//     다른 일감(E 접수 상태 · G 제안 줄기)은 sidebarSection(id, render) 로만 칸을 채운다.

const SIDEBAR_KEY = 'sim.sidebar.open';
const SIDEBAR_WIDE = 1280;

// 처음 열림 여부: 기억('1'/'0')이 있으면 그것 · 없으면 창 폭이 1280 이상일 때만 열림.
function sidebarInitialOpen(stored, width) {
  if (stored === '1') return true;
  if (stored === '0') return false;
  return width >= SIDEBAR_WIDE;
}

let sbOpen = (() => {
  let stored = null;
  try { stored = window.localStorage.getItem(SIDEBAR_KEY); } catch (_) {}
  return sidebarInitialOpen(stored, window.innerWidth);
})();
// 사이드바가 따로 읽어 두는 것 — 모달(state.pathList · state.sentBubbles)과 섞지 않는다 (모달을 닫아도 사이드바는 그대로).
let sbPaths = { loading: true, approved: [], failed: [] };
let sbSent = { loading: true, items: [] };

// 칸 목록. render() → Node | Node[] | null. 비어 있으면 빈 자리 문구(empty)를 보인다.
const SIDEBAR_SECTIONS = [
  { id: 'paths', title: '경로 목록', render: renderSidebarPaths },
  { id: 'sent', title: '보낸 말풍선', render: renderSidebarSent },
  { id: 'proposals', title: '제안', render: null, empty: '오케가 올린 제안이 여기 모여요 (다음 일감)' },
  { id: 'intake', title: '접수 상태', render: null, empty: '감시 장치가 받았는지 여기 보여요 (다음 일감)' },
];

// 칸 등록 · 바꾸기 — 같은 id 면 그 칸의 render 를 바꾸고, 새 id 면 맨 아래에 더한다.
function sidebarSection(id, renderFn, title) {
  const at = SIDEBAR_SECTIONS.find((s) => s.id === id);
  if (at) { at.render = renderFn; if (title) at.title = title; }
  else SIDEBAR_SECTIONS.push({ id, title: title ?? id, render: renderFn });
  if (typeof shellSlots !== 'undefined' && shellSlots) render();
}
if (typeof window !== 'undefined') window.sidebarSection = sidebarSection;

function setSidebarOpen(on) {
  sbOpen = !!on;
  try { window.localStorage.setItem(SIDEBAR_KEY, sbOpen ? '1' : '0'); } catch (_) {}
  render();
  // 본문 폭이 바뀌었다 — 두 앱 화면 배율(shellFit)을 다시 맞춘다. 그림이 늦게 잡히는 브라우저를 위해 한 번 더.
  const refit = () => window.dispatchEvent(new Event('resize'));
  refit();
  setTimeout(refit, 220);
}
const toggleSidebar = () => setSidebarOpen(!sbOpen);

// ⌘\ (Claude 앱의 Hide Sidebar 와 같은 버릇) · Ctrl+\ 도.
document.addEventListener('keydown', (e) => {
  if (!(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey) return;
  if (e.key !== '\\' && e.code !== 'Backslash') return;
  e.preventDefault();
  e.stopPropagation();
  toggleSidebar();
}, true);

// ── 칸 ①: 경로 목록 — 상태별 개수 + 요약 줄. 줄을 누르면 모달 목록이 그 길의 자세히를 연다 (library.js 연결 · 되돌리기 그대로).
// 사이드바 줄은 자기 testid(sb-*)와 자기 요약 글자만 그린다 — 모달 줄(renderPathRow)을 다시 쓰면 줄 안 testid(path-state …)와
// 글자가 두 벌이 되어 기존 시험이 엉뚱한 것을 센다 (#322 리뷰 B2).
function renderSidebarPaths() {
  const list = sbPaths;
  if (list.loading) return h('div', { class: 'sbar-empty' }, '불러오는 중…');
  if (list.broken) return h('div', { class: 'sbar-empty' }, '저장소를 못 읽었어요');
  const counts = pathStateCounts(list);
  const rows = [...list.failed, ...list.approved];
  return [
    counts.length ? h('div', { class: 'sbar-counts' }, counts.map((c) => h('span', {
      class: 'sbar-count', 'data-testid-sb-path-count': c.state,
    }, [h('span', { class: 'sbar-dot ' + c.state }), c.label + ' ' + c.n]))) : null,
    rows.length ? h('div', { class: 'sbar-rows' }, rows.map(sidebarPathRow)) : h('div', { class: 'sbar-empty' }, '아직 저장한 경로가 없어요'),
  ];
}

function sidebarPathRow(row) {
  const st = row.state === 'approved' ? 'approved' : row.state;
  return h('button', { class: 'sbar-row', type: 'button', 'data-testid-sb-path-row': row.id, 'data-sb-state': st, title: row.id, onClick: () => openPathFromSidebar(row) }, [
    h('span', { class: 'sbar-dot ' + st }),
    h('span', { class: 'sbar-row-main' }, [
      h('span', { class: 'sbar-row-t' }, rowFlow(row)),
      h('span', { class: 'sbar-row-m' }, whenWib(row.at) + ' · ' + (st === 'approved' ? '통과' : FAIL_STATES[st] ?? st)),
    ]),
  ]);
}

// ── 칸 ②: 보낸 말풍선 — 요약 줄만 (시각 · 단계 · 글 한 줄). 나와야 하는 값 · 사진 · 제안 · 답 카드는 모달(보낸 말풍선)에서 본다.
function renderSidebarSent() {
  const sb = sbSent;
  if (sb.loading) return h('div', { class: 'sbar-empty' }, '불러오는 중…');
  if (sb.failed) return h('div', { class: 'sbar-empty' }, '저장소를 못 읽었어요');
  if (!sb.items.length) return h('div', { class: 'sbar-empty' }, '아직 보낸 말풍선이 없어요');
  return h('div', { class: 'sbar-rows' }, sb.items.map((b) => h('div', { class: 'sbar-row sbar-sent', 'data-testid-sb-sent-bubble': b.id, title: b.id }, [
    h('span', { class: 'sbar-row-main' }, [
      h('span', { class: 'sbar-row-m' }, sentWhen(b.at) + (b.step_id ? ' · ' + b.step_id + '단계' : '')),
      h('span', { class: 'sbar-row-t' }, b.text || '(글 없음)'),
    ]),
  ])));
}

const sectionCount = (id) => (id === 'paths' && !sbPaths.loading && !sbPaths.broken ? sbPaths.approved.length + sbPaths.failed.length
  : id === 'sent' && !sbSent.loading && !sbSent.failed ? sbSent.items.length : null);

function renderSidebarSection(sec) {
  let body = null;
  try { body = sec.render ? sec.render() : null; } catch (e) { console.error('[shell] sidebar.' + sec.id + ' 실패', e); }
  const nodes = (Array.isArray(body) ? body : [body]).flat().filter(Boolean);
  const n = sectionCount(sec.id);
  return h('section', { class: 'sbar-sec', 'data-testid-sidebar-section': sec.id }, [
    h('h3', { class: 'sbar-h' }, [h('span', {}, sec.title), n == null ? null : h('span', { class: 'sbar-n' }, String(n))]),
    ...(nodes.length ? nodes : [h('div', { class: 'sbar-empty' }, sec.empty ?? '아직 없어요')]),
  ]);
}

// app.js render() 가 부른다. slot = ensureShell 의 sidebar 슬롯.
// [≡] 와 겉 aside 는 한 번만 만들고 속성만 바꾼다 — 다시 그릴 때마다 단추가 바뀌면 누르던 포커스 · 자리가 흔들린다.
let sbEls = null;
function renderSidebarInto(slot) {
  if (!sbEls || !slot.contains(sbEls.aside)) {
    const toggle = h('button', { class: 'sbar-toggle', type: 'button', 'data-testid-sidebar-toggle': '1', 'aria-controls': 'sim-sidebar', onClick: toggleSidebar }, '≡');
    const body = h('div', { class: 'sbar-body' });
    const aside = h('aside', { id: 'sim-sidebar', class: 'sbar', 'data-testid-sidebar': '1', 'aria-label': '사이드바' }, [h('div', { class: 'sbar-top' }, h('b', {}, '설계심')), body]);
    slot.replaceChildren(toggle, aside);
    sbEls = { toggle, aside, body };
  }
  const { toggle, aside, body } = sbEls;
  const tip = (sbOpen ? '사이드바 닫기' : '사이드바 열기') + ' (⌘\\)';
  toggle.setAttribute('aria-expanded', String(sbOpen));
  toggle.setAttribute('aria-label', tip);
  toggle.title = tip;
  aside.classList.toggle('open', sbOpen);
  aside.setAttribute('aria-expanded', String(sbOpen));
  aside.toggleAttribute('inert', !sbOpen);
  if (sbOpen) aside.removeAttribute('aria-hidden'); else aside.setAttribute('aria-hidden', 'true');
  const scroll = body.scrollTop;
  body.replaceChildren(...SIDEBAR_SECTIONS.map(renderSidebarSection));
  body.scrollTop = scroll;
  root.classList.toggle('sbar-closed', !sbOpen);
  watchFramesWidth();
  reloadPathsWhenDecided();
}

// 길을 마친 순간(승인 · 실패 저장 · 버리기 — 셸이 pathEnded 를 true 에서 false 로 내린다) 경로 목록을 바로 다시 읽는다 (M2-1217-AC · #325 리뷰 nit 1).
// 예전에는 처음 한 번과 30초 받기(ui.js checkUpdates)에만 읽어서, 승인 직후 [새 길 시작] 설명이 "승인한 길은 남아요" 인데
// 사이드바는 최대 30초 동안 옛 수(처음이면 경로 목록 0)를 보였다. 다시 읽는 것은 GET 두 번뿐이라 버리기 때도 그냥 읽는다.
let sbSeenEnded = false;
function reloadPathsWhenDecided() {
  const ended = typeof state !== 'undefined' && !!state?.pathEnded;
  const decided = sbSeenEnded && !ended;
  sbSeenEnded = ended;
  if (!decided) return;
  loadSidebar().then((changed) => {
    // 다시 그리면 쓰던 칸의 글자 조합이 끊긴다 — 그때는 다음 그리기 때 새 수가 보인다 (checkUpdates 와 같은 규칙).
    if (changed && !['TEXTAREA', 'INPUT'].includes(document.activeElement?.tagName)) render();
  }).catch((e) => console.error('[shell] sidebar 다시 읽기 실패', e));
}

// 두 앱 화면 칸(.frames) 폭이 창 크기와 상관없이 바뀔 때(사이드바 열고 닫기 · 말풍선 칸이 나타나고 사라짐 —
// 빈 안내 칸이 이제 폭을 먹지 않으므로) 배율(shellFit)을 다시 맞춘다. 배율은 창 resize 만 듣는다.
let sbFramesObs = null, sbFramesEl = null, sbFramesW = 0;
function watchFramesWidth() {
  if (typeof ResizeObserver !== 'function') return;
  const el = document.querySelector('.frames');
  if (!el || el === sbFramesEl) return;
  sbFramesObs?.disconnect();
  sbFramesEl = el; sbFramesW = el.getBoundingClientRect().width;
  sbFramesObs = new ResizeObserver(() => {
    const w = el.getBoundingClientRect().width;
    if (Math.abs(w - sbFramesW) < 1) return;
    sbFramesW = w;
    window.dispatchEvent(new Event('resize'));
  });
  sbFramesObs.observe(el);
}

// 두 앱 화면 배율 — 프레임마다 { w: 원래 폭, min: CSS 최소 폭, edge: 테두리 몫 } 을 받아
// Σ max(min, round(w·fit)) + Σ edge + gap ≤ avail 이 되는 가장 큰 fit (0.3 ~ 1).
// 예전 셈(Σw + gap 만)은 최소 폭 · 테두리를 빼먹어 사이드바로 좁아진 1024 에서 12px 넘쳤다 (#322 리뷰 B1). app.js installShellFitWatcher 가 쓴다.
function framesFit(frames, avail, gap = 12) {
  const need = (f) => frames.reduce((a, x) => a + Math.max(x.min ?? 0, Math.round(x.w * f)) + (x.edge ?? 0), 0) + Math.max(0, frames.length - 1) * gap;
  if (need(1) <= avail) return 1;
  let lo = 0.3, hi = 1;
  if (need(lo) > avail) return lo;
  for (let i = 0; i < 24; i++) { const mid = (lo + hi) / 2; if (need(mid) <= avail) lo = mid; else hi = mid; }
  return Math.floor(lo * 1000) / 1000;
}

// ── 읽기 — 처음 한 번 · 채널이 바뀌면(ui.js checkUpdates → refresh) 다시.
async function loadSidebar() {
  const [p, b] = await Promise.all([getJson('/sim/paths'), getJson('/sim/bubbles')]);
  const nextPaths = p?.ok ? { loading: false, approved: p.approved ?? [], failed: p.failed ?? [] } : { loading: false, broken: true, approved: [], failed: [] };
  const nextSent = { loading: false, items: b?.bubbles ?? [], failed: !b?.ok };
  const changed = JSON.stringify([nextPaths, nextSent]) !== JSON.stringify([sbPaths, sbSent]);
  sbPaths = nextPaths; sbSent = nextSent;
  return changed;
}

registerPart({
  id: 'sidebar',
  refresh: loadSidebar,
});
// 처음 그린 뒤 채운다. getJson 은 app.js 에 있어 모든 스크립트가 선 뒤(DOMContentLoaded)에 읽는다.
document.addEventListener('DOMContentLoaded', () => {
  loadSidebar().then(() => { if (shellSlots) render(); });
});

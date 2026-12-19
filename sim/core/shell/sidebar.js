// sim/core/shell/sidebar.js — 왼쪽 사이드바 (M3-1217-B · 설계심 2단계 일감 A).
// 계획서 docs/plans/sim-stage2-plan-20261217.md 3-1 · 3-2 · 4(c) · 시안 sim-stage2-wire-20261217.html ① ②
//   - 폭 260px · 왼쪽 위 [≡] (닫혀도 같은 자리) · ⌘\ / Ctrl+\ 로 열고 닫기
//   - 밀어내기: 열면 본문이 오른쪽으로 (덮지 않는다 — 덮으면 앱 화면이 가려져 Shift+클릭이 막힌다)
//   - localStorage['sim.sidebar.open'] 기억 · 기본 열림 · 창이 레인들과 나란히 서기에 좁으면 처음엔 닫힘 (sidebarNeedWidth)
//   - 칸 (M1-1217-AD · Kyu 12-17 "권고대로."): 위에서부터 ① 제안 ② 진행 중 ③ 경로 목록 — 순서는 SIDEBAR_ORDER 한 곳.
//     · 맨 아래 한 줄 = 접수 상태(감시 장치) — 칸이 아니라 늘 보이는 바닥 줄 (SIDEBAR_FOOT).
//     · '진행 중' = 보낸 말풍선 · 되물음 중 답이 안 온 것만 (intake 상태 ≠ answered) · 비면 칸을 숨긴다 · 줄을 누르면 제안 창 / 보낸 말풍선 창.
//     · 옛 기록(legacy — 감시 장치가 생기기 전에 보낸 것)은 '진행 중' 개수 · 줄에서 빼고 칸 맨 아래 "이전 기록 N개" 한 줄로 접는다 (M2-1218-E · 기본 접힘 · 기억).
//     · 칸마다 머리줄(제목 + 개수)을 눌러 접기 · 펼치기 — localStorage['sim.sidebar.fold.<id>'] 기억 · 기억이 없으면 경로 목록만 접힘.
//     · 칸마다 높이 상한 — 사이드바 높이(100vh)를 칸들이 나눠 쓰고 칸 안에서 스크롤한다 (사이드바가 아래로 늘지 않는다).
//     다른 일감(접수 상태 · 제안 줄기 · 새 칸)은 sidebarSection(id, render, title) 로만 칸을 채운다 — 순서 · 접기 · 높이 상한이 똑같이 붙는다.

const SIDEBAR_KEY = 'sim.sidebar.open';
const SIDEBAR_W = 260;      // sidebar.css .sbar
const SIDEBAR_MAIN_PAD = 32; // sidebar.css .sim-main 좌우
const SIDEBAR_LANE_GAP = 12; // index.html .frames
const SIDEBAR_OFF_LANE_W = 260; // 꺼진 레인 안내 칸
// 레인을 원래 폭의 이만큼까지 줄여도 읽힌다고 본다 — 820 + 520 두 레인이 예전 기준(창 1280)과 같은 답이 되게 맞춘 값.
const SIDEBAR_LANE_SHRINK = 0.728;

// 사이드바를 열고도 레인이 다 읽히는 창 폭 = 사이드바 + 본문 여백 + 레인 사이 + 레인 폭의 합. lanes = [{ w, min? }] · min(설정 min_width)이 있으면 그것.
function sidebarNeedWidth(lanes) {
  const sum = lanes.reduce((a, l) => a + (l.min ?? l.w * SIDEBAR_LANE_SHRINK), 0);
  return SIDEBAR_W + SIDEBAR_MAIN_PAD + SIDEBAR_LANE_GAP * Math.max(0, lanes.length - 1) + Math.ceil(sum);
}

// 처음 열림 여부: 기억('1'/'0')이 있으면 그것 · 없으면 창 폭이 need 이상일 때만 열림.
function sidebarInitialOpen(stored, width, need) {
  if (stored === '1') return true;
  if (stored === '0') return false;
  return width >= need;
}

let sbOpen = false;
// 설정을 읽은 뒤 · 처음 그리기 전에 한 번 (app.js loadConfig).
function sidebarFitLanes() {
  let stored = null;
  try { stored = window.localStorage.getItem(SIDEBAR_KEY); } catch (_) {}
  const on = selectedApps().map((a) => ({ w: state.frame[a.id]?.w ?? 640, min: a.min_width }));
  sbOpen = sidebarInitialOpen(stored, window.innerWidth, sidebarNeedWidth([...on, ...offApps().map(() => ({ min: SIDEBAR_OFF_LANE_W }))]));
}
// 사이드바가 따로 읽어 두는 것 — 모달(state.pathList · state.sentBubbles)과 섞지 않는다 (모달을 닫아도 사이드바는 그대로).
let sbPaths = { loading: true, approved: [], failed: [] };
let sbSent = { loading: true, items: [] };
let sbIntake = { items: {}, acked: [], watch: null }; // 보낸 말풍선 · 되물음의 접수 기록 (GET /sim/intake · 사다리는 intake.js)

// 칸 순서 — 이 배열 한 곳. 여기 없는 id 로 등록한 칸은 그 뒤에 등록한 차례대로 붙는다.
const SIDEBAR_ORDER = ['proposals', 'active', 'paths'];
// 칸이 아니라 맨 아래 한 줄로 늘 보이는 것.
const SIDEBAR_FOOT = 'intake';
// 기억이 없을 때 접혀 있는 칸.
const SIDEBAR_LEGACY_FOLD = 'active.legacy'; // 칸 안의 접는 줄 — 칸 접기와 같은 기억 규칙을 쓴다
const SIDEBAR_FOLDED_DEFAULT = new Set(['paths', SIDEBAR_LEGACY_FOLD]);
const SIDEBAR_FOLD_KEY = (id) => 'sim.sidebar.fold.' + id;

// 칸 목록. render() → Node | Node[] | null. 비어 있으면 빈 자리 문구(empty)를 보인다 · hideEmpty 면 칸을 숨긴다.
// count() → 머리줄 개수 (null 이면 안 보임). 접혀도 개수는 보인다.
const SIDEBAR_SECTIONS = [
  { id: 'proposals', title: '제안', render: null, empty: '오케가 올린 제안이 여기 모여요', count: () => (typeof ppItems !== 'undefined' && ppItems.length ? ppItems.filter(ppWaiting).length : null) },
  { id: 'active', title: '진행 중', render: renderSidebarActive, hideEmpty: true, count: () => sbActiveRows().length },
  { id: 'paths', title: '경로 목록', render: renderSidebarPaths, count: () => (!sbPaths.loading && !sbPaths.broken ? sbPaths.approved.length + sbPaths.failed.length : null) },
  { id: 'intake', title: '접수 상태', render: null, empty: '감시 장치가 받았는지 여기 보여요' },
];

// 칸 등록 · 바꾸기 — 같은 id 면 그 칸의 render 를 바꾸고, 새 id 면 SIDEBAR_ORDER 뒤에 더한다.
function sidebarSection(id, renderFn, title) {
  const at = SIDEBAR_SECTIONS.find((s) => s.id === id);
  if (at) { at.render = renderFn; if (title) at.title = title; }
  else SIDEBAR_SECTIONS.push({ id, title: title ?? id, render: renderFn });
  if (typeof shellSlots !== 'undefined' && shellSlots) render();
}
if (typeof window !== 'undefined') window.sidebarSection = sidebarSection;

// 그릴 차례 — SIDEBAR_ORDER 의 칸 → 그 밖에 등록된 칸(등록 차례). 바닥 줄은 빠진다.
function sidebarOrdered(sections = SIDEBAR_SECTIONS) {
  const rank = (s) => { const i = SIDEBAR_ORDER.indexOf(s.id); return i < 0 ? SIDEBAR_ORDER.length + sections.indexOf(s) : i; };
  return sections.filter((s) => s.id !== SIDEBAR_FOOT).sort((a, b) => rank(a) - rank(b));
}

// 접힘 여부: 기억('1' 접힘 · '0' 펼침)이 있으면 그것 · 없으면 기본(경로 목록 · 이전 기록만 접힘).
function sidebarFoldedOf(id, stored) {
  if (stored === '1') return true;
  if (stored === '0') return false;
  return SIDEBAR_FOLDED_DEFAULT.has(id);
}
function sidebarFolded(id) {
  let stored = null;
  try { stored = window.localStorage.getItem(SIDEBAR_FOLD_KEY(id)); } catch (_) {}
  return sidebarFoldedOf(id, stored);
}
function setSidebarFolded(id, folded) {
  try { window.localStorage.setItem(SIDEBAR_FOLD_KEY(id), folded ? '1' : '0'); } catch (_) {}
  render();
}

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

// ── 칸 ②: 진행 중 — 보낸 말풍선 · 되물음 중 답이 안 온 것만 (M1-1217-AD).
// 상태 점 · 문구는 intake.js 사다리 그대로: 이 화면에서 보낸 것 = intakeLabelOf(화면 번호) · 저장소에서 읽은 것 = intakeLabel(접수 기록).
// 줄 = { id(저장소 번호) · at · step · text · lab · parent(제안이 달린 말풍선 번호 | null) · kind('bubble'|'reask') }
// 되물음 기록은 제안 줄기(proposal.js ppIntake)가 먼저 읽어 두었을 수 있다 — 사이드바가 제안보다 먼저 읽힌 때.
function sbIntakeRec(id) {
  const pp = typeof ppIntake !== 'undefined' ? ppIntake : { items: {}, acked: [] };
  return sbIntake.items[id] ?? intakeStore.items[id] ?? pp.items[id]
    ?? (sbIntake.acked.includes(id) || intakeStore.acked.has(id) || pp.acked.includes(id) ? { state: 'acked' } : null);
}
// 답이 안 온 것 전부 = 지금 움직이는 것(sbActiveRows) + 옛 기록(sbLegacyRows).
const sbIsLegacy = (r) => r.lab.state === 'legacy';
const sbActiveRows = (now) => sbOpenRows(now).filter((r) => !sbIsLegacy(r));
const sbLegacyRows = (now) => sbOpenRows(now).filter(sbIsLegacy);
function sbOpenRows(now = Date.now()) {
  if (typeof intakeLabel !== 'function') return [];
  const watchAt = (intakeStore.watch ?? sbIntake.watch)?.at ?? null;
  const pp = typeof ppItems !== 'undefined' ? ppItems : [];
  const parentOf = new Map();
  for (const item of pp) {
    parentOf.set(item.bubble.id, item.bubble.id);
    for (const r of item.reproposals ?? []) parentOf.set(r.id, item.bubble.id);
  }
  const rows = new Map();
  const add = (id, row) => { if (id && !rows.has(id)) rows.set(id, { id, parent: parentOf.get(id) ?? null, ...row }); };
  // 이 화면에서 보낸 것 — 보낸 직후에도 (저장소 목록을 다시 읽기 전에도) 바로 보인다.
  for (const [screenId, t] of [...intakeStore.tracked.entries()].reverse()) {
    add(t.channelId, { at: t.sentAt, step: null, text: t.text, kind: 'bubble', lab: intakeLabelOf(screenId, now) });
  }
  for (const b of sbSent.items) add(b.id, { at: b.at, step: b.step_id ?? null, text: b.text, kind: 'bubble', lab: intakeLabel(sbIntakeRec(b.id), b.at, watchAt, now) });
  for (const item of pp) for (const r of item.reproposals ?? []) {
    add(r.id, { at: r.at, step: null, text: r.text || '제안 ' + r.n + ' 되물음', kind: 'reask', lab: intakeLabel(sbIntakeRec(r.id), r.at, watchAt, now) });
  }
  return [...rows.values()].filter((r) => r.lab.state !== 'answered').sort((a, b) => String(b.at).localeCompare(String(a.at)));
}

// 줄을 누르면: 제안이 달린 말풍선(또는 그 되물음)이면 제안 창의 그 말풍선 · 아니면 보낸 말풍선 창의 그 말풍선(답 카드도 그 밑에).
// 새 화면은 만들지 않는다 — 머리줄 [제안] · 타임라인 [보낸 말풍선] 이 여는 창 그대로.
// 반짝임 (M1-1217-AF): 대상(창 종류 · id)과 만료 시각을 sbFlash 에 두고, 그 창을 그리는 쪽(ui.js renderSentBubbles ·
//   proposal.js 제안 창)이 sbFlashClass() 로 class 를 붙인다 — 창이 불러오는 중이든 · 폴링으로 다시 그리든 살아남는다.
//   (예전: 그린 노드에 class 를 직접 붙임 → 다시 그리면 새 노드로 바뀌어 사라지고, 2초 안에 못 찾으면 포기했다.)
const SB_FLASH_MS = 1600;
let sbFlash = null; // { pane: 'sent' | 'pp', id, until }
function sbFlashClass(pane, id) {
  return sbFlash && sbFlash.pane === pane && sbFlash.id === id && Date.now() < sbFlash.until ? ' sbar-flash' : '';
}
function sbStartFlash(pane, id, sel) {
  const f = { pane, id, until: Date.now() + SB_FLASH_MS };
  sbFlash = f;
  // 만료 시각은 창이 다 그려진 뒤부터 센다 (불러오는 동안 지나가지 않게) · 처음 보일 때 한 번만 화면 안으로 굴린다.
  let shown = false;
  const tick = () => {
    if (sbFlash !== f) return;
    const el = document.querySelector(sel);
    if (el && !shown) { shown = true; f.until = Date.now() + SB_FLASH_MS; el.scrollIntoView({ block: 'nearest' }); }
    if (Date.now() >= f.until) { sbFlash = null; render(); return; }
    setTimeout(tick, 50);
  };
  // 창이 너무 오래 안 뜨면(저장소 느림) 10초 뒤 포기 — 그 사이 다시 그리는 쪽이 class 를 붙여 둔다.
  f.until = Date.now() + 10_000;
  tick();
}
function openActiveRow(row) {
  if (row.parent && typeof ppPanel !== 'undefined') {
    sbStartFlash('pp', row.parent, `[data-testid-pp-item="${CSS.escape(row.parent)}"]`);
    ppPanel = true;
    render();
    return;
  }
  sbStartFlash('sent', row.id, `[data-testid-sent-bubble="${CSS.escape(row.id)}"]`);
  openSentBubbles();
}

function sidebarActiveRow(r) {
  return h('button', {
    class: 'sbar-row sbar-active', type: 'button', title: r.id + ' · ' + r.lab.text,
    'data-testid-sb-active-row': r.id, 'data-testid-intake-row': r.lab.state, 'data-intake-id': r.id, 'data-sb-kind': r.kind,
    onClick: () => openActiveRow(r),
  }, [
    h('span', { class: 'sbar-dot intake-dot intake-' + r.lab.dot + (r.lab.pulse ? ' intake-pulse' : '') }),
    h('span', { class: 'sbar-row-main' }, [
      h('span', { class: 'sbar-row-m', 'data-testid-sb-active-state': r.lab.state }, r.lab.text),
      h('span', { class: 'sbar-row-m' }, [r.at ? sentWhen(r.at) : null, r.step ? r.step + '단계' : null, r.kind === 'reask' ? '되물음' : null].filter(Boolean).join(' · ')),
      h('span', { class: 'sbar-row-t' }, r.text ? String(r.text) : '(글 없음)'),
    ]),
  ]);
}
const sidebarActiveRows = (rows, attrs = {}) => h('div', { class: 'sbar-rows', ...attrs }, rows.map(sidebarActiveRow));

function renderSidebarActive() {
  const active = sbActiveRows(), legacy = sbLegacyRows();
  if (!active.length && !legacy.length) return null;
  const folded = sidebarFolded(SIDEBAR_LEGACY_FOLD);
  return [
    active.length ? sidebarActiveRows(active) : h('div', { class: 'sbar-empty', 'data-testid-sb-active-none': '1' }, '지금 진행 중인 것 없음'),
    legacy.length ? h('button', {
      class: 'sbar-legacy-toggle', type: 'button', 'aria-expanded': String(!folded), 'aria-controls': 'sbar-legacy-rows', 'data-testid-sb-legacy': '1',
      onClick: () => setSidebarFolded(SIDEBAR_LEGACY_FOLD, !folded),
    }, (folded ? '▸ ' : '▾ ') + '이전 기록 ' + legacy.length + '개') : null,
    legacy.length && !folded ? sidebarActiveRows(legacy, { id: 'sbar-legacy-rows', 'data-testid-sb-legacy-rows': '1' }) : null,
  ];
}

function sectionNodes(sec) {
  let body = null;
  try { body = sec.render ? sec.render() : null; } catch (e) { console.error('[shell] sidebar.' + sec.id + ' 실패', e); }
  return (Array.isArray(body) ? body : [body]).flat().filter(Boolean);
}

function renderSidebarSection(sec) {
  const nodes = sectionNodes(sec);
  if (!nodes.length && sec.hideEmpty) return null;
  let n = null;
  try { n = sec.count ? sec.count() : null; } catch (_) {}
  const folded = sidebarFolded(sec.id);
  const bodyId = 'sbar-sec-' + sec.id;
  return h('section', { class: 'sbar-sec' + (folded ? ' folded' : ''), 'data-testid-sidebar-section': sec.id }, [
    h('h3', { class: 'sbar-h' }, h('button', {
      class: 'sbar-fold', type: 'button', 'aria-expanded': String(!folded), 'aria-controls': bodyId, 'data-testid-sb-fold': sec.id,
      onClick: () => setSidebarFolded(sec.id, !folded),
    }, [
      h('span', { class: 'sbar-caret', 'aria-hidden': 'true' }, folded ? '▸' : '▾'),
      h('span', { class: 'sbar-title' }, sec.title),
      n == null ? null : h('span', { class: 'sbar-n' }, String(n)),
    ])),
    folded ? null : h('div', { class: 'sbar-sec-body', id: bodyId, 'data-testid-sb-sec-body': sec.id },
      nodes.length ? nodes : [h('div', { class: 'sbar-empty' }, sec.empty ?? '아직 없어요')]),
  ]);
}

// 맨 아래 한 줄 — 접수 상태 (칸 아님 · 접지 않음 · 늘 보임).
function renderSidebarFoot() {
  const sec = SIDEBAR_SECTIONS.find((s) => s.id === SIDEBAR_FOOT);
  const nodes = sec ? sectionNodes(sec) : [];
  return h('div', { class: 'sbar-foot', 'data-testid-sidebar-section': SIDEBAR_FOOT, 'data-testid-sidebar-foot': '1', role: 'status', 'aria-label': sec?.title ?? '' },
    nodes.length ? nodes : [h('div', { class: 'sbar-empty' }, sec?.empty ?? '')]);
}

// app.js render() 가 부른다. slot = ensureShell 의 sidebar 슬롯.
// [≡] 와 겉 aside 는 한 번만 만들고 속성만 바꾼다 — 다시 그릴 때마다 단추가 바뀌면 누르던 포커스 · 자리가 흔들린다.
let sbEls = null;
// 키보드로 쓰는 사이드바 단추 — 칸 접기 · 진행 중 줄 · 이전 기록 · 경로 줄 · 지난 제안.
const SB_KEY_BUTTONS = ['data-testid-sb-fold', 'data-testid-sb-active-row', 'data-testid-sb-legacy', 'data-testid-sb-path-row', 'data-testid-pp-past'];
function renderSidebarInto(slot) {
  if (!sbEls || !slot.contains(sbEls.aside)) {
    const toggle = h('button', { class: 'sbar-toggle', type: 'button', 'data-testid-sidebar-toggle': '1', 'aria-controls': 'sim-sidebar', onClick: toggleSidebar }, '≡');
    const body = h('div', { class: 'sbar-body' });
    // 칸 머리 · 줄 단추의 Enter/Space 는 keydown 에서 바로 누른다 (M1-1217-AG · #348 리뷰 BB blocker 1).
    // <button> 은 Space 를 keyup 에서야 click 으로 바꾸는데, 그것도 keydown 을 받은 그 노드에서만이다 — 그 사이 render() 가
    // 단추를 새로 만들면 누른 것이 사라진다. body 는 한 번만 만들므로 여기 하나 걸어 두면 다시 그려도 늘 먹는다.
    body.addEventListener('keydown', (e) => {
      if (e.key !== ' ' && e.key !== 'Enter') return;
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.isComposing) return;
      const btn = e.target instanceof Element ? e.target.closest('button') : null;
      if (!btn || !body.contains(btn) || !SB_KEY_BUTTONS.some((a) => btn.hasAttribute(a))) return;
      e.preventDefault(); // 브라우저 기본 처리(keyup 의 click · Enter 의 click)는 막는다 — 두 번 누르지 않게
      if (!e.repeat && !btn.disabled) btn.click();
    });
    const foot = h('div', { class: 'sbar-foot-slot' });
    const aside = h('aside', { id: 'sim-sidebar', class: 'sbar', 'data-testid-sidebar': '1', 'aria-label': '사이드바' }, [h('div', { class: 'sbar-top' }, h('b', {}, '설계심')), body, foot]);
    slot.replaceChildren(toggle, aside);
    sbEls = { toggle, aside, body, foot };
  }
  const { toggle, aside, body, foot } = sbEls;
  const tip = (sbOpen ? '사이드바 닫기' : '사이드바 열기') + ' (⌘\\)';
  toggle.setAttribute('aria-expanded', String(sbOpen));
  toggle.setAttribute('aria-label', tip);
  toggle.title = tip;
  aside.classList.toggle('open', sbOpen);
  aside.setAttribute('aria-expanded', String(sbOpen));
  aside.toggleAttribute('inert', !sbOpen);
  if (sbOpen) aside.removeAttribute('aria-hidden'); else aside.setAttribute('aria-hidden', 'true');
  // 칸마다 안에서 스크롤한다 — 다시 그려도 칸별 스크롤 자리를 지킨다.
  const scroll = new Map([...body.querySelectorAll('[data-testid-sb-sec-body]')].map((el) => [el.getAttribute('data-testid-sb-sec-body'), el.scrollTop]));
  // 다시 그리면 단추가 새로 생긴다 — 키보드로 쓰던 단추(접기 · 줄)에 포커스만 돌려준다 (Tab 자리 유지).
  // 누른 키가 끊기지 않는 것은 위 body keydown 몫이다 (포커스를 옮겨도 keyup 의 click 은 새 노드로 가지 않는다).
  const had = aside.contains(document.activeElement) ? SB_KEY_BUTTONS.find((a) => document.activeElement.hasAttribute(a)) : null;
  const hadVal = had ? document.activeElement.getAttribute(had) : null;
  body.replaceChildren(...sidebarOrdered().map(renderSidebarSection).filter(Boolean));
  if (had) [...body.querySelectorAll(`[${had}]`)].find((el) => el.getAttribute(had) === hadVal)?.focus({ preventScroll: true });
  for (const el of body.querySelectorAll('[data-testid-sb-sec-body]')) el.scrollTop = scroll.get(el.getAttribute('data-testid-sb-sec-body')) ?? 0;
  foot.replaceChildren(renderSidebarFoot());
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
  // 진행 중 칸 — 저장소의 말풍선 · 되물음 접수 기록 (답이 왔는지). 못 읽으면 있던 값을 그대로 둔다.
  const ids = [...new Set([...nextSent.items.map((x) => x.id), ...(typeof ppItems !== 'undefined' ? ppItems : []).flatMap((i) => (i.reproposals ?? []).map((r) => r.id))])];
  const r = ids.length ? await getJson('/sim/intake?ids=' + ids.map(encodeURIComponent).join(',')) : null;
  const nextIntake = r && r.ok !== false ? { items: r.items ?? {}, acked: Array.isArray(r.acked) ? r.acked : [], watch: r.watch ?? null } : sbIntake;
  const changed = JSON.stringify([nextPaths, nextSent, nextIntake]) !== JSON.stringify([sbPaths, sbSent, sbIntake]);
  sbPaths = nextPaths; sbSent = nextSent; sbIntake = nextIntake;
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

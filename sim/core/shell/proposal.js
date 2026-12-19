// sim/core/shell/proposal.js — 화면 제안 (D8): 말풍선 밑에 쌓이는 제안 · [눌러보기] 띠 · [이걸로].
// 화면 정본 = sim/design/flow-20261212/Tabs.dc.html(바꾼 뒤 ①②) · 자리 이름과 쓰는 법 = plans/sim-flow2-contract.md 2절

const PP_SAVE_MS = 60_000;   // 저장은 채널에 올리는 것까지 기다린다

let ppItems = [];            // [{ bubble, proposals: [{ n, title, changes, at }], pick, state }]
let ppPanel = false;
let ppView = null;           // 보는 중인 제안 { id, n, at, lanes, tab, run }
const ppUi = new Map();      // '<BB>' → { busy, error, later }

const ppItem = (id) => ppItems.find((i) => i.bubble.id === id);
const ppUiOf = (id) => { if (!ppUi.has(id)) ppUi.set(id, {}); return ppUi.get(id); };
// 아직 안 골랐거나, 고른 뒤에 새 제안이 왔다.
const ppWaiting = (i) => !i.pick || String(i.proposals.at(-1).at) > String(i.pick.at);
const ppSeeing = (id, n) => ppView?.id === id && ppView.n === n;

async function loadProposals() {
  const { items } = await askInTime('/sim/proposals'); // reply.js — 답이 안 와도 셸의 받아 오기가 멈추지 않게 시간을 정해 둔 것
  const changed = JSON.stringify(items) !== JSON.stringify(ppItems);
  ppItems = items;
  return (await loadChainIntake().catch(() => false)) || changed;
}

// ── 제안 줄기 (M0-1217-RA · 계획서 4절 (e)) ──────────────────────────────────
// 부모 말풍선 → 제안 1 · 제안 2 → 되물음 k. 되물음의 상태는 감시 장치의 접수 기록(GET /sim/intake)을
// intake.js intakeLabel 사다리로만 읽는다 — 여기서 상태 문구를 짓지 않는다.
let ppIntake = { items: {}, acked: [], watch: null };
async function loadChainIntake() {
  const ids = [...new Set(ppItems.flatMap((i) => (i.reproposals ?? []).map((r) => r.id)))];
  if (!ids.length || typeof getJson !== 'function') return false;
  const r = await getJson('/sim/intake?ids=' + ids.map(encodeURIComponent).join(','));
  if (!r || r.ok === false) return false;
  const next = { items: r.items ?? {}, acked: Array.isArray(r.acked) ? r.acked : [], watch: r.watch ?? null };
  const changed = JSON.stringify(next) !== JSON.stringify(ppIntake);
  ppIntake = next;
  return changed;
}
function chainLabel(r, now = Date.now()) {
  if (typeof intakeLabel !== 'function') return null;
  const rec = ppIntake.items[r.id] ?? (ppIntake.acked.includes(r.id) ? { state: 'acked' } : null);
  return intakeLabel(rec, r.at, ppIntake.watch?.at ?? null, now);
}

// 말풍선 팝업 머리 한 줄 — 시안 위에서 고른 대상이면 어느 제안 위의 말인지 (flow.js renderBubblePopover 가 부른다).
function proposalPopoverHead(sel) {
  const p = (sel ?? []).find((t) => t.proposal)?.proposal;
  if (!p) return null;
  return h('div', { class: 'pp-pop-head', role: 'note', 'data-testid-pp-pop-head': String(p.n) }, '제안 ' + p.n + ' 위에 다는 말 — 보내면 이걸 바탕으로 다시 제안해요');
}

// 사이드바 '제안' 칸 — sidebar.js sidebarSection 으로만 채운다.
// M1-1217-AD: Kyu 가 고를 것(아직 [이걸로] 안 누름 · 고른 뒤 새 제안이 옴 = ppWaiting)만 펼쳐 보이고, 고른 것 · 끝난 것은 '지난 제안 N개' 한 줄로 접는다.
let ppPastOpen = false;
function renderProposalChain() {
  if (!ppItems.length) return null;
  const now = Date.now();
  const chainItem = (item) => {
    const b = item.bubble, kids = item.reproposals ?? [];
    return h('div', { class: 'pp-chain-item', 'data-testid-pp-chain': b.id }, [
      h('button', { class: 'sbar-row pp-chain-parent', title: b.id, onClick: () => { ppPanel = true; render(); } }, h('span', { class: 'sbar-row-main' }, [
        h('span', { class: 'sbar-row-t' }, b.text ? String(b.text).slice(0, 40) : b.id),
        h('span', { class: 'sbar-row-m' }, b.where || whereOf(b.targets ?? b.testid ?? [])),
      ])),
      h('div', { class: 'pp-chain-line', 'data-testid-pp-chain-line': b.id }, [
        h('span', { class: 'pp-chain-props' }, item.proposals.map((p) => '제안 ' + p.n + (item.pick?.n === p.n ? ' ✓' : '')).join(' · ')),
        ...kids.map((r, k) => {
          const lab = chainLabel(r, now);
          return h('span', { class: 'pp-chain-kid', title: r.id + (r.text ? ' · ' + r.text : ''), 'data-testid-pp-chain-kid': String(r.n), 'data-intake-state': lab?.state ?? '' },
            '→ 되물음 ' + (k + 1) + ' (제안 ' + r.n + ')' + (lab ? ' · ' + lab.text : ''));
        }),
      ]),
    ]);
  };
  const open = ppItems.filter(ppWaiting), past = ppItems.filter((i) => !ppWaiting(i));
  return [
    open.length ? h('div', { class: 'sbar-rows pp-chain', 'data-testid-pp-chain-open': String(open.length) }, open.map(chainItem))
      : h('div', { class: 'sbar-empty' }, '지금 고를 제안이 없어요'),
    past.length ? h('button', { class: 'pp-past-toggle', type: 'button', 'aria-expanded': String(ppPastOpen), 'data-testid-pp-past': String(past.length), onClick: () => { ppPastOpen = !ppPastOpen; render(); } },
      (ppPastOpen ? '▾ ' : '▸ ') + '지난 제안 ' + past.length + '개') : null,
    past.length && ppPastOpen ? h('div', { class: 'sbar-rows pp-chain pp-chain-past', 'data-testid-pp-chain-past': '1' }, past.map(chainItem)) : null,
  ];
}
// sidebar.js 는 이 파일보다 늦게 불린다 — 모든 스크립트가 선 뒤에 칸을 채운다.
if (typeof document !== 'undefined') document.addEventListener('DOMContentLoaded', () => {
  if (typeof sidebarSection === 'function') sidebarSection('proposals', renderProposalChain, '제안');
});

// ── 눌러보기 ────────────────────────────────────────────────────────────────
// 시안은 진짜 앱 위에 덮는다. 앱은 그대로 살아 있어서 [지금 코드로 돌아가기]를 누르면 걷던 자리가 그대로다.
function openProposal(id, p) {
  const named = [...new Set(p.changes.map((c) => c.app))].filter((a) => frameRefs[a]);
  state.sel = [];
  for (const a of state.appIds) _sendClearSel(a);
  ppView = { id, n: p.n, at: p.at, lanes: named.length ? named : state.appIds.slice(0, 1), tab: ppTab(), run: state.runId };
  ppPanel = false;
  Object.assign(state, { sentBubbles: null, pathList: null });
  render();
  document.querySelector('.pp-band')?.scrollIntoView({ block: 'nearest' });
}
function closeProposal() {
  ppView = null;
  state.sel = state.sel.filter((t) => !t.proposal);
  if (!state.sel.length && !state.draft.trim()) resetDraft();
  render();
}
// 앱 화면이 다른 빌드로 바뀌면 이쪽이 비킨다.
const ppTab = () => state.propVer;

// 시안 위에서 고른 대상에는 어느 제안인지 적는다 — 진짜 화면의 부품과 섞이지 않게.
function tagPicked() {
  if (state.draftKind === 'wrong' && state.sel.some((t) => t.proposal)) state.draftKind = 'change'; // "틀림"으로 바꿔 금액을 적으면 시안의 값이 제품의 정답으로 쓰인다
  const fresh = state.sel.filter((t) => ppView.lanes.includes(t.app) && !t.proposal);
  if (!fresh.length) return;
  state.draftKind = 'change'; // 시안의 값은 제품의 틀림이 아니다
  for (const t of fresh) Object.assign(t, { name: '제안 ' + ppView.n + ' · ' + targetLabel(t), proposal: { bubble: ppView.id, n: ppView.n } });
}

const ppMock = (app) => frameRefs[app]?.stage.querySelector('.pp-mock');
// 시안이 셸에 할 수 있는 말은 "내 자리에서 이것을 골랐다" 하나뿐이다. 누른 것 · 값 · 사진은 경로에 안 들어간다. (이 파일이 app.js 보다 먼저 불려서 먼저 받는다)
// 시안 속의 창이 바로 말을 걸 수도 있어서, 막을 곳이 아니라 들어도 되는 곳(셸 자신 · 진짜 앱)을 적는다.
window.addEventListener('message', (ev) => {
  if (!ev.source || ev.source === window || state.appIds.some((a) => frameRefs[a]?.iframe?.contentWindow === ev.source)) return;
  const app = state.appIds.find((a) => ppMock(a)?.contentWindow === ev.source);
  if (!app || ev.data?.type !== 'sim:select' || ev.data.app !== app) ev.stopImmediatePropagation();
});

// 셸은 말풍선 일을 늘 진짜 앱에 시킨다. 시안을 보는 동안은 그 앱의 bridge 가 먼저 여기에 묻고, 참이면 하지 않는다.
// 사진은 찍지 않는다 — 진짜 앱이 찍으면 시안에 단 말풍선에 다른 화면이 붙는다. 단계 사진(__step__)은 진짜 앱의 것이다.
function takeOver(app, m) {
  const mock = ppMock(app);
  if (!mock) return false;
  if (m.type === 'sim:request-shot') return !String(m.bubbleId).startsWith('__step__:');
  if (m.type !== 'sim:clear-sel' && m.type !== 'sim:resize-sel') return false;
  mock.contentWindow.postMessage(m, '*');
  return true;
}

function paintProposal(app, body) {
  const ref = frameRefs[app], shown = !!ppView?.lanes.includes(app);
  laneView(ref).inert = !!ppView; // 안 덮인 화면도 잠근다 — 기록 없이 앱만 움직이면 걷던 길이 어긋난다
  const src = shown ? `/sim/proposals/${ppView.id}/${ppView.n}/?app=${app}&at=${encodeURIComponent(ppView.at ?? '')}` : null, mock = ppMock(app);
  if (mock && mock.getAttribute('src') !== src) mock.remove();
  if (src && !ppMock(app)) ref.stage.append(h('iframe', { class: 'pp-mock', src, sandbox: 'allow-scripts allow-forms allow-modals', title: '제안 ' + ppView.n + ' 시안', 'data-testid-pp-mock': app }));
  if (shown) try { ref.iframe.contentWindow.__sim_take_over__ = (m) => takeOver(app, m); } catch (_) { /* 다른 주소의 앱 */ }
  const veil = body.querySelector('.pp-veil');
  if (!ppView || shown) veil?.remove();
  else if (!veil) body.append(h('div', { class: 'pp-veil', 'data-testid-pp-veil': app }, h('span', {}, '이 제안에서는 안 바뀌는 화면이에요 · 보는 동안은 눌리지 않아요')));
}

// ── 이걸로 ──────────────────────────────────────────────────────────────────
async function pickProposal(id, n) {
  const ui = ppUiOf(id);
  if (ui.busy) return;
  Object.assign(ui, { busy: true, error: null, later: false });
  render();
  let timer;
  const done = await Promise.race([
    postJson('/sim/picks/' + id, { n }),
    new Promise((res) => { timer = setTimeout(() => res({ ok: false, error: '서버가 답하지 않아요 — 다시 눌러 주세요' }), PP_SAVE_MS); }),
  ]);
  clearTimeout(timer);
  ui.busy = false;
  if (done?.ok) {
    ui.later = !done.pushed;
    const item = ppItem(id);
    if (item) Object.assign(item, { pick: { bubble: id, n, at: new Date().toISOString() }, state: 'picked' });
  } else ui.error = '저장하지 못했어요 · ' + (done?.error ?? '서버 응답 없음');
  await Promise.all([loadProposals(), loadMerges()]).catch(() => {}); // 못 읽어도 다음 받기 때 온다. loadMerges = merge.js — 고르자마자 부딪히는지 보인다
  render();
}

// ── 그리기 ──────────────────────────────────────────────────────────────────
const ppAct = (fn) => (e) => { e.stopPropagation(); fn(); };
const ppPickButton = (item, n) => {
  const picked = item.pick?.n === n && !(String(item.proposals.find((p) => p.n === n)?.at) > String(item.pick.at)); // 고른 뒤 바뀐 시안은 다시 고를 수 있다
  return h('button', { class: 'pp-btn pick', disabled: picked || !!ppUiOf(item.bubble.id).busy, 'data-testid-pp-pick': String(n), onClick: ppAct(() => pickProposal(item.bubble.id, n)) }, picked ? '✓ 골랐어요' : '이걸로');
};
function ppSaveNote(id) {
  const ui = ppUiOf(id);
  return ui.busy ? h('div', { class: 'pp-note', role: 'status' }, '저장하는 중…')
    : ui.error ? h('div', { class: 'pp-error', role: 'alert', 'data-testid-pp-error': '1' }, ui.error)
    : ui.later ? h('div', { class: 'pp-note' }, '이 컴퓨터에 저장했어요. 오케에게는 다음 저장 때 같이 가요.') : null;
}

function renderProposals(item) {
  const id = item.bubble.id;
  return h('div', { class: 'pp', 'data-testid-proposals': id, 'data-no-jump': '1', onClick: (e) => e.stopPropagation() }, [
    h('div', { class: 'pp-row' }, item.proposals.map((p) => h('div', { class: 'pp-card' + (ppSeeing(id, p.n) ? ' seeing' : ''), 'data-testid-proposal': String(p.n) }, [
      h('div', { class: 'pp-head' }, [
        h('b', {}, '제안 ' + p.n),
        ppSeeing(id, p.n) ? h('span', { class: 'pp-chip see', 'data-testid-pp-seeing': '1' }, '보는 중') : null,
        item.pick?.n === p.n ? h('span', { class: 'pp-chip picked', 'data-testid-pp-picked': '1' }, '고름') : null,
      ]),
      h('div', { class: 'pp-thumb' }, p.title || '눌러볼 수 있는 시안'),
      h('div', { class: 'pp-acts' }, [
        // 실패 저장 창은 저장하거나 취소해야 닫힌다 — 그 위에서는 앱 화면을 볼 수 없다
        h('button', { class: 'pp-btn', disabled: !!state.failPanel || ppSeeing(id, p.n), 'data-testid-pp-try': String(p.n), onClick: ppAct(() => openProposal(id, p)) }, '눌러보기'),
        ppPickButton(item, p.n),
      ]),
    ]))),
    ppSaveNote(id),
  ]);
}

function proposalsUnder({ id, bubble }) {
  const item = ppItem(id);
  if (item) return renderProposals(item);
  if (kindOf(bubble) !== 'change' || replyItems.some((i) => i.bubble.id === id && i.replies.length)) return null;
  return h('div', { class: 'pp-note', 'data-testid-pp-none': id }, '아직 제안이 없어요. 오케가 시안을 올리면 여기에 제안 1 · 제안 2 로 쌓여요.');
}

// 띠와 [지금 코드로 돌아가기]는 보는 동안 늘 있다 — 제안이 거둬지거나 바뀌어도 나갈 길이 있어야 한다 (M2-1213-AP).
function renderProposalBand() {
  if (ppView && (ppView.tab !== ppTab() || ppView.run !== state.runId)) { ppView = null; state.sel = state.sel.filter((t) => !t.proposal); } // [버리기]로 새로 시작해도 지금 코드로
  if (!ppView) return null;
  const item = ppItem(ppView.id), now = item?.proposals.find((p) => p.n === ppView.n), newer = now && now.at !== ppView.at;
  tagPicked();
  return h('div', { class: 'pp-band', 'data-testid-pp-band': String(ppView.n) }, [
    h('b', { class: 'pp-band-text', role: 'status' }, '제안 ' + ppView.n + (/[2459]$/.test(ppView.n) ? ' 를' : ' 을') + ' 보는 중 · 진짜 코드가 아니에요'),
    !now ? h('span', { class: 'pp-error', role: 'alert', 'data-testid-pp-gone': '1' }, '이 제안은 거둬졌어요')
      : newer ? h('span', { class: 'pp-error', role: 'alert', 'data-testid-pp-newer': '1' }, '이 제안이 바뀌었어요') : null,
    state.sel.some((t) => t.proposal) ? h('span', { class: 'pp-note' }, '시안에는 "틀림"을 달 수 없어요 — "화면 바꾸기"로 가요') : null,
    ppSaveNote(ppView.id),
    h('span', { class: 'pp-gap' }),
    ...(item?.proposals ?? []).filter((p) => p.n !== ppView.n || newer).map((p) => h('button', { class: 'pp-btn', 'data-testid-pp-other': String(p.n), onClick: () => openProposal(ppView.id, p) }, p.n === ppView.n ? '바뀐 것 보기' : '제안 ' + p.n + ' 보기')),
    now && !newer ? ppPickButton(item, ppView.n) : null, // 안 본 것을 고르지 않게
    h('button', { class: 'pp-btn back', 'data-testid-pp-back': '1', onClick: closeProposal }, '지금 코드로 돌아가기'),
  ]);
}

const closePpPanel = () => { ppPanel = false; render(); };
function renderProposalPanel() {
  if (!ppPanel) return null;
  const items = [...ppItems].sort((a, b) => ppWaiting(b) - ppWaiting(a)); // 같은 순서 안에서는 서버가 준 최신순
  const top = document.querySelector('.pp-list')?.scrollTop;
  if (top) queueMicrotask(() => { const el = document.querySelector('.pp-list'); if (el) el.scrollTop = top; });
  return h('div', { class: 'ap-backdrop', 'data-testid-pp-panel': '1', onClick: (e) => { if (e.target === e.currentTarget) closePpPanel(); } },
    h('div', { class: 'ap-modal pp-modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': '화면 제안' }, [
      h('div', { class: 'fp-head' }, [
        h('div', { class: 'fp-title' }, '화면 제안'),
        h('span', { class: 'fp-sub' }, '눌러보고 마음에 드는 것에서 [이걸로]를 누르면 돼요. 나중에 바꿔 골라도 돼요.'),
        h('button', { class: 'ap-close', 'aria-label': '닫기', 'data-testid-pp-panel-close': '1', onClick: closePpPanel }, '✕'),
      ]),
      h('div', { class: 'pp-list' }, items.map((item) => {
        const b = item.bubble, waiting = ppWaiting(item);
        return h('div', { class: 'pp-item' + sbFlashClass('pp', b.id), 'data-testid-pp-item': b.id }, [
          h('div', { class: 'pp-what' }, [
            h('div', { class: 'pp-head' }, [
              h('span', { class: 'rp-kind ' + kindOf(b) }, REPLY_KINDS[kindOf(b)]),
              h('b', { class: 'pp-where' }, b.where || whereOf(b.targets ?? b.testid ?? [])),
              h('span', { class: 'rp-state ' + (waiting ? 'check' : 'solved'), 'data-testid-pp-state': item.state }, !item.pick ? '고르는 중' : waiting ? '새 제안이 왔어요' : '제안 ' + item.pick.n + ' 고름'),
            ]),
            b.text ? h('div', { class: 'pp-text' }, b.text) : null,
          ]),
          renderProposals(item),
        ]);
      })),
    ]));
}

registerPart({
  id: 'proposal',
  header: () => {
    if (!ppItems.length) return null;
    const n = ppItems.filter(ppWaiting).length;
    return h('button', { class: 'pp-count' + (n ? ' on' : ''), 'data-testid-pp-count': String(n), onClick: () => { ppPanel = true; render(); } }, n ? '제안 골라줘 ' + n : '화면 제안');
  },
  banner: renderProposalBand,
  underBubble: proposalsUnder,
  overlay: renderProposalPanel,
  escape: () => {
    if (!ppPanel) return false;
    ppPanel = false;
    return true;
  },
  paintFrame: paintProposal,
  pausesWalk: () => !!ppView,
  refresh: loadProposals,
});

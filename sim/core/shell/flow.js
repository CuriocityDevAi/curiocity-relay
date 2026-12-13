// sim/core/shell/flow.js — M3-1212-E: 설계심 흐름 (통과/실패 종료 · 말풍선 종류와 정답 · 경로 목록).
// 화면 정본 = sim/design/flow-20261212/{Main,Fail}.dc.html · 명세 = specs/screens/simulator.md

const BUBBLE_KINDS = { wrong: '값·동작이 틀림', change: '화면을 바꾸고 싶음', tool: '설계심 도구 문제' };
const ASK_LATER = '오케가 되물을 예정';
// kind 가 없는 옛 말풍선은 틀림으로 읽는다.
const kindOf = (b) => (BUBBLE_KINDS[b?.kind] ? b.kind : 'wrong');
// 경로의 실패 판정에 들어가는 말풍선 — 설계심 도구 문제는 제품과 무관하다.
const isJudged = (b) => kindOf(b) !== 'tool';

const mapScreens = () => (Array.isArray(state.actionMap?.screens) ? state.actionMap.screens : []);

const wrongCount = (bubbles) => bubbles.filter((b) => kindOf(b) === 'wrong').length;
// 통과로 끝낼 수 없는 경로: 걸은 단계가 없거나, 틀림 말풍선이 하나라도 있다 (보냄·안 보냄 무관 · Kyu 12-12 "막기").
function passBlocked() {
  const { steps, bubbles } = currentWalk();
  return steps.length === 0 || wrongCount(bubbles) > 0;
}

// ─────────────────── 대상 이름 ───────────────────
function targetLabel(t) {
  if (!t) return '';
  if (t.kind === 'screen') return '화면 전체';
  const known = t.testid ? state.names[t.app]?.[t.testid]?.ko : null;
  return t.name || known || (t.label ? t.label + ' 박스' : null) || t.testid || '이름 없는 부분';
}
// 고른 요소를 감싼 testid 로 어느 화면인지 찾는다 — 주소가 안 바뀌는 앱도 맞게.
function targetScreenId(t, live = true) {
  if (!t) return null;
  for (const testid of [t.testid, ...(t.within ?? [])]) {
    const id = testid && resolveScreenIdForStep(mapScreens(), { app: t.app, testid });
    if (id) return id;
  }
  if (!live) return null;
  const screen = state._resolvedScreenByApp?.[t.app] ?? state.currentScreenByApp[t.app];
  return screen ? _resolveScreenObj(mapScreens(), { app: t.app, screen })?.id ?? null : null;
}
function whereOf(targets) {
  const t = (targets ?? [])[0];
  if (!t) return '';
  const screen = mapScreens().find((s) => s.id === targetScreenId(t));
  return [laneLabel(t.app), screen?.name, (targets.length > 1 ? targets.map(targetLabel).join(', ') : targetLabel(t))].filter(Boolean).join(' · ');
}

// 서버로 보내는 말풍선 모양 — 보내기·승인·실패 저장이 같이 쓴다.
function bubblePayload(b) {
  return {
    id: b.id, step: b.step, text: b.text, targets: b.targets, sent: !!b.sent, dirty: !!b.dirty,
    revisions: b.revisions ?? [], attachments: b.attachments ?? [], channel_id: b.channel_id ?? null,
    kind: kindOf(b), expected: b.expected ?? null, want_proposal: b.want_proposal ?? kindOf(b) === 'change',
  };
}

// ─────────────────── 말풍선 달기 칸 (화면들 오른쪽) ───────────────────
let _panelSig = null;
function renderBubblePanel(slot) {
  const on = state.sel.length > 0;
  const sig = JSON.stringify([on, state.sel, state.draftKind, state.draftAttachments, state.currentStep]);
  const field = (id) => document.getElementById(id);
  if (sig === _panelSig) { // 쓰던 글자 조합이 끊기지 않게 칸을 다시 만들지 않는다
    if (on && field('draft-popover').value !== state.draft) field('draft-popover').value = state.draft;
    return;
  }
  _panelSig = sig;
  const active = document.activeElement;
  const inPanel = slot.contains(active); // 칸 안 버튼을 누르면 그 버튼이 새로 그려지며 포커스가 빠진다
  const typing = active?.id === 'draft-popover' || active?.id === 'draft-expected' ? { id: active.id, at: [active.selectionStart, active.selectionEnd] } : null;
  if (!on) {
    window.__popover_focused__ = false;
    slot.replaceChildren(h('aside', { class: 'bubble-panel empty', 'aria-label': '말풍선 달기' }, [
      h('div', { class: 'bp-title' }, '말풍선 달기'),
      h('div', { class: 'bp-sub' }, '화면에서 이상한 곳을 Shift + 클릭하면 여기에 적을 수 있어요.'),
      h('div', { class: 'bp-sub' }, '같은 자리를 다시 Shift + 클릭하면 더 바깥 박스를 골라요. Shift + 드래그는 영역 선택.'),
    ]));
    return;
  }
  const last = state.sel[state.sel.length - 1];
  const grow = (by, label, key, can) => h('button', {
    class: 'bp-grow', disabled: !can, title: key, ['data-testid-bubble-' + (by > 0 ? 'wider' : 'narrower')]: '1', onClick: () => resizeSelection(by),
  }, label);
  slot.replaceChildren(h('aside', { class: 'bubble-panel bubble-popover', 'data-testid-bubble-popover': 'bubble-popover', 'aria-label': '말풍선 달기' }, [
    h('div', { class: 'bp-title' }, '말풍선 달기'),
    h('div', { class: 'bp-target' }, [
      h('span', { class: 'bp-sub', 'data-testid-bubble-target': '1' }, '대상: ' + whereOf(state.sel)),
      last.kind === 'screen' ? null : h('span', { class: 'bp-grows' }, [grow(1, '넓히기', '⌥↑', last.wider), grow(-1, '좁히기', '⌥↓', last.narrower)]),
    ]),
    h('div', { class: 'bp-label', id: 'bp-kind-label' }, '종류'),
    h('div', { class: 'bp-kinds', role: 'group', 'aria-labelledby': 'bp-kind-label' }, Object.entries(BUBBLE_KINDS).map(([kind, label]) => h('button', {
      class: 'bp-kind ' + kind + (state.draftKind === kind ? ' on' : ''), 'data-testid-bubble-kind': kind, 'aria-pressed': String(state.draftKind === kind),
      onClick: () => { state.draftKind = kind; render(); },
    }, label))),
    h('label', { class: 'bp-label', for: 'draft-popover' }, '무엇이 이상해?'),
    h('textarea', {
      id: 'draft-popover', 'data-testid-bubble-popover-input': 'bubble-popover-input', value: state.draft,
      onPaste: (e) => attachFromPaste(e, state.draftAttachments),
      onInput: (e) => { state.draft = e.target.value; },
    }),
    renderAttachments(state.draftAttachments, (id) => removeAttachment(state.draftAttachments, id)),
    ...(state.draftKind === 'tool' ? [h('div', { class: 'bp-sub' }, '설계심 도구 문제는 이 경로의 통과·실패와 정답지에 영향을 주지 않아요.')] : [
      h('label', { class: 'bp-label expected', for: 'draft-expected' }, '여기 뭐가 나와야 해? (정답)'),
      h('textarea', {
        id: 'draft-expected', class: 'bp-expected', 'data-testid-bubble-expected': '1', value: state.draftExpected, placeholder: '금액 또는 규칙 한 줄',
        onInput: (e) => { state.draftExpected = e.target.value; },
      }),
      h('div', { class: 'bp-sub' }, '비워도 돼요. 비우면 오케가 명세서에서 찾아 "이게 맞아?" 하고 되물어요. 적은 값은 고친 뒤 자동 테스트의 정답이 돼요.'),
    ]),
    h('div', { class: 'bp-row' }, [
      h('span', { class: 'bp-sub' }, '사진 붙여넣기 ⌘V'),
      h('span', { class: 'bp-grows' }, [
        h('button', { class: 'bp-cancel', 'data-testid-bubble-popover-cancel': 'bubble-popover-cancel', title: 'Esc', onClick: () => clearSel() }, '닫기'),
        h('button', { class: 'bp-save', 'data-testid-bubble-popover-save': 'bubble-popover-save', title: '⌘Enter', onClick: () => saveBubble() }, '말풍선 달기'),
      ]),
    ]),
  ]));
  if (typing && field(typing.id)) {
    field(typing.id).focus({ preventScroll: true });
    field(typing.id).setSelectionRange(...typing.at);
  } else if (inPanel || !window.__popover_focused__) {
    field('draft-popover').focus({ preventScroll: true });
    window.__popover_focused__ = true;
  }
}

function resizeSelection(by) {
  const last = state.sel[state.sel.length - 1];
  if (last && last.kind !== 'screen') frameRefs[last.app]?.iframe?.contentWindow.postMessage({ type: 'sim:resize-sel', by }, '*');
}

// 단 뒤에 고치는 칸: 종류와 정답.
function renderEditIntent(b) {
  return [
    h('div', { class: 'bp-kinds', role: 'group', 'aria-label': '종류' }, Object.entries(BUBBLE_KINDS).map(([kind, label]) => h('button', {
      class: 'bp-kind ' + kind + (state.editKind === kind ? ' on' : ''), 'data-testid-edit-kind': kind, 'aria-pressed': String(state.editKind === kind),
      onClick: (e) => { e.stopPropagation(); state.editKind = kind; render(); },
    }, label))),
    state.editKind === 'tool' ? null : h('textarea', {
      id: 'bubble-edit-expected-' + b.id, class: 'bc-edit-ta', 'data-testid-edit-expected': String(b.id), value: state.editExpected,
      placeholder: '여기 뭐가 나와야 해? (정답)', 'aria-label': '나와야 하는 값',
      onInput: (e) => { state.editExpected = e.target.value; },
    }),
  ];
}

// ─────────────────── 지금 다루는 경로 (M3-1212-G) ───────────────────
// 경로는 늘 하나다: 끝냈지만 아직 안 정한 경로가 있으면 그것, 없으면 걷는 중인 경로.
// 단계와 말풍선을 읽고 쓰는 곳은 모두 walkRecord() 를 거친다 — 목록이 둘이면 말풍선이 한쪽에서 빠진다.
function pendingRecord() {
  const hist = state.pathEnded ? _lastApprovalHist() : null;
  if (!hist?.steps?.length) return null;
  hist.bubbles ??= [];
  return hist;
}
const walkRecord = () => pendingRecord() ?? state;

// 경로 기록의 근거 이름 → 걷는 중일 때의 state 이름
const EVIDENCE = {
  values: 'stepCandidateValues', alerts: 'stepAlerts', shots: 'stepShots',
  marks: 'stepMarks', changes: 'stepChanges', screens: 'stepScreenAfter', replay: 'walkReplay',
};
const liveEvidence = () => Object.fromEntries(Object.entries(EVIDENCE).map(([name, key]) => [name, state[key]]));

function currentWalk() {
  const { steps, bubbles, evidence } = walkRecord();
  const pending = !!pendingRecord();
  return { pending, steps, bubbles, evidence: pending ? evidence ?? {} : liveEvidence() };
}

// 종료를 취소하고 더 걸으면 끝내지 않은 것이다 — 같은 경로를 이어 걷는다 (단계 번호·말풍선·근거 그대로).
// 새로고침 뒤 되살린 경로였으면 true.
function resumeWalk() {
  const hist = pendingRecord();
  state.pathEnded = false;
  if (!hist) return false;
  popRecord();
  Object.assign(state, { steps: hist.steps, bubbles: hist.bubbles, armed: null });
  for (const [name, key] of Object.entries(EVIDENCE)) state[key] = hist.evidence?.[name] ?? {};
  return !!hist.restored;
}
function popRecord() {
  const list = state.pathHistory?.[state.pathId];
  if (!Array.isArray(list)) return;
  list.pop();
  if (list.length === 0) delete state.pathHistory[state.pathId];
}

// 종료 팝업이 떠 있는 동안에는 경로가 바뀌지 않는다.
const isDeciding = () => !!(state.failPanel || state.approvalPanel?.open || state.unsentApproveConfirm);

// ─────────────────── 새로고침해도 말풍선이 남게 (M3-1212-G) ───────────────────
// 말풍선이 달린 경로만 이 브라우저에 적어 둔다. 앱 화면은 새로고침하면 처음으로 돌아가므로 "끝낸 경로"로 되살린다.
const WALK_STORAGE = '__shell_walk__';
let _walkRestored = false; // 되살리기 전에 그리면 빈 경로가 저장된 것을 덮는다
function persistWalk() {
  if (!_walkRestored) return;
  const { steps, bubbles, evidence } = currentWalk();
  try {
    if (bubbles.length === 0) { window.localStorage.removeItem(WALK_STORAGE); return; }
    const walk = { pathId: state.pathId, steps, bubbles, bubbleShots: state.bubbleShots, sentBubbleIds: [...state.sentBubbleIds] };
    try {
      window.localStorage.setItem(WALK_STORAGE, JSON.stringify({ ...walk, evidence: { ...evidence, shots: {} } })); // 단계 사진은 저장 한도를 넘는다
    } catch (_) {
      window.localStorage.setItem(WALK_STORAGE, JSON.stringify(walk));
    }
  } catch (e) { console.warn('[shell] 경로 임시 저장 실패', e.message); }
}
function restoreWalk() {
  _walkRestored = true;
  let walk = null;
  try { walk = JSON.parse(window.localStorage.getItem(WALK_STORAGE)); } catch (_) {}
  if (!walk?.bubbles?.length || !state.paths.some((p) => p.id === walk.pathId)) return;
  Object.assign(state, { pathId: walk.pathId, bubbleShots: walk.bubbleShots ?? {}, sentBubbleIds: new Set(walk.sentBubbleIds) });
  if (walk.steps.length === 0) state.bubbles = walk.bubbles;
  else {
    state.pathHistory[walk.pathId] = [{ endedAt: Date.now(), savedAs: '미승인', steps: walk.steps, bubbles: walk.bubbles, evidence: walk.evidence ?? {}, restored: true }];
    state.pathEnded = true;
  }
  _showPathToast('새로고침 전 경로를 되살렸어 · 말풍선 ' + walk.bubbles.length + '개');
}

// ─────────────────── 종료 3버튼 ───────────────────

// "틀림 2개 · 바꿀 곳 1개" — 정답지가 되면 안 되는 말풍선 수. 없으면 빈 글자.
function judgedCountText(bubbles) {
  const count = (kind) => bubbles.filter((b) => kindOf(b) === kind).length;
  return [['틀림 ', count('wrong')], ['바꿀 곳 ', count('change')]].filter(([, n]) => n).map(([label, n]) => label + n + '개').join(' · ');
}

// 승인 팝업의 [실패로 종료로 바꾸기]
function switchToFail() {
  closeApprovalPanel();
  openFailPanel();
}

function renderEndButtons() {
  const walk = currentWalk();
  const none = walk.steps.length === 0;
  const fail = walk.bubbles.some(isJudged);
  const wrong = wrongCount(walk.bubbles);
  const btn = (cls, label, attrs) => h('button', { class: 'end-btn ' + cls, disabled: none, ...(none ? { title: '걸은 단계가 없어요' } : {}), ...attrs }, label);
  return [
    btn(fail ? 'muted' : 'pass', '통과로 종료', {
      [walk.pending ? 'data-testid-timeline-approve' : 'data-testid-end-path']: walk.pending ? '1' : 'end-path-btn',
      'data-unsent-count': String(walk.bubbles.filter((b) => isJudged(b) && !b.sent).length),
      ...(wrong && !none ? { disabled: true, title: '틀림 말풍선이 있어 통과로 끝낼 수 없어요' } : {}),
      onClick: () => openUnsentApproveConfirm(),
    }),
    btn(fail ? 'fail' : '', '실패로 종료', { 'data-testid-end-fail': fail ? 'default' : '1', onClick: () => openFailPanel() }),
    btn('', '버리기', {
      [walk.pending ? 'data-testid-timeline-discard' : 'data-testid-reset-path']: walk.pending ? '1' : 'reset-path-btn',
      onClick: () => discardPath(),
    }),
  ];
}

// 늘 한 줄을 차지한다 — 말풍선을 달 때 화면이 아래로 밀리지 않게.
function renderEndNote() {
  const { bubbles } = currentWalk();
  const n = bubbles.filter(isJudged).length;
  const wrong = wrongCount(bubbles);
  return h('div', { class: 'end-note' + (n ? ' on' : ''), 'data-testid-end-note': String(n) }, wrong
    ? '틀림 말풍선이 ' + wrong + '개 있어 통과로 끝낼 수 없어요. [실패로 종료]를 누르거나 틀림 말풍선을 삭제하세요.'
    : n
    ? '말풍선이 ' + n + '개 달려 있어 기본값이 "실패로 종료"예요. 실패 경로는 정답지에 넣지 않아요.'
    : '틀린 곳이 있으면 Shift + 클릭으로 짚은 뒤 "실패로 종료"를 눌러요.');
}

// 경로 하나가 끝나면 다음 경로의 말풍선 번호가 1 부터 다시 시작한다 — 보냄 기록도 비운다 (R077).
function resetSendState() {
  Object.assign(state, { sentBubbleIds: new Set(), ackBubbleIds: new Set(), sendState: 'idle', sendSentAt: null, sendSentCount: 0, sendError: null });
  if (state._ackPollTimer) { clearInterval(state._ackPollTimer); state._ackPollTimer = null; }
}

// ─────────────────── 실패로 종료 팝업 ───────────────────
function openFailPanel() {
  flushDrafts();
  const walk = currentWalk();
  if (walk.steps.length === 0) return;
  state.failPanel = { showAuto: false, submitting: false, error: null, proposal: walk.bubbles.some((b) => kindOf(b) === 'change') };
  render();
}
function closeFailPanel() {
  if (state.failPanel?.submitting) return;
  state.failPanel = null;
  render();
}

const nowValueOf = (b) => b.now ?? (b.targets ?? []).map((t) => t.value ?? t.text).filter(Boolean).join(' / ') ?? '';

// 자동 확인 — 짝이 맞아 기계가 일치라고 본 값만.
function matchedValues(walk) {
  return judgeWalk({ steps: walk.steps, values: walk.evidence.values ?? {}, alerts: walk.evidence.alerts ?? {}, spec: state.expectedCandidates })
    .auto.filter((a) => !a.eye).map(({ label, text, from, to }) => ({ label, text, from, to }));
}
const stepRange = (a) => '단계 ' + a.from + (a.to !== a.from ? '~' + a.to + ' 동일' : '');

// 사진 + 짚은 자리 테두리. rect 는 화면 픽셀이라 찍을 때의 화면 크기(view)로 나눈다.
function renderShot(shotUrl, target, label) {
  if (!shotUrl) return h('div', { class: 'fp-noshot' }, '사진 없음');
  const { rect, view } = target ?? {};
  const pct = (v, of) => (100 * v / of).toFixed(2) + '%';
  return h('button', {
    class: 'fp-shot', 'aria-label': label + ' 사진 크게 보기',
    onClick: () => { state.zoom = { url: shotUrl, type: 'image/webp', name: label }; render(); },
  }, [
    h('img', { src: shotUrl, alt: '' }),
    rect && view ? h('span', { class: 'fp-rect', style: { left: pct(rect.x, view.w), top: pct(rect.y, view.h), width: pct(rect.w, view.w), height: pct(rect.h, view.h) } }) : null,
  ]);
}

// 말풍선 한 장 — 실패 팝업과 경로 목록 다시 보기가 같이 쓴다.
function renderBubbleCase(b, shotUrl) {
  const kind = kindOf(b);
  const title = [b.step ? '단계 ' + b.step : null, b.where || whereOf(b.targets)].filter(Boolean).join(' · ');
  return h('div', { class: 'fp-card ' + kind, 'data-testid-fp-card': String(b.id) }, [
    h('div', { class: 'fp-card-head' }, title + (kind === 'wrong' ? '' : ' · ' + BUBBLE_KINDS[kind])),
    h('div', { class: 'fp-card-body' }, [
      h('div', { class: 'fp-photo' }, [h('div', { class: 'fp-cap' }, '그 순간 화면'), renderShot(shotUrl, (b.targets ?? [])[0], title)]),
      h('div', { class: 'fp-values' }, [
        h('div', { 'data-testid-fp-now': '1' }, [h('b', {}, '지금 값'), ' · ' + (nowValueOf(b) || '—')]),
        kind === 'tool' ? null : h('div', { 'data-testid-fp-expected': b.expected ? 'given' : 'ask' }, [h('b', { class: 'fp-want' }, '나와야 하는 값'), ' · ' + (b.expected || ASK_LATER)]),
        b.text ? h('div', { class: 'fp-text' }, '"' + b.text + '"') : null,
        renderAttachments(b.attachments),
      ]),
    ]),
  ]);
}

function shotUrlOf(b, walk) {
  const app = (b.targets ?? [])[0]?.app;
  return state.bubbleShots?.[b.id]?.url ?? walk.evidence.shots?.[b.step + ':' + app] ?? null;
}

function renderFailPanel() {
  const panel = state.failPanel;
  if (!panel) return null;
  const walk = currentWalk();
  const judged = walk.bubbles.filter(isJudged);
  const wrong = judged.filter((b) => kindOf(b) === 'wrong').length;
  const matched = matchedValues(walk);
  const radio = (proposal, label) => h('label', { class: 'fp-radio' }, [
    h('input', { type: 'radio', name: 'fp-send', 'data-testid-fp-send': proposal ? 'proposal' : 'issue', ...(panel.proposal === proposal ? { checked: 'checked' } : {}), onChange: () => { panel.proposal = proposal; } }),
    label,
  ]);
  return h('div', { class: 'ap-backdrop', 'data-testid-fail-panel': '1', onClick: (e) => { if (e.target === e.currentTarget) closeFailPanel(); } },
    h('div', { class: 'ap-modal fp-modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': '실패 케이스로 저장' }, [
      h('div', { class: 'fp-head' }, [
        h('div', { class: 'fp-title' }, '실패 케이스로 저장'),
        wrong ? h('span', { class: 'fp-badge' }, '틀림 ' + wrong) : null,
        judged.length > wrong ? h('span', { class: 'fp-badge change' }, '바꿀 곳 ' + (judged.length - wrong)) : null,
      ]),
      h('div', { class: 'fp-body' }, [
        h('div', { class: 'fp-sub' }, '이 경로는 정답지에 넣지 않아요. 걸은 순서와 입력값은 그대로 저장되고, 고친 뒤 기계가 같은 경로를 다시 걸어서 아래 정답과 비교해요.'),
        judged.length === 0 ? h('div', { class: 'fp-empty', 'data-testid-fp-empty': '1' }, '무엇이 틀렸는지 짚은 말풍선이 없어요. 취소한 뒤 화면에서 틀린 곳을 Shift + 클릭해 말풍선을 달아 주세요.') : null,
        ...judged.map((b) => renderBubbleCase(b, shotUrlOf(b, walk))),
        h('div', { class: 'fp-auto' }, [
          h('b', { class: 'fp-want' }, matched.length ? '자동 확인 ' + matched.length + '건 일치' : '자동으로 확인한 값 없음'),
          matched.length ? h('span', { class: 'fp-auto-sum' }, matched[0].label + ' ' + matched[0].text + ' · ' + stepRange(matched[0])) : null,
          matched.length ? h('button', { class: 'fp-more', 'data-testid-fp-auto': String(matched.length), 'aria-expanded': String(panel.showAuto), onClick: () => { panel.showAuto = !panel.showAuto; render(); } }, panel.showAuto ? '접기' : '펼치기') : null,
        ]),
        panel.showAuto ? h('div', { class: 'ap-auto-list' }, matched.map((a) => h('div', {}, a.label + ' ' + a.text + ' · ' + stepRange(a) + ' ✓'))) : null,
        h('div', { class: 'bp-label' }, '보낼 때'),
        radio(false, '이슈만 보내기 — 원인을 찾아 고치고, 전후 화면으로 답해요'),
        radio(true, '화면 제안도 받기 — 눌러볼 수 있는 시안이 제안 1, 2로 와요'),
        h('div', { class: 'fp-sub' }, '종류가 "값·동작이 틀림"이면 이슈만, "화면을 바꾸고 싶음"이면 제안 받기가 미리 골라져 있어요.'),
      ]),
      panel.error ? h('div', { class: 'ap-toast', role: 'alert', 'data-testid-fp-error': '1' }, panel.error) : null,
      h('div', { class: 'fp-foot' }, [
        h('button', { class: 'end-btn', 'data-testid-fp-cancel': '1', disabled: panel.submitting, onClick: closeFailPanel }, '취소'),
        h('button', { class: 'end-btn fail', 'data-testid-fp-save': '1', disabled: panel.submitting || judged.length === 0, onClick: saveFailure }, panel.submitting ? '저장하는 중…' : '실패로 저장하고 보내기'),
      ]),
    ]));
}

async function saveFailure() {
  const panel = state.failPanel;
  if (!panel || panel.submitting) return;
  const walk = currentWalk();
  if (state.sendState === 'sending') { panel.error = STILL_SENDING; render(); return; }
  const anyChange = walk.bubbles.some((b) => kindOf(b) === 'change');
  panel.submitting = true;
  panel.error = null;
  render();
  const r = await postJson('/sim/failures', {
    at: new Date().toISOString(), pathId: state.pathId, trace: walk.steps, want_proposal: panel.proposal,
    flow: flowText(walk.steps, mapScreens(), walk.evidence, walk.bubbles), auto: matchedValues(walk),
    bubbles: walk.bubbles.filter((b) => isJudged(b) || !b.sent).map((b) => ({
      ...bubblePayload(b), where: b.where || whereOf(b.targets), screen_id: b.screen_id ?? null, now: nowValueOf(b), shot: state.bubbleShots?.[b.id]?.url ?? null,
      // 제안은 바꾸고 싶다고 한 말풍선에. 하나도 없는데 제안을 골랐으면 전부에.
      want_proposal: isJudged(b) && panel.proposal && (kindOf(b) === 'change' || !anyChange),
    })),
  });
  panel.submitting = false;
  if (!r?.ok) {
    panel.error = '저장 실패 — ' + (r?.error ?? '서버 응답 없음') + '. 경로는 그대로 남아 있어요.';
    render();
    return;
  }
  state.failPanel = null;
  dropWalk();
  _showPathToast('오답지에 저장했어 · ' + (r.pushed === false ? '올리기 대기 중' : '오케에게 보냄 ✓'));
}

// 보내는 중인 말풍선을 또 보내면 저장소에 두 장이 된다.
const STILL_SENDING = '말풍선을 보내는 중이에요. 잠시 뒤 다시 눌러 주세요';

// 경로의 처리가 끝났다 (승인·실패 저장·버리기) — 기록에서 빼고, 화면을 처음으로 돌려 새로 걸을 준비.
// 이 경로에 딸린 것(말풍선·쓰던 글·되돌리기)은 다음 경로로 넘어가지 않는다.
function dropWalk() {
  if (!pendingRecord()) endPath();
  popRecord();
  state.bubbles = [];
  state.sel = [];
  state.approved = false;
  state.pathEnded = false;
  state.undoBubble = null;
  state.editingBubbleId = null;
  state.editDraft = '';
  state.bubbleShots = {};
  state._pendingSelShot = null;
  resetDraft();
  resetSendState();
  remountFrames();
}

// 한 번이라도 저장소에 올라간 말풍선 — 화면에서 지워도 오케에게는 남는다.
const onChannel = (b) => !!(b.sent || b.channel_id);

// 버리기 — 말풍선이 있으면 몇 개가 같이 사라지는지 먼저 묻는다.
function discardPath() {
  flushDrafts(); // 쓰던 말풍선도 세어서 묻는다
  const walk = currentWalk();
  if (walk.steps.length === 0) return;
  const n = walk.bubbles.length;
  const sent = walk.bubbles.filter(onChannel).length;
  const lines = [
    walk.pending ? '이 경로를 버릴까?' : '이번 기록을 지우고 처음부터 다시 할까?',
    n ? '말풍선 ' + n + '개도 함께 버려요.' + (sent ? ' (오케에게 보낸 ' + sent + '개는 오케에게 남아요)' : '') + ' 남기려면 [취소]를 누르고 [실패로 종료]를 눌러 주세요.' : null,
  ].filter(Boolean);
  if ((n || !walk.pending) && !window.confirm(lines.join('\n'))) return;
  dropWalk();
  _showPathToast('버림');
}

// ─────────────────── 경로 목록 (정답지 / 오답지) ───────────────────
const FAIL_STATES = { sent: '보냄', fixing: '고치는 중', check: '확인해줘', solved: '해결됨' };

async function openPathList() {
  state.pathList = { tab: state.pathList?.tab ?? 'approved', loading: true, approved: [], failed: [], detail: null };
  render();
  const r = await getJson('/sim/paths');
  if (!state.pathList) return;
  Object.assign(state.pathList, { loading: false, broken: !r?.ok, approved: r?.approved ?? [], failed: r?.failed ?? [] });
  render();
}
async function openPathDetail(row) {
  const list = state.pathList;
  list.detail = { row, loading: true };
  render();
  const r = await getJson('/sim/paths/' + row.kind + '/' + encodeURIComponent(row.id));
  if (state.pathList !== list || list.detail?.row !== row) return;
  list.detail = { row, loading: false, rec: r?.ok ? r : null };
  render();
}

const whenWib = (at) => (at ? new Date(at).toLocaleString('ko-KR', { timeZone: 'Asia/Jakarta', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }) : '—');
// 흐름 요약이 없는 옛 기록은 화면 id 를 이름으로 바꿔 보여 준다.
const rowFlow = (row) => row.flow || String(row.name ?? row.id).split(' → ').map((id) => mapScreens().find((s) => s.id === id)?.name ?? id).join(' → ');

// 저장소 말풍선(옛 모양 포함)을 화면용으로.
const fromChannel = (b) => ({
  ...b, step: Number(b.step ?? b.step_id) || null, targets: b.targets ?? b.testid ?? [],
  attachments: (b.attachments ?? []).map((a) => (a.url ? a : { id: b.id + '/' + a.file, name: a.name, type: a.type, url: '/sim/bubble-files/' + b.id + '/' + encodeURIComponent(a.file) })),
});

function renderPathDetail({ row, loading, rec }) {
  if (loading) return h('div', { class: 'ap-loading' }, '불러오는 중…');
  if (!rec) return h('div', { class: 'ap-loading' }, '이 기록을 못 읽었어요');
  const bubbles = rec.bubbles.map(fromChannel).map((b) => ({ ...b, screen_id: b.screen_id ?? targetScreenId(b.targets[0], false) }));
  const lanes = selectedApps();
  return h('div', { class: 'pl-detail', 'data-testid-path-detail': row.id }, [
    h('div', { class: 'fp-sub' }, whenWib(row.at) + ' · 단계 ' + rec.trace.length + '개 · 읽기 전용'),
    rec.meta.void_note ? h('div', { class: 'fp-empty' }, rec.meta.void_note) : null,
    h('div', { class: 'timeline-rows' }, lanes.map((app) => renderTimelineBoxLane(app, lanes, rec.trace, mapScreens(), bubbles, false, {}))),
    h('div', { class: 'bp-label' }, '말풍선 ' + bubbles.length),
    ...bubbles.map((b) => renderBubbleCase(b, b.shot)),
  ]);
}

function renderPathList() {
  const list = state.pathList;
  if (!list) return null;
  const close = () => { state.pathList = null; render(); };
  const rows = list[list.tab];
  const tab = (id, label) => h('button', {
    class: 'pl-tab ' + id + (list.tab === id ? ' on' : ''), role: 'tab', 'aria-selected': String(list.tab === id), 'data-testid-path-tab': id,
    onClick: () => { list.tab = id; list.detail = null; render(); },
  }, label + (list.loading ? '' : ' ' + list[id].length));
  return h('div', { class: 'ap-backdrop', 'data-testid-path-list': '1', onClick: (e) => { if (e.target === e.currentTarget) close(); } },
    h('div', { class: 'ap-modal pl-modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': '경로 목록' }, [
      h('div', { class: 'fp-head' }, [
        list.detail ? h('button', { class: 'end-btn', 'data-testid-path-back': '1', onClick: () => { list.detail = null; render(); } }, '← 목록') : null,
        h('div', { class: 'fp-title' }, list.detail ? rowFlow(list.detail.row) : '경로 목록'),
        h('button', { class: 'ap-close', 'aria-label': '닫기', 'data-testid-path-list-close': '1', onClick: close }, '✕'),
      ]),
      list.detail ? null : h('div', { class: 'pl-tabs', role: 'tablist' }, [tab('approved', '정답지(통과 확정)'), tab('failed', '오답지(실패 케이스)')]),
      h('div', { class: 'fp-body' }, list.detail ? renderPathDetail(list.detail)
        : list.loading ? '불러오는 중…'
        : list.broken ? '저장소를 못 읽었어요 — 잠시 뒤 다시 열어 주세요'
        : rows.length === 0 ? (list.tab === 'approved' ? '아직 통과로 확정한 경로가 없어요' : '아직 실패로 저장한 경로가 없어요')
        : rows.map((row) => h('button', { class: 'pl-row', 'data-testid-path-row': row.id, onClick: () => openPathDetail(row) }, [
            h('span', { class: 'pl-flow' }, rowFlow(row)),
            h('span', { class: 'pl-meta' }, whenWib(row.at) + ' · 말풍선 ' + row.bubbles),
            h('span', { class: 'pl-state ' + (list.tab === 'failed' ? 'fail' : 'pass') }, list.tab === 'failed' ? FAIL_STATES[row.state] ?? row.state : '통과 확정'),
            row.replay_gaps?.length ? h('span', { class: 'pl-meta', 'data-testid-path-no-replay': row.id, title: row.replay_gaps.join(' · ') }, '재생 불가 · 다시 승인 필요') : null,
          ]))),
    ]));
}

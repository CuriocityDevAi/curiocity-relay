// sim/core/shell/fail-direct.js — M3-1217-MA: 설계심 2단계 일감 D (계획서 docs/plans/sim-stage2-plan-20261217.md 4(a)-라).
// 실패 저장 창에서 말풍선을 바로 쓴다 — [+ 여기서 바로 쓰기] → 걸은 단계 고르기 → 그 단계의 tl-action 대상으로
// 일감 B 의 떠 있는 팝업(flow.js renderBubblePopover)을 실패 창 위에서 연다. 팝업 · 저장(saveBubble)은 부르기만 한다.
// 실패 창(renderFailPanel)이 그릴 때마다 renderFailDirect(panel, walk, hasBubbles) 를 부른다.

// 단계 하나 → 말풍선 대상. 모양은 계획서 4(a) 그대로 (일감 C 와 같은 모양).
function failDirectTarget(step, screens) {
  const hit = typeof findActionForStep === 'function' ? findActionForStep(screens ?? [], step) : null;
  return {
    kind: 'tl-action', app: step.app, screen_id: step.screen ?? null, step: step.n,
    action_id: hit?.action?.id ?? null, testid: step.mapTestid || step.testid || null,
  };
}

// 드롭다운 한 줄 이름 — "단계 3 · 결제화면 · 카드 결제"
function failDirectStepLabel(step, screens) {
  const list = screens ?? [];
  const screen = list.find((s) => s.app === step.app && s.id === step.screen) ?? list.find((s) => s.id === step.screen);
  const action = (typeof timelineActionLabel === 'function' ? timelineActionLabel(list, step) : null) || step.label || step.name || step.testid || '이름 없는 조작';
  return ['단계 ' + step.n, screen?.name, action].filter(Boolean).join(' · ');
}

// 걸은 단계 목록 — 드롭다운 기본은 마지막 단계.
function failDirectChoices(steps, screens) {
  return (steps ?? []).filter((s) => s && s.app && Number.isFinite(s.n)).map((s) => ({ n: s.n, label: failDirectStepLabel(s, screens), target: failDirectTarget(s, screens) }));
}

const _fdScreens = () => (Array.isArray(state.actionMap?.screens) ? state.actionMap.screens : []);

// 단계 n 을 대상으로 팝업을 연다. 그 단계 사진(__step__)이 있으면 그걸 붙이고, 없으면 사진 없이.
function failDirectPick(panel, walk, n) {
  const choice = failDirectChoices(walk.steps, _fdScreens()).find((c) => c.n === n);
  if (!choice) return;
  const t = choice.target;
  const shot = (walk.evidence?.shots ?? state.stepShots ?? {})[t.step + ':' + t.app] ?? null;
  panel.direct = { n, shot: !!shot, after: Math.max(0, ...walk.bubbles.map((b) => b.id)) };
  state._pendingSelShot = shot ? { appId: t.app, dataUrl: shot, w: null, h: null } : null;
  state.sel = [t];
  render();
}

// 바로 쓴 말풍선을 고른 단계에 맞춘다 — saveBubble 은 지금 단계 · 지금 화면으로 적는다.
// 단계 사진이 없으면 저장 순간 찍힌 지금 화면 사진은 받지 않는다 (지금 화면은 고른 단계의 화면이 아니다).
function failDirectSync(panel, walk) {
  const d = panel?.direct;
  if (!d) return;
  for (const b of walk.bubbles) {
    const t = (b.targets ?? [])[0];
    if (b.id <= d.after || b._failDirect || t?.kind !== 'tl-action') continue;
    b._failDirect = true;
    b.step = t.step;
    b.screen_id = t.screen_id;
    const step = walk.steps.find((s) => s.n === t.step);
    if (step) b.where = [laneLabel(t.app), failDirectStepLabel(step, _fdScreens()).replace(/^단계 \d+ · /, '')].filter(Boolean).join(' · ');
    if (!d.shot && state.bubbleShots) {
      delete state.bubbleShots[b.id];
      Object.defineProperty(state.bubbleShots, b.id, { configurable: true, enumerable: false, get: () => undefined, set: () => {} });
    }
  }
  if (state.sel.length === 0) panel.direct = null; // 저장했거나 닫았다 — 단계 고르기 칸을 접는다
}

// [+ 여기서 바로 쓰기] · 단계 드롭다운. hasBubbles = 이미 판정 말풍선이 있음(목록 아래 작은 단추).
function renderFailDirect(panel, walk, hasBubbles) {
  failDirectSync(panel, walk);
  const choices = failDirectChoices(walk.steps, _fdScreens());
  if (choices.length === 0) return null;
  const last = choices[choices.length - 1].n;
  const open = () => failDirectPick(panel, walk, last);
  const btn = h('button', {
    class: 'fd-write' + (hasBubbles ? ' small' : ''), 'data-testid-fp-write': hasBubbles ? 'more' : 'first',
    disabled: panel.submitting, onClick: open,
  }, hasBubbles ? '+ 말풍선 더 달기' : '+ 여기서 바로 쓰기');
  const picker = panel.direct ? h('label', { class: 'fd-pick' }, [
    h('span', { class: 'bp-label' }, '어느 단계에 달까?'),
    h('select', {
      'data-testid-fp-step': '1', onChange: (e) => failDirectPick(panel, walk, Number(e.target.value)),
    }, choices.map((c) => h('option', { value: String(c.n), ...(c.n === panel.direct.n ? { selected: 'selected' } : {}) }, c.label))),
  ]) : null;
  // 말풍선 0개 칸은 예전 빈 문구 자리 그대로 data-testid-fp-empty 를 단다 (기존 시험 · 사람이 찾던 자리)
  return h('div', { class: 'fd-box' + (hasBubbles ? ' more' : ''), 'data-testid-fp-direct': '1', ...(hasBubbles ? {} : { 'data-testid-fp-empty': '1' }) }, [
    hasBubbles ? null : h('div', { class: 'fp-sub' }, '아직 무엇이 틀렸는지 짚은 말풍선이 없어요. 걸은 단계를 골라 여기서 바로 써요.'),
    picker ?? btn,
  ]);
}

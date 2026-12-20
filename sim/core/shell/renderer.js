// sim/core/shell/renderer.js
// 설계심 셸 — 맵 · 박스 · 액션 줄 그리기.

// M0-1207-R: 미보냄 말풍선 확인창.
//   "오케에게 보낼 코멘트 N개가 있어. 지금 보낼까?"
//   [보내고 계속] [안 보내고 계속] [취소]
function renderUnsentConfirmModal() {
  const cfg = state.unsentApproveConfirm;
  if (!cfg) return null;
  return h('div', {
    class: 'unsent-confirm-backdrop',
    'data-testid-unsent-confirm': '1',
    onClick: (e) => { if (e.target === e.currentTarget && typeof cancelUnsentApprove === 'function') cancelUnsentApprove(); },
  }, [
    h('div', { class: 'unsent-confirm-modal' }, [
      h('div', { class: 'unsent-confirm-head' }, '오케에게 보낼 코멘트 ' + cfg.count + '개가 있어. 지금 보낼까?'),
      cfg.error ? h('div', { class: 'unsent-confirm-error', 'data-testid-unsent-confirm-error': '1' }, cfg.error) : null,
      h('div', { class: 'unsent-confirm-actions' }, [
        h('button', {
          class: 'unsent-confirm-cancel',
          'data-testid-unsent-confirm-cancel': '1',
          disabled: cfg.sending,
          onClick: () => { if (typeof cancelUnsentApprove === 'function') cancelUnsentApprove(); },
        }, '취소'),
        h('button', {
          class: 'unsent-confirm-skip',
          'data-testid-unsent-confirm-skip': '1',
          disabled: cfg.sending,
          onClick: () => { if (typeof confirmSkipAndApprove === 'function') confirmSkipAndApprove(); },
        }, '안 보내고 계속'),
        h('button', {
          class: 'unsent-confirm-send' + (cfg.sending ? ' sending' : ''),
          'data-testid-unsent-confirm-send': '1',
          disabled: cfg.sending,
          onClick: () => { if (typeof confirmSendAndApprove === 'function') confirmSendAndApprove(); },
        }, cfg.sending ? '보내는 중…' : '보내고 계속'),
      ]),
    ].filter(Boolean)),
  ]);
}

// 승인 패널 (M0-1207-P §B → M3-1212-C).
//   기계가 통과시킨 값은 접힌 한 줄, 사람에게는 예외만 사진과 함께 묻는다. 예외가 없으면 [전체 승인] 한 번.
function renderException(ex, panel) {
  const mark = panel.rowChecks[ex.id] ?? null;
  const steps = '단계 ' + ex.stepN + (ex.to !== ex.stepN ? '~' + ex.to : '');
  const photos = exceptionPhotos(ex);
  const answer = (value, label, cls) => h('button', {
    class: cls + (mark === value ? ' on' : ''),
    ['data-testid-ap-ex-' + (value === '✓' ? 'ok' : 'ng')]: ex.id,
    'aria-pressed': String(mark === value),
    onClick: () => toggleApprovalRow(ex.id, value),
  }, value + ' ' + label);
  return h('div', {
    class: 'ap-ex' + (mark === '✓' ? ' ok' : mark === '✕' ? ' ng' : ''),
    'data-testid-ap-ex': ex.kind,
  }, [
    h('div', { class: 'ap-ex-photos' }, photos.length === 0
      ? h('div', { class: 'ap-ex-nophoto' }, '사진 없음')
      : photos.map((p) => h('button', {
          class: 'ap-ex-photo', 'data-testid-ap-ex-photo': p.app, 'aria-label': laneLabel(p.app) + ' 사진 크게 보기',
          onClick: () => { state.zoom = { url: p.url, type: 'image/jpeg', name: laneLabel(p.app) + ' · 단계 ' + p.stepN }; render(); },
        }, [h('img', { src: p.url, alt: '' }), h('span', {}, laneLabel(p.app))]))),
    h('div', { class: 'ap-ex-body' }, [
      h('div', { class: 'ap-ex-title' }, ex.title),
      h('div', { class: 'ap-ex-detail', 'data-testid-ap-ex-detail': '1' }, ex.detail),
      h('div', { class: 'ap-ex-step' }, steps + ' · ' + ex.apps.map(laneLabel).join(' ↔ ')),
      h('div', { class: 'ap-ex-actions' }, [
        answer('✓', '이게 맞아요', 'ap-row-ok'),
        answer('✕', '틀렸어요', 'ap-row-ng'),
        mark === '✕' ? h('button', {
          class: 'ap-row-bubble-btn', 'data-testid-ap-ex-bubble': ex.id, onClick: () => bubbleFromException(ex),
        }, '말풍선으로 알리기') : null,
      ]),
    ]),
  ]);
}

// [그래도 정답지에 넣기] — 화면 순서만 보는 길. 까닭 한 줄을 적어야 눌린다.
//   치는 동안 render() 를 부르면 한글 조합이 끊긴다 — 단추만 켜고 끈다.
function renderForceApprove(panel, ready) {
  const save = h('button', {
    class: 'ap-cancel', 'data-testid-ap-force-save': '1', disabled: !ready || !panel.forceReason.trim(), onClick: () => confirmApproval(),
  }, panel.submitting ? '저장하는 중…' : '까닭을 적고 넣기');
  return h('div', { class: 'ap-force' }, [
    h('label', { for: 'ap-force-reason' }, '확인할 값이 없는데도 넣는 까닭 (화면 순서만 볼 때)'),
    h('input', {
      id: 'ap-force-reason', type: 'text', maxlength: '200', autocomplete: 'off', value: panel.forceReason, disabled: panel.submitting, 'data-testid-ap-force-reason': '1',
      onInput: (e) => { panel.forceReason = e.target.value; save.disabled = !ready || !panel.forceReason.trim(); },
    }),
    save,
  ]);
}

function renderApprovalPanel() {
  const panel = state.approvalPanel;
  if (!panel || !panel.open) return null;
  const verdict = approvalVerdict();
  const { auto, exceptions, notes, priorComparable } = verdict;
  const empty = nothingToCheck(verdict); // 자동 시험이 견줄 값이 없는 길 (M2-1219-A)
  const short = empty ? null : unreachedEnd();
  const eye = auto.filter((a) => a.eye); // 비교할 기준이 없어 사람이 한 번 봐야 하는 값
  const matched = auto.filter((a) => !a.eye);
  const left = exceptions.filter((ex) => !panel.rowChecks[ex.id]).length;
  const wrong = exceptions.filter((ex) => panel.rowChecks[ex.id] === '✕').length;
  const ready = !panel.loading && left === 0 && !panel.submitting;
  const range = (a) => '단계 ' + a.from + (a.to !== a.from ? '~' + a.to + (a.count ? ' 동일' : '') : '');
  const judged = judgedCountText(currentWalk().bubbles); // 틀린 곳을 짚은 경로 — 정답지로 새지 않게 경고하고 실패를 기본으로
  return h('div', {
    class: 'ap-backdrop',
    'data-testid-ap-backdrop': '1',
    onClick: (e) => { if (e.target === e.currentTarget) closeApprovalPanel(); },
  }, [
    h('div', { class: 'ap-modal', role: 'dialog', 'aria-label': '경로 승인' }, [
      h('div', { class: 'ap-head' }, [
        h('div', { class: 'ap-title' }, '경로 승인'),
        h('div', { class: 'ap-progress', 'data-testid-ap-progress': '1' },
          exceptions.length === 0 ? (empty ? '확인할 값 없음' : eye.length && !panel.loading ? '눈으로 볼 값 ' + eye.length + '건' : judged ? '자동 확인은 이상 없음' : '이상 없음') : '확인할 것 ' + exceptions.length + '건 · 남은 것 ' + left + '건'),
        h('button', { class: 'ap-close', 'data-testid-ap-close': '1', 'aria-label': '닫기', onClick: () => closeApprovalPanel() }, '✕'),
      ]),
      judged ? h('div', { class: 'ap-judged', role: 'alert', 'data-testid-ap-judged': '1' }, judged + '가 달린 경로예요. 통과로 저장하면 정답지가 됩니다') : null,
      empty ? h('div', { class: 'ap-first', role: 'alert', 'data-testid-ap-empty': '1' }, '확인할 값이 없어 정답지로 쓸 수 없어요. ' + (wrong || judged ? '틀린 곳은 말풍선으로 남겨 주세요.' : '보통은 [버리기]예요.')) : null,
      short ? h('div', { class: 'ap-short', 'data-testid-ap-short': '1' }, '이 길은 ' + short + '까지 가지 않았어요') : null,
      panel.loading ? h('div', { class: 'ap-loading' }, '저번 승인과 비교하는 중…') : null,
      panel.toast ? h('div', { class: 'ap-toast', 'data-testid-ap-toast': '1' }, panel.toast) : null,
      panel.askCustomer ? h('div', { class: 'ap-ex-actions', role: 'group', 'aria-label': '번호를 넣은 손님', 'data-testid-ap-customer': '1' }, [
        h('span', {}, '번호를 넣은 손님은?'),
        ...[['first_visit', '처음 온 손님'], ['returning', '전에 온 손님']].map(([id, label]) => h('button', {
          class: 'ap-row-ok' + (panel.customer === id ? ' on' : ''), 'aria-pressed': String(panel.customer === id), 'data-testid-ap-customer-pick': id,
          onClick: () => { panel.customer = id; panel.toast = null; render(); },
        }, label)),
      ]) : null,
      !panel.loading && eye.length ? h('div', { class: 'ap-first', 'data-testid-ap-first': '1' },
        (panel.expectedPrior ? '경로가 바뀐 승인' : '첫 승인') + ' — 비교할 기준이 없어요. 아래 값을 한 번 눈으로 확인해 주세요') : null,
      h('div', { class: 'ap-groups' }, [
        ...exceptions.map((ex) => renderException(ex, panel)),
        h('button', {
          class: 'ap-auto', 'data-testid-ap-auto': String(auto.length), 'aria-expanded': String(panel.showAuto),
          disabled: auto.length === 0,
          onClick: () => { panel.showAuto = !panel.showAuto; render(); },
        }, (auto.length === 0 ? '이 경로에는 자동으로 확인할 값이 없었어요' : [matched.length ? '자동 확인 ' + matched.length + '건 일치 ✓' : '', eye.length ? '눈으로 볼 값 ' + eye.length + '건' : ''].filter(Boolean).join(' · '))
          + (priorComparable ? ' · 저번 승인과도 비교함' : '') + (auto.length ? (panel.showAuto ? '  접기' : '  펼치기') : '')),
        panel.showAuto ? h('div', { class: 'ap-auto-list', 'data-testid-ap-auto-list': '1' }, [...eye, ...matched].map((a) =>
          h('div', a.eye ? { class: 'ap-eye', 'data-testid-ap-eye': a.label } : {}, a.label + ' ' + a.text + ' · ' + range(a) + (a.eye ? ' · 확인해 주세요' : ' ✓')))) : null,
        notes.length ? h('button', {
          class: 'ap-auto ap-notes', 'data-testid-ap-notes': String(notes.length), 'aria-expanded': String(panel.showNotes),
          onClick: () => { panel.showNotes = !panel.showNotes; render(); },
        }, '참고 ' + notes.length + '건 · 잠깐 달랐다가 맞았어요' + (panel.showNotes ? '  접기' : '  펼치기')) : null,
        notes.length && panel.showNotes ? h('div', { class: 'ap-auto-list', 'data-testid-ap-notes-list': '1' }, notes.map((x) =>
          h('div', {}, x.label + ' · ' + x.text + ' · ' + range(x)))) : null,
      ]),
      empty && panel.forceOpen ? renderForceApprove(panel, ready) : null,
      h('div', { class: 'ap-foot' }, [
        empty && !panel.forceOpen ? h('button', { class: 'ap-force-link', 'data-testid-ap-force': '1', disabled: panel.submitting, onClick: () => { panel.forceOpen = true; render(); setTimeout(() => document.getElementById('ap-force-reason')?.focus(), 0); } }, '그래도 정답지에 넣기') : null,
        h('button', { class: 'ap-cancel', 'data-testid-ap-cancel': '1', onClick: () => closeApprovalPanel() }, '취소'),
        empty ? h('button', { class: wrong || judged ? 'ap-cancel' : 'ap-approve', 'data-testid-ap-discard': '1', disabled: panel.submitting, onClick: discardFromApproval }, '버리기') : h('button', {
          class: (judged ? 'ap-cancel' : 'ap-approve') + (ready ? '' : ' disabled'),
          'data-testid-ap-approve': '1',
          disabled: !ready,
          title: wrong ? '틀렸다고 한 값은 정답지에 넣지 않아요' : '',
          onClick: () => confirmApproval(),
        }, panel.submitting ? '저장하는 중…' : wrong ? '틀린 ' + wrong + '건 빼고 승인' : eye.length && !panel.loading ? '확인하고 전체 승인' : exceptions.length ? '승인' : '전체 승인'),
        judged ? h('button', { class: 'ap-approve fail', 'data-testid-ap-to-fail': '1', disabled: panel.submitting, onClick: switchToFail }, '실패로 종료로 바꾸기') : null,
      ]),
    ]),
  ]);
}

// M0-1207-A: 경로 승인·버리기 완료 토스트.
function renderPathToast() {
  if (!state.pathToast) return null;
  return h('div', {
    class: 'change-toast path-toast',
    'data-testid-path-toast': '1',
    role: 'status',
  }, state.pathToast);
}

// R-β1 · M1-1203-R: 액션 지도 — 화면 박스 + 액션 줄.
//   데이터는 build/action-map.json (서버가 /sim-config.json 응답에 action_map 으로 실어 줌).
//   screens: [{id, number, name, app, actions:[{number,label,label_actual?,kind,goes_to?,goes_to_any?,children?}]}]
//
//   레이아웃: 레인별 세로 열. screen.app 값 = 레인 ID.
//   박스 머리 = "<번호> <화면 이름>" (예: "3 CART").
//   액션 줄  = "<번호> <명세 이름>" (+ "(label_actual)" 보조 표기 · + " → <target>" 다음 화면).
//   들여쓰기 3단: 박스(0) · 액션(16px) · 자식 액션(32px).
//   자식 화면(번호가 "3A" 등 같은 자리수+알파벳): 부모 박스 바로 뒤에 배치 + "↩ <부모>" 되돌림 표시.
//
//   현 라운드 밖(다음 라운드): 걸음(walked) 하이라이트 · 말풍선 · ＋ EVENT 는 지도와 분리.
//   (상태 머신 step ↔ action 매핑이 아직 없음 — `label_actual` 보조 필드도 생성기 다음 판에서 채움.)

// 화면 번호에서 부모 번호 추출. "3A" → "3", "3A2" → "3A". 알파벳으로 끝나면 자식.
function parentScreenNumber(num) {
  if (typeof num !== 'string') return null;
  const m = num.match(/^(.*?)([A-Za-z]+)$/);
  if (!m) return null;
  return m[1] || null;
}

// goes_to id → 해당 screen 의 number. 없으면 null.
function targetNumberFor(screenById, targetId) {
  if (!targetId) return null;
  const s = screenById.get(targetId);
  return s ? s.number : null;
}

// R-β2 · M1-1203-T: step.testid 가 어느 액션에 꽂혔는지 색인.
//   반환: { byActionId: Map<actionId, number[]>, matched: Set<step.n>, nonActionTestids: Map<app, Set<testid>> }
//   매핑 규칙 (plan §4.2): (app, testid) 일치 액션 — 첫 매칭 1건만 초록. 같은 액션 여러 번 밟으면 step# 복수.
function buildActionIndex(screens) {
  const byApp = new Map(); // app → Map<testid, {actionId, screen}[]>
  const nonAction = new Map(); // app → Set<testid>
  const walkActions = (screen, actions) => {
    for (const a of actions) {
      const tids = Array.isArray(a.testids) ? a.testids : [];
      for (const tid of tids) {
        if (!byApp.has(screen.app)) byApp.set(screen.app, new Map());
        const m = byApp.get(screen.app);
        if (!m.has(tid)) m.set(tid, []);
        m.get(tid).push({ actionId: a.id, screenId: screen.id, screenNum: screen.number });
      }
      if (Array.isArray(a.children)) walkActions(screen, a.children);
    }
  };
  for (const s of screens) {
    walkActions(s, Array.isArray(s.actions) ? s.actions : []);
    const nat = Array.isArray(s.non_action_testids) ? s.non_action_testids : [];
    if (!nonAction.has(s.app)) nonAction.set(s.app, new Set());
    for (const t of nat) nonAction.get(s.app).add(t);
  }
  return { byApp, nonAction };
}

// R-β2: 각 step 을 액션/미매핑으로 분류.
//   byActionId: Map<actionId, number[]>  (walked · step.n 누적)
//   unmapped: Array<{ testid, app, screen, count, firstStep }>  (순서 유지 · 중복 묶음)
function classifySteps(steps, actionMap) {
  const byActionId = new Map();
  const unmappedMap = new Map(); // key = app+':'+testid
  if (!actionMap || !Array.isArray(actionMap.screens)) return { byActionId, unmapped: [] };
  const { byApp, nonAction } = buildActionIndex(actionMap.screens);
  for (const step of steps) {
    if (!step || !step.testid) continue;
    const appMap = byApp.get(step.app);
    const hits = appMap ? appMap.get(step.testid) : null;
    if (hits && hits.length > 0) {
      // 중복 시: step.screen 으로 1차 가지치기(가능하면), 아니면 첫 매칭.
      let hit = hits[0];
      if (hits.length > 1 && step.screen) {
        const narrowed = hits.find((h) => h.screenId === step.screen);
        if (narrowed) hit = narrowed;
      }
      if (!byActionId.has(hit.actionId)) byActionId.set(hit.actionId, []);
      byActionId.get(hit.actionId).push(step.n);
    } else {
      // non_action_testids 에 있으면 미매핑 아님 (ambient · 패널 등 의도적으로 액션 아님).
      const nat = nonAction.get(step.app);
      if (nat && nat.has(step.testid)) continue;
      const key = (step.app || '') + ':' + step.testid;
      if (!unmappedMap.has(key)) {
        unmappedMap.set(key, { testid: step.testid, app: step.app, screen: step.screen || '', count: 0, firstStep: step.n });
      }
      unmappedMap.get(key).count += 1;
    }
  }
  return { byActionId, unmapped: Array.from(unmappedMap.values()) };
}

// R-β2: 화면 전체가 "안 가본 화면" 인지 — 그 화면의 어떤 액션에도 walked step 이 없음.
//   자식 액션까지 뒤진다.
function screenIsUnvisited(screen, byActionId) {
  const walk = (list) => {
    for (const a of list) {
      if (byActionId.has(a.id)) return true;
      if (Array.isArray(a.children) && walk(a.children)) return true;
    }
    return false;
  };
  return !walk(Array.isArray(screen.actions) ? screen.actions : []);
}

// R-β2: 색 4단계 — `walked` · `expected` · `off-path` · `unvisited`.
//   자유: walked(초록) 또는 unvisited(○) 만 분기. 미매핑 클릭은 액션 줄 밖 섹션에 빨강.
//   시나리오: expected(노랑) · walked(초록) · off-path(빨강) · unvisited(○).
function colorForAction(action, ctx) {
  const walked = ctx.byActionId.get(action.id);
  const inScenario = ctx.testMode === 'scenario' && ctx.expectedSet && ctx.expectedSet.size > 0;
  if (walked && walked.length > 0) {
    if (inScenario && !ctx.expectedSet.has(action.id)) {
      return { kind: 'off-path', steps: walked };
    }
    return { kind: 'walked', steps: walked };
  }
  if (inScenario && ctx.expectedSet.has(action.id)) {
    return { kind: 'expected' };
  }
  return { kind: 'unvisited' };
}

// R065: 묶음 뱃지 범위 — min~max (단일이면 min).
function rangeText(steps) {
  if (!steps || steps.length === 0) return '';
  const sorted = [...steps].sort((a, b) => a - b);
  const mn = sorted[0]; const mx = sorted[sorted.length - 1];
  return mn === mx ? String(mn) : mn + '~' + mx;
}

// R-β3 · M1-1203-U · 결정 7: 묶음 뱃지 — 그룹 멤버 walked 합산.
function colorForGroup(group, ctx) {
  const stepsAll = [];
  let anyOffPath = false;
  for (const mid of group.members) {
    const steps = ctx.byActionId.get(mid);
    if (steps && steps.length > 0) {
      stepsAll.push(...steps);
      if (ctx.testMode === 'scenario' && ctx.expectedSet && !ctx.expectedSet.has(mid)) {
        anyOffPath = true;
      }
    }
  }
  if (stepsAll.length > 0) {
    if (anyOffPath) return { kind: 'off-path', steps: stepsAll };
    return { kind: 'walked', steps: stepsAll };
  }
  if (ctx.testMode === 'scenario' && ctx.expectedSet && group.members.some((m) => ctx.expectedSet.has(m))) {
    return { kind: 'expected' };
  }
  return { kind: 'unvisited' };
}

// 묶음(그룹) 한 줄: "<num> <group name> ×N [badge]"
function renderGroupLine(group, screenById, ctx) {
  const parts = [];
  parts.push(h('span', { class: 'map-action-num' }, (group.number || '') + ' '));
  parts.push(h('span', { class: 'map-action-label' }, group.name || group.id));
  parts.push(h('span', { class: 'map-action-group-count' }, ' ×' + group.members.length));

  const color = colorForGroup(group, ctx);
  let badgeClassName = 'map-action-badge';
  let badgeText = '';
  if (color.kind === 'walked') {
    badgeClassName += ' badge-walked';
    badgeText = '✓' + rangeText(color.steps); // R065: 범위 표시 (✓6~15 또는 ✓6)
  } else if (color.kind === 'expected') {
    badgeClassName += ' badge-expected';
    badgeText = '길';
  } else if (color.kind === 'off-path') {
    badgeClassName += ' badge-off-path';
    badgeText = '✗' + color.steps.length;
  } else {
    badgeClassName += ' badge-unvisited';
    badgeText = '○';
  }
  parts.push(h('span', {
    class: badgeClassName,
    'data-testid-map-action-badge': group.number || group.id,
    'data-badge-kind': color.kind,
  }, badgeText));

  return h('div', {
    class: 'map-action-line map-action-group map-action-' + color.kind,
    'data-testid-map-group': group.id,
    'data-group-id': group.id,
    'data-action-color': color.kind,
    'data-level': '2',
    style: 'padding-left:16px',
  }, parts);
}

// R-β3: 자식 요약 "k/n✓" (레벨 3 접힘 시).
function childSummary(action, ctx) {
  const children = Array.isArray(action.children) ? action.children : [];
  if (children.length === 0) return null;
  let walked = 0;
  for (const c of children) {
    if (ctx.byActionId.has(c.id)) walked += 1;
  }
  return walked + '/' + children.length + (walked > 0 ? '✓' : '');
}

// 액션 한 줄: "<num> <label> (label_actual)? → <tgt>? [badge] [+/-]"
function renderActionLine(action, depth, screenById, ctx, opts) {
  const parts = [];
  const children = Array.isArray(action.children) ? action.children : [];
  const hasChildren = children.length > 0;
  const expanded = opts && opts.expanded;

  // R-β3 · 결정 9: 레벨 2 에 ＋/－ 토글 (자식 있을 때).
  if (hasChildren && depth === 1) {
    parts.push(h('button', {
      class: 'map-action-toggle',
      'data-testid-map-action-toggle': action.number,
      'data-expanded': expanded ? '1' : '0',
      'aria-expanded': String(!!expanded),
      title: expanded ? '접기' : '펼치기',
      onClick: (e) => {
        e.stopPropagation();
        if (state.mapExpandedParents.has(action.id)) {
          state.mapExpandedParents.delete(action.id);
        } else {
          state.mapExpandedParents.add(action.id);
        }
        render();
      },
    }, expanded ? '−' : '＋'));
  }

  parts.push(h('span', { class: 'map-action-num' }, action.number + ' '));
  parts.push(h('span', { class: 'map-action-label' }, action.label || action.id || '—'));
  if (action.label_actual) {
    parts.push(h('span', { class: 'map-action-actual' }, ' (' + action.label_actual + ')'));
  }
  const arrows = [];
  const single = targetNumberFor(screenById, action.goes_to);
  if (single) arrows.push(single);
  if (Array.isArray(action.goes_to_any)) {
    for (const tid of action.goes_to_any) {
      const n = targetNumberFor(screenById, tid);
      if (n && !arrows.includes(n)) arrows.push(n);
    }
  }
  if (arrows.length > 0) {
    parts.push(h('span', { class: 'map-action-arrow' }, ' → ' + arrows.join(', ')));
  }

  const color = colorForAction(action, ctx);
  let badgeClassName = 'map-action-badge';
  let badgeText = '';
  if (color.kind === 'walked') {
    badgeClassName += ' badge-walked';
    badgeText = color.steps.map((n) => '✓' + n).join(' ');
  } else if (color.kind === 'expected') {
    badgeClassName += ' badge-expected';
    badgeText = '길';
  } else if (color.kind === 'off-path') {
    badgeClassName += ' badge-off-path';
    badgeText = '✗';
  } else {
    const hasTestids = Array.isArray(action.testids) && action.testids.length > 0;
    if (hasTestids || !hasChildren) {
      badgeClassName += ' badge-unvisited';
      badgeText = '○';
    } else {
      badgeText = '';
    }
  }
  if (badgeText) {
    parts.push(h('span', {
      class: badgeClassName,
      'data-testid-map-action-badge': action.number,
      'data-badge-kind': color.kind,
    }, badgeText));
  }

  // R-β3 · 결정 9: 접힘 부모면 "k/n✓" 요약.
  if (hasChildren && depth === 1 && !expanded) {
    const sum = childSummary(action, ctx);
    if (sum) {
      parts.push(h('span', {
        class: 'map-action-child-summary',
        'data-testid-map-action-summary': action.number,
      }, ' ' + sum));
    }
  }

  // R066: 임시 액션 뱃지 (추가 직후 미밟음 상태).
  if (action._temp && color.kind === 'unvisited') {
    badgeClassName = 'map-action-badge badge-temp';
    badgeText = '임시';
  }

  const goesToTargets = [];
  if (action.goes_to) goesToTargets.push(action.goes_to);
  for (const t of action.goes_to_any ?? []) if (!goesToTargets.includes(t)) goesToTargets.push(t);

  return h('div', {
    class: 'map-action-line'
      + (depth > 1 ? ' map-action-child' : '')
      + (action._temp ? ' map-action-temp' : '')
      + ' map-action-' + color.kind,
    'data-testid-map-action': action.number,
    'data-action-id': action.id || '',
    'data-action-kind': action.kind || '',
    'data-action-color': color.kind,
    'data-level': String(depth + 1),
    style: 'padding-left:' + (depth * 16) + 'px',
    ...(goesToTargets.length > 0 ? { 'data-action-goes-to': goesToTargets.join(' ') } : {}),
  }, parts);
}

// R-β3: 시나리오 경로에 자식 레벨 3 이 있으면 부모 자동 펼침.
function shouldAutoExpand(action, ctx) {
  const children = Array.isArray(action.children) ? action.children : [];
  if (children.length === 0) return false;
  if (ctx.testMode === 'scenario' && ctx.expectedSet) {
    for (const c of children) if (ctx.expectedSet.has(c.id)) return true;
  }
  // 자유 모드 · 자식 중 walked 있으면 자동 펼침 (결정 9).
  for (const c of children) if (ctx.byActionId.has(c.id)) return true;
  return false;
}

function renderActionTree(action, depth, screenById, ctx) {
  const children = Array.isArray(action.children) ? action.children : [];
  const hasChildren = children.length > 0;
  const manualExpanded = state.mapExpandedParents.has(action.id);
  const autoExpanded = shouldAutoExpand(action, ctx);
  const expanded = hasChildren && (manualExpanded || autoExpanded);
  const out = [renderActionLine(action, depth, screenById, ctx, { expanded })];
  if (expanded) {
    for (const c of children) {
      out.push(renderActionLine(c, depth + 1, screenById, ctx, { expanded: false }));
    }
  }
  return out;
}

// R-β3 · 결정 7: 그룹 멤버 집합(렌더에서 개별 줄 생략).
function buildGroupedMembers(screen) {
  const set = new Set();
  const firstByMember = new Map(); // memberId → groupId (첫 그룹)
  for (const g of screen.action_groups ?? []) {
    for (const m of g.members ?? []) {
      if (!set.has(m)) { set.add(m); firstByMember.set(m, g.id); }
    }
  }
  return { memberSet: set, firstByMember };
}

// R060: [선택된 액션만] 모드 — 이 화면에 walked(또는 시나리오 expected) 액션이 있는지 확인.
function screenHasWalked(screen, ctx) {
  for (const a of screen.actions || []) {
    if (ctx.byActionId.has(a.id)) return true;
    for (const c of a.children || []) if (ctx.byActionId.has(c.id)) return true;
  }
  for (const g of screen.action_groups || []) {
    for (const m of g.members) if (ctx.byActionId.has(m)) return true;
  }
  if (ctx.testMode === 'scenario' && ctx.expectedSet) {
    for (const a of screen.actions || []) if (ctx.expectedSet.has(a.id)) return true;
    for (const g of screen.action_groups || []) {
      for (const m of g.members) if (ctx.expectedSet.has(m)) return true;
    }
  }
  return false;
}

// 화면 박스: 머리(번호 + 이름 [+ ↩ 부모] [+ ○]) · 액션 줄 목록.
function renderScreenBox(screen, screenById, ctx) {
  if (ctx.showSelectedOnly && !screenHasWalked(screen, ctx)) return null; // R060: 걸은 액션 없는 화면 숨김
  const parentNum = parentScreenNumber(screen.number);
  const headChildren = [
    h('span', { class: 'map-screen-num' }, screen.number + ' '),
    h('span', { class: 'map-screen-name' }, screen.name || screen.id || '—'),
  ];
  if (parentNum) {
    headChildren.push(h('span', {
      class: 'map-screen-back',
      'data-testid-map-screen-back': parentNum,
      title: '부모 화면으로 돌아감',
    }, ' ↩ ' + parentNum));
  }
  // R-β2 · M1-1203-T · 결정 4: 안 가본 화면이면 박스 머리에 ○.
  const unvisited = screenIsUnvisited(screen, ctx.byActionId);
  if (unvisited) {
    headChildren.push(h('span', {
      class: 'map-screen-unvisited',
      'data-testid-map-screen-unvisited': screen.number,
      title: '안 가본 화면',
    }, ' ○'));
  }

  // M3-1203-W · 액션 0개 화면(C7·C8·C10 등) = 머리만 작게.
  const actionsRaw = Array.isArray(screen.actions) ? screen.actions : [];
  const groupsRaw = Array.isArray(screen.action_groups) ? screen.action_groups : [];
  if (actionsRaw.length === 0 && groupsRaw.length === 0) {
    return h('div', {
      class: 'map-screen-box map-screen-head-only'
        + (parentNum ? ' map-screen-child' : '')
        + (unvisited ? ' map-screen-unvisited-head' : ''),
      'data-testid-map-screen': screen.number,
      'data-screen-id': screen.id || '',
      'data-screen-app': screen.app || '',
      'data-screen-head-only': '1',
      'data-screen-unvisited': unvisited ? '1' : '0',
    }, [
      h('div', { class: 'map-screen-head' }, headChildren),
    ]);
  }

  // R062: 화면 접힘/펼침 — screenExpanded 에 없으면 머리 + 요약만 표시.
  const screenId = screen.id || screen.number;
  const isExpanded = state.screenExpanded.has(screenId);
  if (!isExpanded) {
    const totalCount = actionsRaw.length;
    const walkedCount = actionsRaw.filter((a) => ctx.byActionId.has(a.id)).length;
    const summaryText = walkedCount > 0
      ? (walkedCount + '/' + totalCount + ' ✓')
      : ('액션 ' + totalCount + ' 개');
    return h('div', {
      class: 'map-screen-box map-screen-head-only map-screen-collapsed'
        + (parentNum ? ' map-screen-child' : '')
        + (unvisited ? ' map-screen-unvisited-head' : ''),
      'data-testid-map-screen': screen.number,
      'data-screen-id': screen.id || '',
      'data-screen-app': screen.app || '',
      'data-screen-collapsed': '1',
      'data-screen-unvisited': unvisited ? '1' : '0',
      style: { cursor: 'pointer' },
      onClick: () => { state.screenExpanded.add(screenId); render(); },
    }, [
      h('div', { class: 'map-screen-head' }, headChildren),
      h('div', { class: 'map-screen-summary' }, summaryText),
    ]);
  }

  // R-β3 · M1-1203-U · 결정 7: 그룹 묶음 — 멤버 액션 개별 줄 숨기고 그룹 한 줄로.
  const groups = Array.isArray(screen.action_groups) ? screen.action_groups : [];
  const { memberSet, firstByMember } = buildGroupedMembers(screen);
  const actions = Array.isArray(screen.actions) ? screen.actions : [];

  // 레벨 2 라인 모음(그룹 또는 단독 액션). 이후 접기 결정 시 이 목록을 기준으로.
  //   item: { kind:'group'|'action', id, forceVisible, nodes }
  const l2items = [];
  const groupById = new Map(groups.map((g) => [g.id, g]));
  const emittedGroupIds = new Set();
  const recentIds = new Set(); // 결정 8: 최근 누른 액션은 항상 보임.
  for (const step of state.steps.slice(-3)) {
    // step 이 특정 action id 를 알 수 없어 byActionId 역조사
    // (여기선 그냥 "가장 마지막 3단계가 해당한 action" 을 사용)
  }
  for (const [aid, stepsArr] of ctx.byActionId) {
    if (stepsArr && stepsArr.length > 0) {
      const last = Math.max(...stepsArr);
      if (last >= Math.max(1, state.steps.length - 2)) recentIds.add(aid);
    }
  }

  for (const a of actions) {
    if (memberSet.has(a.id)) {
      const gid = firstByMember.get(a.id);
      if (!emittedGroupIds.has(gid)) {
        emittedGroupIds.add(gid);
        const g = groupById.get(gid);
        const groupMemberIdx = g.members.indexOf(a.id);
        // 첫 번째 멤버(선언 순서) 자리에만 그룹을 낸다 — 자연 위치 유지.
        if (groupMemberIdx === 0) {
          const walked = g.members.some((m) => ctx.byActionId.has(m));
          const inScenarioPath = ctx.testMode === 'scenario' && ctx.expectedSet && g.members.some((m) => ctx.expectedSet.has(m));
          l2items.push({
            kind: 'group',
            id: gid,
            forceVisible: walked || inScenarioPath,
            nodes: [renderGroupLine(g, screenById, ctx)],
          });
        }
      }
      continue;
    }
    const walked = ctx.byActionId.has(a.id);
    const inScenarioPath = ctx.testMode === 'scenario' && ctx.expectedSet && ctx.expectedSet.has(a.id);
    const isRecent = recentIds.has(a.id);
    l2items.push({
      kind: 'action',
      id: a.id,
      forceVisible: walked || inScenarioPath || isRecent,
      nodes: renderActionTree(a, 1, screenById, ctx),
    });
  }

  // R-β3 · 결정 8: 레벨 2 > LIMIT 이면 "+N 개 더" 접기 · 길·방금 누름은 항상 보임.
  const LIMIT = 5; // R063: 최대 5개
  const actionNodes = [];
  const moreExpanded = state.mapExpandedMore.has(screenId);
  if (l2items.length <= LIMIT || moreExpanded) {
    for (const it of l2items) actionNodes.push(...it.nodes);
    if (moreExpanded && l2items.length > LIMIT) {
      actionNodes.push(h('button', {
        class: 'map-action-fold-toggle',
        'data-testid-map-fold-toggle': screenId,
        'data-expanded': '1',
        onClick: () => { state.mapExpandedMore.delete(screenId); render(); },
      }, '− 접기'));
    }
  } else {
    const kept = [];
    const forced = [];
    for (const it of l2items) {
      if (it.forceVisible) forced.push(it);
      else kept.push(it);
    }
    // 유지 순서: 선언 순서에서 forced 는 원래 위치에, kept 는 선두 LIMIT-forced.length 개만.
    const slots = new Set();
    for (const it of forced) slots.add(it.id);
    let budget = Math.max(0, LIMIT - forced.length);
    for (const it of kept) {
      if (budget <= 0) break;
      slots.add(it.id);
      budget -= 1;
    }
    let hidden = 0;
    for (const it of l2items) {
      if (slots.has(it.id)) {
        for (const n of it.nodes) actionNodes.push(n);
      } else {
        hidden += 1;
      }
    }
    if (hidden > 0) {
      actionNodes.push(h('button', {
        class: 'map-action-fold-toggle',
        'data-testid-map-fold-toggle': screenId,
        'data-expanded': '0',
        'data-hidden-count': String(hidden),
        onClick: () => { state.mapExpandedMore.add(screenId); render(); },
      }, '＋' + hidden + ' 개 더'));
    }
  }

  return h('div', {
    class: 'map-screen-box'
      + (parentNum ? ' map-screen-child' : '')
      + (unvisited ? ' map-screen-unvisited-head' : ''),
    'data-testid-map-screen': screen.number,
    'data-screen-id': screen.id || '',
    'data-screen-app': screen.app || '',
    'data-screen-unvisited': unvisited ? '1' : '0',
  }, [
    h('div', {
      class: 'map-screen-head',
      style: { cursor: 'pointer' },
      title: '클릭으로 접기',
      onClick: () => { state.screenExpanded.delete(screenId); render(); },
    }, headChildren),
    actionNodes.length > 0
      ? h('div', { class: 'map-screen-actions' }, actionNodes)
      : h('div', { class: 'map-screen-empty' }, '액션 없음'),
  ]);
}

// R-β2 · M1-1203-T · [REQ 3]: 미매핑 클릭 모아 보기 — 맵 아래 빨강 섹션.
function renderUnmappedSection(unmapped) {
  if (!Array.isArray(unmapped) || unmapped.length === 0) return null;
  const rows = unmapped.map((u) => {
    const where = u.screen ? (u.app + ' · ' + u.screen) : (u.app || '—');
    const tail = u.count > 1 ? (' (' + u.count + '회)') : '';
    return h('div', {
      class: 'map-unmapped-row',
      'data-testid-map-unmapped-row': u.app + ':' + u.testid,
    }, [
      h('span', { class: 'map-unmapped-num' }, '#' + u.firstStep + ' '), // R065: step# 표시
      h('span', { class: 'map-unmapped-testid' }, u.testid),
      h('span', { class: 'map-unmapped-where' }, ' · ' + where + tail),
    ]);
  });
  return h('div', {
    class: 'map-unmapped',
    'data-testid-map-unmapped': 'section',
    'data-unmapped-count': String(unmapped.length),
  }, [
    h('div', { class: 'map-unmapped-head' }, '미매핑 (' + unmapped.length + ') — 지도에 없는 testid'),
    h('div', { class: 'map-unmapped-body' }, rows),
  ]);
}

// R060: ResizeObserver 참조 — render() 마다 재등록.
let _mapResizeObs = null;

// R-W · M1-1203-W · 결정 6(연동 점선): 레인 간 goes_to SVG 점선 오버레이.
let _crossLaneSVGReq = null;
function scheduleCrossLaneSVG() {
  if (_crossLaneSVGReq) return;
  _crossLaneSVGReq = requestAnimationFrame(() => {
    _crossLaneSVGReq = null;
    drawCrossLaneSVG();
  });
}

function drawCrossLaneSVG() {
  const wrap = document.querySelector('[data-lanes-wrap]');
  const svg = document.querySelector('[data-cross-svg]');
  if (!wrap || !svg) return;
  const wrapRect = wrap.getBoundingClientRect();
  const screenElMap = new Map();
  wrap.querySelectorAll('[data-screen-id]').forEach((el) => {
    const id = el.getAttribute('data-screen-id');
    if (id) screenElMap.set(id, el);
  });
  const paths = [];
  wrap.querySelectorAll('[data-action-goes-to]').forEach((srcEl) => {
    const targets = srcEl.getAttribute('data-action-goes-to').split(' ').filter(Boolean);
    const srcTrack = srcEl.closest('[data-testid-map-lane-track]');
    if (!srcTrack) return;
    const srcLaneId = srcTrack.getAttribute('data-testid-map-lane-track');
    for (const targetId of targets) {
      const dstEl = screenElMap.get(targetId);
      if (!dstEl) continue;
      const dstTrack = dstEl.closest('[data-testid-map-lane-track]');
      if (!dstTrack || dstTrack.getAttribute('data-testid-map-lane-track') === srcLaneId) continue;
      const sr = srcEl.getBoundingClientRect();
      const dr = dstEl.getBoundingClientRect();
      const x1 = sr.right - wrapRect.left;
      const y1 = (sr.top + sr.bottom) / 2 - wrapRect.top;
      const x2 = dr.left - wrapRect.left;
      const y2 = (dr.top + dr.bottom) / 2 - wrapRect.top;
      const cx = (x1 + x2) / 2;
      paths.push(
        `<path d="M${x1.toFixed(0)},${y1.toFixed(0)} C${cx.toFixed(0)},${y1.toFixed(0)} ${cx.toFixed(0)},${y2.toFixed(0)} ${x2.toFixed(0)},${y2.toFixed(0)}" ` +
        `stroke="#C44D1F" stroke-width="1.5" stroke-dasharray="4,3" fill="none" opacity="0.75" data-cross-lane-line="1"/>`
      );
    }
  });
  svg.setAttribute('width', String(wrap.offsetWidth));
  svg.setAttribute('height', String(wrap.offsetHeight));
  svg.innerHTML = paths.join('');
}

function attachCrossLaneScrollListeners() {
  const wrap = document.querySelector('[data-lanes-wrap]');
  if (!wrap) return;
  wrap.querySelectorAll('.map-lane-body-horizontal').forEach((body) => {
    body.addEventListener('scroll', scheduleCrossLaneSVG, { passive: true });
  });
}

// M0-1206-C · 설계심 v-lite R1: `renderMap()` 호환 입구. 실제 렌더는 `renderTimeline()`.
//   plan `plans/sim-vlite-20261206.md` §1·§2·§7-R1: scenario/viewSeg/맵 숨김, 두 줄(위=POS·아래=CD) 타임라인.
//   app.js (수정 금지 파일) 가 `renderMap()` 를 호출하므로 이 이름은 유지.
function renderMap() {
  return renderTimeline();
}

// ── M0-1207-B: 화면 단위 타임라인 헬퍼 ──────────────────────────────────────

// 한 레인의 steps 를 화면 방문 단위로 묶음.
//   같은 screen 연속 → 같은 그룹. screen 이 바뀌면 새 그룹 (재방문도 새 그룹).
// M0-1207-O R057: screens を渡して resolved screen id でグループ化.
//   step.screen が既に action-map id (onUi で上書き済み) ならそのまま使う.
function groupStepsByScreen(allSteps, app, screens) {
  const sc = Array.isArray(screens) ? screens : [];
  const groups = [];
  for (const s of allSteps) {
    if (s.app !== app) continue;
    // step.screen が action-map id か testid 判別 → resolved id を優先
    let sid = s.screen || '__unknown__';
    if (sc.length > 0) {
      const obj = _resolveScreenObj(sc, s);
      if (obj) sid = obj.id;
    }
    const last = groups.length > 0 ? groups[groups.length - 1] : null;
    if (!last || last.screenId !== sid) groups.push({ screenId: sid, steps: [] });
    groups[groups.length - 1].steps.push(s);
  }
  return groups;
}

// M2-1217-AO: 동작이 없는 레인도 화면이 바뀌면 박스를 세운다.
//   laneScreens = 근거 lanes (n → { app: 지도 화면 id }) — 단계 n 뒤 레인마다 떠 있던 화면 (app.js _laneScreenOf).
//   다른 레인의 단계 n 뒤에 이 레인 화면이 직전과 달라졌으면 { screenId, steps: [], at: n, by: 그 레인 } 박스를 끼운다.
//   직전 화면을 모르면(이 레인 화면을 처음 알게 됨) first — "바뀜"이라 단정하지 않고 "떠 있던 화면"으로 적는다.
//   이 레인을 누른 단계 뒤의 화면은 이 레인 것이라 끼우지 않는다(다음 단계 · '→ 화면' 표시가 이미 보인다).
//   그 화면에서 이 레인을 이어 누르면 같은 박스에 칩이 붙는다. 근거가 없으면 groupStepsByScreen 그대로.
//   레인 이름 · 수를 모른다 — 단계의 app 과 근거만 본다.
function laneScreenGroups(allSteps, app, screens, laneScreens) {
  if (!laneScreens || typeof laneScreens !== 'object' || !Object.keys(laneScreens).length) return groupStepsByScreen(allSteps, app, screens);
  const sc = Array.isArray(screens) ? screens : [];
  const groups = [];
  let cur = null; // 직전 단계 뒤 이 레인의 화면 (모르면 null)
  for (const s of [...allSteps].sort((x, y) => x.n - y.n)) {
    const after = laneScreens[s.n]?.[app] ?? null;
    const last = groups[groups.length - 1] ?? null;
    if (s.app === app) {
      const sid = (sc.length > 0 ? _resolveScreenObj(sc, s)?.id : null) ?? (s.screen || '__unknown__'); // groupStepsByScreen 과 같은 규칙
      if (last && last.screenId === sid) last.steps.push(s);
      else groups.push({ screenId: sid, steps: [s] });
      cur = after ?? sid;
      continue;
    }
    if (after && after !== cur && !(last && last.screenId === after && cur == null)) {
      groups.push({ screenId: after, steps: [], at: s.n, by: s.app, passive: true, first: cur == null }); // first = 처음 알게 된 화면 (바뀐 것인지는 모름)
    }
    if (after) cur = after;
  }
  return groups;
}

// step 에서 사람용 버튼 라벨 조회.
//   action map 에 있으면 label, 숫자패드 그룹이면 그룹명, 없으면 visibleText(pendingCapture) → testid 자연어화.
function buttonLabelForStep(screens, step) {
  if (!step) return '';
  const hit = findActionForStep(screens, step);
  if (hit) {
    if (hit.group && isNumpadGroup(hit.group, hit.screen)) return hit.group.name || '숫자 키';
    const actionLabel = hit.action.label || hit.action.id || '';
    // M3-1212-B: 조상 액션으로 이은 경우 무엇을 눌렀는지 덧붙인다 — "Add product · Americano".
    const viaParent = step.mapTestid && step.mapTestid !== step.testid;
    return viaParent && step.label && step.label !== actionLabel ? actionLabel + ' · ' + step.label : actionLabel;
  }
  // 미매핑: visibleText 우선, 없으면 testid 자연어화.
  const cap = (typeof state !== 'undefined') ? state.pendingCapture?.[step.app] : null;
  if (cap && cap.testid === step.testid && cap.visibleText) return cap.visibleText;
  if (/^key-\d$/.test(step.testid || '')) return timelineHumanizeTestid(step.testid);
  return step.label || timelineHumanizeTestid(step.testid || '') || '이름 없는 버튼';
}

// 연속 숫자패드 묶음 여부 판단 — groupStepsByScreen 아래 한 그룹 내 처리용.
//   연속 숫자패드 steps 를 { kind:'numpad', steps, group, screen } 으로 묶어 반환.
//   일반 step 은 { kind:'step', step } 으로.
function mergeNumpadBatches(groupSteps, screens) {
  const items = [];
  let batch = null;
  for (const s of groupSteps) {
    const hit = findActionForStep(screens, s);
    const inNumpad = hit && hit.group && isNumpadGroup(hit.group, hit.screen);
    if (inNumpad) {
      const key = s.screen + ':' + hit.group.id;
      if (batch && batch.key === key) { batch.steps.push(s); continue; }
      if (batch) items.push({ kind: 'numpad', steps: batch.steps, group: batch.group });
      batch = { key, steps: [s], group: hit.group };
    } else {
      if (batch) { items.push({ kind: 'numpad', steps: batch.steps, group: batch.group }); batch = null; }
      items.push({ kind: 'step', step: s });
    }
  }
  if (batch) items.push({ kind: 'numpad', steps: batch.steps, group: batch.group });
  return items;
}

// 타임라인 한 박스 내 행 목록 구성.
//   groupSteps = 이 박스(화면 방문)에 속한 steps
//   allSteps = 전체 steps (레인 간 끼어들기 계산용)
//   otherApps = 다른 레인 app id 배열
function buildBoxItems(groupSteps, allSteps, otherApps, screens) {
  const items = [];
  // 숫자패드 묶음 먼저 적용
  const merged = mergeNumpadBatches(groupSteps, screens);
  let prevN = null;
  for (const it of merged) {
    const firstN = it.kind === 'numpad' ? it.steps[0].n : it.step.n;
    // 이전 아이템과의 사이에 다른 레인 steps 가 있으면 "⋯" 행 삽입
    if (prevN !== null && firstN > prevN + 1) {
      for (const otherApp of otherApps) {
        const between = allSteps.filter((s) => s.app === otherApp && s.n > prevN && s.n < firstN);
        if (between.length > 0) {
          const minN = Math.min(...between.map((s) => s.n));
          const maxN = Math.max(...between.map((s) => s.n));
          const lbl = (typeof laneLabel === 'function')
            ? laneLabel(otherApp)
            : otherApp;
          items.push({ kind: 'xlane', app: otherApp, label: lbl, minN, maxN });
        }
      }
    }
    items.push(it);
    prevN = it.kind === 'numpad' ? it.steps[it.steps.length - 1].n : it.step.n;
  }
  return items;
}

// 보내기 상태 버튼 렌더 (send bar 아래 작은 줄로 표시).
function renderSendStateBar() {
  if (!state) return null;
  const ss = state.sendState;
  if (ss === 'idle') {
    // 미보냄 말풍선 있을 때만 "미보냄" 표시 (실제 보내기 버튼은 header에 있음)
    return null;
  }
  if (ss === 'sending') {
    return h('div', {
      class: 'tl-send-bar tl-send-sending',
      'data-testid-send-state': 'sending',
    }, '보내는 중… ' + state.sendSentCount + '개');
  }
  if (ss === 'sent') {
    // M0-1217-PA: 보낸 뒤 상태는 감시 장치의 접수 기록(intake/)만 보고 정한다 (intake.js intakeLabel 사다리).
    //   기록이 없으면 "접수 기다리는 중" → 6분 뒤 "아직 아무도 안 봄". "작업 중"은 intake.state==='working' 일 때만.
    const now = Date.now();
    const lab = (typeof intakeBarLabel === 'function' ? intakeBarLabel(now) : null)
      ?? (typeof intakeLabel === 'function' ? intakeLabel(null, state.sendSentAt, null, now) : { state: 'waiting', text: '보냄 ✓ · 접수 기다리는 중', dot: 'grey' });
    // 미보냄 말풍선이 있으면 "보내기 (N)" 으로 돌려놓는다 (보냄 ✓ 고정 금지).
    const unsent = walkRecord().bubbles.filter((b) => !b.sent && !state.sentBubbleIds?.has(b.id));
    return h('div', {
      class: 'tl-send-bar tl-send-intake tl-intake-' + lab.dot,
      'data-testid-send-state': lab.state,
    }, [
      h('span', { class: 'intake-dot intake-' + lab.dot + (lab.pulse ? ' intake-pulse' : '') }),
      (unsent.length > 0 ? '보내기 (' + unsent.length + ') • ' : '') + lab.text,
    ]);
  }
  if (ss === 'failed') {
    return h('div', {
      class: 'tl-send-bar tl-send-failed',
      'data-testid-send-state': 'failed',
    }, [
      '보내기 실패 · ',
      h('button', {
        class: 'tl-send-retry',
        'data-testid-send-retry': '1',
        onClick: () => { if (typeof sendToOke === 'function') sendToOke(); },
      }, '다시 보내기'),
      state.sendError ? (' · ' + state.sendError) : '',
    ]);
  }
  return null;
}

// 화면 단위 한 레인 렌더 (M0-1207-B).
//   evidence = { marks, changes, screens } — 예외 빨간 점 · 바뀐 값 · 넘어간 화면 (M3-1212-C)
function renderStepNotes(app, ns, allSteps, screens, evidence) {
  const marks = ns.flatMap((n) => evidence.marks?.[n] ?? []);
  const changes = ns.flatMap((n) => evidence.changes?.[n] ?? []);
  const n = ns[ns.length - 1];
  const step = allSteps.find((s) => s.n === n);
  const after = screenNameAfterStep(screens, step, evidence);
  return [
    marks.length ? h('span', { class: 'tl-alert-dot', role: 'img', 'aria-label': '확인 필요', title: marks.join('\n'), 'data-testid-tl-alert': String(n) }) : null,
    after && after !== timelineScreenName(screens, step) ? h('span', { class: 'tl-change screen', 'data-testid-tl-change': 'screen:' + n }, '→ ' + after) : null,
    ...changes.map((c) => h('span', {
      class: 'tl-change' + (c.from != null ? ' value' : ''),
      'data-testid-tl-change': (c.from != null ? 'value:' : 'first:') + n,
      title: c.from != null ? c.label + ' ' + c.from + ' → ' + c.to : c.label + ' 처음 보임',
    }, c.label + (c.from != null ? ' ' + c.from + ' → ' : ' ') + c.to)),
  ].filter(Boolean);
}

// M3-1212-E: 말풍선을 짚은 화면의 상자에 붙인다. 아무것도 안 누르고 지나간 화면이면 "화면 표시" 상자를 새로 세운다.
function placeBubbles(groups, appId, allSteps, bubbles) {
  const out = groups.map((g) => ({ ...g, bubbles: [] }));
  for (const b of bubbles) {
    const stepApp = allSteps.find((s) => s.n === b.step)?.app;
    if (((b.targets ?? [])[0]?.app ?? stepApp) !== appId) continue;
    let i = out.length - 1;
    while (i >= 0 && (out[i].steps[0]?.n ?? out[i].at) > b.step) i--;
    if (i >= 0 && (!b.screen_id || out[i].screenId === b.screen_id)) out[i].bubbles.push(b);
    else if (b.screen_id && out[i + 1]?.screenId === b.screen_id) out[i + 1].bubbles.push(b);
    else if (b.screen_id) out.splice(i + 1, 0, { screenId: b.screen_id, steps: [], at: b.step, bubbles: [b] });
  }
  return out;
}

// ─────────────────── 타임라인 선택 (M2-1217-AE · 설계심 2단계 C) ───────────────────
// 박스 머리 Shift+클릭 = 화면 단위 대상 · 칩 Shift+클릭 = 액션 단위 대상 · Shift+드래그 = 사각형 안 박스·칩 모두.
// 대상 모양은 계획서 4(a) 그대로 — tl-screen {kind,app,screen_id,steps} · tl-action {kind,app,screen_id,step,action_id,testid}.
// 앱 화면(iframe) 대상과 같은 state.sel 에 섞인다. 화면에서 고른 표시는 data-tl-sel · 자리 찾기는 data-tl-key.
function tlKey(t) {
  if (t?.kind === 'tl-screen') return 's:' + t.app + ':' + t.screen_id + ':' + (t.steps ?? []).join(',');
  if (t?.kind === 'tl-action') return 'a:' + t.app + ':' + t.step;
  return null;
}
const tlSelected = (t) => state.sel.some((x) => tlKey(x) === tlKey(t));
function tlScreenTarget(app, grp) {
  return { kind: 'tl-screen', app, screen_id: grp.screenId, steps: grp.steps.map((s) => s.n) };
}
// batch = 숫자 키 묶음 칩의 모든 단계 — 있으면 steps 에 전부 싣는다 (step = 첫 단계 · M0-1217-PBA nit 3).
function tlActionTarget(app, screenId, step, screens, batch) {
  return {
    kind: 'tl-action', app, screen_id: screenId, step: step.n,
    ...(batch?.length > 1 ? { steps: batch.map((s) => s.n) } : {}),
    action_id: findActionForStep(screens, step)?.action.id ?? null, testid: step.testid ?? null,
    name: buttonLabelForStep(screens, step) || undefined,
  };
}
// tl-action 이 가리키는 단계 모두 — 묶음 칩이면 steps · 아니면 step 하나.
const tlActionSteps = (t) => (t.steps?.length ? t.steps : [t.step]);
// add = 사각형(더하기만) · 아니면 토글(다시 Shift+클릭 = 빼기).
function toggleTimelineTargets(targets, add = false) {
  for (const t of targets) {
    const i = state.sel.findIndex((x) => tlKey(x) === tlKey(t));
    if (i < 0) state.sel.push(t);
    else if (!add) state.sel.splice(i, 1);
  }
  render();
}
function tlTargetOf(el) {
  try { return JSON.parse(el.dataset.tlTarget); } catch (_) { return null; }
}
// 사각형 겹침 — 두 사각형이 조금이라도 겹치면 참.
function rectsOverlap(a, b) {
  return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
}
// 사각형 안 박스 머리 · 칩 (rows = .timeline-rows) — 박스 머리는 화면 단위, 칩은 액션 단위.
function timelineTargetsInRect(root, rect) {
  return [...root.querySelectorAll('[data-tl-target]')]
    .filter((el) => rectsOverlap(rect, el.getBoundingClientRect()))
    .map(tlTargetOf).filter(Boolean);
}
// Shift+클릭 처리 — Shift 없는 클릭은 지금 동작 그대로 (아무것도 안 함).
let _tlSuppressClick = false;
function onTimelineShiftClick(e) {
  if (!e.shiftKey) return;
  e.preventDefault();
  e.stopPropagation();
  if (_tlSuppressClick) { _tlSuppressClick = false; return; } // 방금 끈 사각형의 끝 클릭
  const t = tlTargetOf(e.currentTarget);
  if (t) toggleTimelineTargets([t]);
}
// Shift+드래그 사각형 — 타임라인 rows 위에서만 시작한다 (앱 화면 안 드래그는 bridge 몫 · 다른 문서).
const TL_DRAG_MIN = 4;
function onTimelinePointerDown(e) {
  if (!e.shiftKey || e.button !== 0) return;
  e.preventDefault(); // Shift+클릭이 글자를 긁어 고르지 않게
  const root = e.currentTarget;
  const x0 = e.clientX, y0 = e.clientY;
  let box = null;
  const rectOf = (m) => ({ left: Math.min(x0, m.clientX), top: Math.min(y0, m.clientY), right: Math.max(x0, m.clientX), bottom: Math.max(y0, m.clientY) });
  const move = (m) => {
    const r = rectOf(m);
    if (!box && r.right - r.left < TL_DRAG_MIN && r.bottom - r.top < TL_DRAG_MIN) return;
    if (!box) { box = h('div', { class: 'tl-sel-rect', 'data-testid-tl-sel-rect': '1' }); document.body.appendChild(box); }
    Object.assign(box.style, { left: r.left + 'px', top: r.top + 'px', width: (r.right - r.left) + 'px', height: (r.bottom - r.top) + 'px' });
  };
  const up = (m) => {
    document.removeEventListener('pointermove', move, true);
    document.removeEventListener('pointerup', up, true);
    if (!box) return;
    box.remove();
    _tlSuppressClick = true;
    setTimeout(() => { _tlSuppressClick = false; }, 0); // 끝 클릭이 안 오는 경우(다른 요소에서 놓음)
    const live = document.querySelector('.timeline-rows') ?? root;
    const hits = timelineTargetsInRect(live, rectOf(m));
    if (hits.length) toggleTimelineTargets(hits, true);
  };
  document.addEventListener('pointermove', move, true);
  document.addEventListener('pointerup', up, true);
}
// 박스 머리 💬N — 그 화면에 달린 말풍선 (그 screen_id 대상 + 그 화면 단계 칩 · 같은 말풍선은 한 번만).
function boxBubbleCount(appId, grp, bubbles) {
  const ns = new Set(grp.steps.map((s) => s.n));
  const mine = new Set(grp.bubbles);
  for (const b of bubbles) {
    if (ns.has(b.step) && (!b.screen_id || b.screen_id === grp.screenId) && ((b.targets ?? [])[0]?.app ?? appId) === appId) mine.add(b);
    for (const t of b.targets ?? []) {
      if (t?.app !== appId) continue;
      if (t.kind === 'tl-screen' && t.screen_id === grp.screenId && (t.steps ?? []).some((n) => ns.has(n))) mine.add(b);
      if (t.kind === 'tl-action' && tlActionSteps(t).some((n) => ns.has(n))) mine.add(b);
    }
  }
  return mine.size;
}
// 힌트 줄 — 타임라인 대상을 골랐을 때만.
function renderTimelineSelHint() {
  const n = state.sel.length;
  if (!state.sel.some((t) => tlKey(t))) return null;
  return h('div', { class: 'tl-sel-hint', 'data-testid-tl-sel-hint': String(n) }, n + '개 고름 · Shift+클릭 더 고르기 · Enter=말풍선 · Esc=해제');
}
// Enter = 말풍선 칸으로 (입력칸 밖 · 타임라인 대상을 골랐을 때만 · 승인/보내기 대기 중이면 그쪽이 먼저).
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || e.metaKey || e.ctrlKey || e.altKey || state.armed) return;
  if (/^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(e.target?.tagName ?? '') || e.target?.isContentEditable) return;
  if (!state.sel.some((t) => tlKey(t))) return;
  const input = document.getElementById('draft-popover');
  if (input) { e.preventDefault(); input.focus(); }
});

function renderTimelineBoxLane(app, lanes, allSteps, screens, bubbles, historic, evidence) {
  const lbl = app.label || app.id;
  const otherApps = lanes.map((a) => a.id).filter((id) => id !== app.id);
  const groups = placeBubbles(laneScreenGroups(allSteps, app.id, screens, evidence?.lanes), app.id, allSteps, bubbles);

  if (groups.length === 0) {
    return h('div', {
      class: 'tl-lane' + (historic ? ' tl-lane-historic' : ' tl-lane-live'),
      'data-testid-timeline-row': app.id + (historic ? ':history' : ':live'),
      'data-lane-app': app.id,
    }, [
      h('div', { class: 'tl-lane-label' }, lbl),
      h('div', { class: 'tl-boxes' },
        [h('div', { class: 'tl-row-empty' }, '—')]),
    ]);
  }

  const boxEls = [];
  groups.forEach((grp, gi) => {
    const screenName = timelineScreenName(screens, { app: app.id, screen: grp.screenId }) || '—';
    const count = (kind) => grp.bubbles.filter((b) => kindOf(b) === kind).length;
    const hasBub = grp.bubbles.length > 0;
    const wrongN = count('wrong');
    // 다른 화면 상자로 간 말풍선은 이 단계에 점을 찍지 않는다
    const bubbledHere = (s) => bubbles.some((b) => b.step === s.n && (!b.screen_id || b.screen_id === grp.screenId));

    const items = buildBoxItems(grp.steps, allSteps, otherApps, screens);
    const rowEls = items.map((it) => {
      if (it.kind === 'xlane') {
        const range = it.minN === it.maxN ? String(it.minN) : (it.minN + '~' + it.maxN);
        return h('div', {
          class: 'tl-box-xlane',
          'data-testid-tl-xlane': app.id + ':' + range,
        }, '⋯ ' + it.label + ' ' + range);
      }
      if (it.kind === 'numpad') {
        const ns = it.steps.map((s) => s.n);
        const rng = ns.length === 1 ? String(ns[0]) : (Math.min(...ns) + '~' + Math.max(...ns));
        const btnText = (it.group?.name || '숫자 키') + ' (' + ns.length + '자리)';
        const hasBubRow = it.steps.some(bubbledHere);
        // data-testid-timeline-chip-batch: 기존 테스트 호환 (chip 기반 → box 기반 전환 후 연속성 보장).
        const tlAct = tlActionTarget(app.id, grp.screenId, it.steps[0], screens, it.steps);
        return h('div', {
          class: 'tl-box-step tl-box-step-numpad' + (hasBubRow ? ' has-bubble' : '') + (historic ? ' historic' : ''),
          'data-tl-target': JSON.stringify(tlAct),
          'data-tl-key': tlKey(tlAct),
          'data-tl-sel': tlSelected(tlAct) ? '1' : undefined,
          onClick: onTimelineShiftClick,
          'data-testid-tl-step': app.id + ':' + rng,
          'data-testid-timeline-chip-batch': app.id + ':' + ns.join(','),
          'data-step-range': rng,
          'data-step-app': app.id,
          'data-mapped': '1',
          'data-historic': historic ? '1' : '0',
          'data-batch-kind': 'numpad',
        }, [
          h('span', { class: 'tl-box-step-n' }, rng),
          h('span', { class: 'tl-box-step-btn' }, btnText),
          hasBubRow ? h('span', { class: 'tl-box-step-dot', title: '말풍선' }, '●') : null,
          ...renderStepNotes(app.id, ns, allSteps, screens, evidence),
        ].filter(Boolean));
      }
      // 일반 step — data-testid-timeline-chip: 기존 테스트 호환.
      const s = it.step;
      const btnLabel = buttonLabelForStep(screens, s);
      const hasBubRow = bubbledHere(s);
      const tlAct = tlActionTarget(app.id, grp.screenId, s, screens);
      return h('div', {
        class: 'tl-box-step' + (hasBubRow ? ' has-bubble' : '') + (historic ? ' historic' : ''),
        'data-tl-target': JSON.stringify(tlAct),
        'data-tl-key': tlKey(tlAct),
        'data-tl-sel': tlSelected(tlAct) ? '1' : undefined,
        onClick: onTimelineShiftClick,
        'data-testid-tl-step': app.id + ':' + s.n,
        'data-testid-timeline-chip': app.id + ':' + s.n,
        'data-step-n': String(s.n),
        'data-step-app': app.id,
        'data-step-screen': s.screen || '',
        'data-mapped': '1',
        'data-historic': historic ? '1' : '0',
      }, [
        h('span', { class: 'tl-box-step-n' }, String(s.n)),
        h('span', { class: 'tl-box-step-btn' }, btnLabel || '—'),
        hasBubRow ? h('span', {
          class: 'tl-box-step-dot',
          title: '말풍선',
          'data-testid-timeline-bubble': String(s.n),
          onClick: () => {
            state.bubbleSidePanelStep = s.n;
            // M0-1207-G: 타임라인 ● → 첫 번째 해당 카드로 스크롤.
            const bubForStep = bubbles.find((b) => b.step === s.n);
            if (bubForStep) {
              const cardEl = document.getElementById('bubble-card-' + bubForStep.id);
              if (cardEl) cardEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }
            render();
          },
        }, '●') : null,
        ...renderStepNotes(app.id, [s.n], allSteps, screens, evidence),
      ].filter(Boolean));
    });

    const headChildren = [
      h('span', { class: 'tl-box-name' }, screenName),
    ];
    for (const [kind, label] of [['wrong', '틀림 '], ['change', '바꿀 곳 '], ['tool', '도구 ']]) {
      if (count(kind)) headChildren.push(h('span', { class: 'tl-box-bubble-badge ' + kind, 'data-testid-tl-box-bubble': app.id + ':' + grp.screenId, 'data-kind': kind }, label + count(kind)));
    }

    const boxN = boxBubbleCount(app.id, grp, bubbles);
    if (boxN) headChildren.push(h('span', { class: 'tl-box-count', 'data-testid-tl-box-count': app.id + ':' + grp.screenId, title: '이 화면에 달린 말풍선' }, '💬' + boxN));
    const tlScr = tlScreenTarget(app.id, grp);
    const scrSel = tlSelected(tlScr);
    const passiveBox = grp.passive && grp.steps.length === 0;
    boxEls.push(h('div', {
      class: 'tl-box' + (hasBub ? ' has-bubble' : '') + (wrongN ? ' has-wrong' : '') + (historic ? ' tl-box-historic' : '') + (passiveBox ? ' tl-box-passive' : ''),
      'data-testid-tl-box': app.id + ':' + gi,
      'data-testid-tl-box-passive': passiveBox ? app.id + ':' + grp.at : undefined,
      'data-screen-id': grp.screenId,
      'data-tl-sel': scrSel ? '1' : undefined,
    }, [
      h('div', {
        class: 'tl-box-head', 'data-testid-tl-box-head': app.id + ':' + gi, title: 'Shift+클릭 = 이 화면에 말풍선',
        'data-tl-target': JSON.stringify(tlScr), 'data-tl-key': tlKey(tlScr), 'data-tl-sel': scrSel ? '1' : undefined,
        onClick: onTimelineShiftClick,
      }, headChildren),
      h('div', { class: 'tl-box-rows' }, rowEls.length > 0 ? rowEls
        : grp.passive ? [renderPassiveRow(app.id, grp)]
          : [h('div', { class: 'tl-box-step' }, [h('span', { class: 'tl-box-step-btn', title: '누르지 않고 지나간 화면이라 단계 번호가 없어요' }, '화면 표시')])]),
    ]));

    if (gi < groups.length - 1) {
      boxEls.push(h('div', { class: 'tl-box-arrow', 'aria-hidden': 'true' }, '→'));
    }
  });

  return h('div', {
    class: 'tl-lane' + (historic ? ' tl-lane-historic' : ' tl-lane-live'),
    'data-testid-timeline-row': app.id + (historic ? ':history' : ':live'),
    'data-lane-app': app.id,
  }, [
    h('div', { class: 'tl-lane-label' }, lbl),
    h('div', {
      class: 'tl-boxes',
      'data-testid-timeline-chips': app.id + (historic ? ':history' : ':live'),
    }, boxEls),
  ]);
}

// ── 칸이 많을 때의 얇은 줄 (M0-1219-BH) ── 칸이 넷 이상이면(lanesWrap) 레인마다 한 줄로 접어 두고, 누른 레인만 펼친다.
// 펼친 레인은 앱마다 이 브라우저에 기억한다. 셋 이하는 renderTimelineBoxLane 그대로.
const TL_OPEN_KEY = () => 'sim.timeline.open.' + (state.config?.id ?? '');
let _tlOpenLanes = null;
function openTimelineLanes() {
  if (_tlOpenLanes) return _tlOpenLanes;
  let saved = null;
  try { saved = JSON.parse(window.localStorage.getItem(TL_OPEN_KEY())); } catch (_) {}
  return (_tlOpenLanes = new Set(Array.isArray(saved) ? saved : []));
}
function toggleTimelineLane(id) {
  const open = openTimelineLanes();
  if (!open.delete(id)) open.add(id);
  try { window.localStorage.setItem(TL_OPEN_KEY(), JSON.stringify([...open])); } catch (_) {}
  render();
  const lane = document.querySelector('.tl-lane[data-lane-app="' + CSS.escape(id) + '"]');
  const boxes = lane?.querySelector('.tl-boxes');
  if (boxes) { // 막 펼친 레인은 가장 최근 단계부터 보인다
    boxes.scrollLeft = boxes.scrollWidth;
    const last = [...boxes.querySelectorAll('.tl-box-rows')].at(-1);
    if (last) last.scrollTop = last.scrollHeight;
  }
  lane?.querySelector('.tl-lane-toggle')?.focus({ preventScroll: true }); // render() 가 단추를 새로 만든다
}
function timelineLaneToggle(app, open, attrs, kids) {
  return h('button', {
    type: 'button', class: 'tl-lane-toggle', 'aria-expanded': String(open), 'data-testid-tl-lane-toggle': app.id, ...attrs,
    onClick: () => { if (_tlSuppressClick) { _tlSuppressClick = false; return; } toggleTimelineLane(app.id); }, // 방금 끈 사각형의 끝 클릭은 넘긴다
  }, [h('span', { class: 'tl-lane-sign', 'aria-hidden': 'true' }, open ? '▾' : '▸'), h('span', { class: 'tl-lane-name' }, app.label || app.id), ...kids]);
}
// 그 레인에 지금 떠 있는 화면 이름 — 단계 뒤 근거(lanes)가 있으면 그것, 없으면 마지막으로 누른 뒤의 화면. 모르면 null.
function laneScreenNow(appId, steps, screens, evidence) {
  for (const s of [...steps].sort((a, b) => b.n - a.n)) {
    const shown = evidence?.lanes?.[s.n]?.[appId];
    if (shown) return timelineScreenName(screens, { app: appId, screen: shown }) || shown;
    if (s.app === appId) return screenNameAfterStep(screens, s, evidence) || timelineScreenName(screens, s) || null;
  }
  return null;
}
function renderTimelineThinLane(app, steps, screens, bubbles, historic, evidence) {
  const mine = steps.filter((s) => s.app === app.id);
  const now = steps.length > 0 && steps[steps.length - 1].app === app.id;
  const appOfStep = new Map(steps.map((s) => [s.n, s.app]));
  const bubs = bubbles.filter((b) => ((b.targets ?? [])[0]?.app ?? appOfStep.get(b.step)) === app.id);
  const count = (kind) => bubs.filter((b) => kindOf(b) === kind).length;
  const marks = mine.flatMap((s) => evidence?.marks?.[s.n] ?? []);
  // 펼쳐서 고른 뒤 접으면 말풍선 창이 붙을 자리가 사라진다 — 이 줄이 대신한다.
  const picked = state.sel.filter((t) => t.app === app.id && tlKey(t)).at(-1);
  const screen = laneScreenNow(app.id, steps, screens, evidence) ?? '아직 안 걸음';
  return h('div', {
    class: 'tl-lane tl-lane-thin' + (historic ? ' tl-lane-historic' : ' tl-lane-live'),
    'data-testid-timeline-row': app.id + (historic ? ':history' : ':live'),
    'data-lane-app': app.id,
  }, [timelineLaneToggle(app, false, {
    title: '누르면 이 칸이 걸어온 화면을 펼쳐요',
    'data-lane-now': now ? '1' : undefined,
    'data-tl-key': picked ? tlKey(picked) : undefined, 'data-tl-sel': picked ? '1' : undefined,
  }, [
    h('span', { class: 'tl-thin-screen', 'data-testid-tl-thin-screen': app.id }, screen),
    now ? h('span', { class: 'tl-thin-now' }, '지금') : null,
    marks.length ? h('span', { class: 'tl-alert-dot', role: 'img', 'aria-label': '확인 필요', title: marks.join('\n') }) : null,
    ...[['wrong', '틀림 '], ['change', '바꿀 곳 '], ['tool', '도구 ']].map(([kind, label]) => (count(kind) ? h('span', { class: 'tl-box-bubble-badge ' + kind, 'data-kind': kind }, label + count(kind)) : null)),
    h('span', { class: 'tl-thin-steps', 'data-testid-tl-thin-steps': String(mine.length) }, mine.length + '걸음'),
  ].filter(Boolean))]);
}
function renderTimelineLane(app, lanes, steps, screens, bubbles, historic, evidence) {
  if (!lanesWrap()) return renderTimelineBoxLane(app, lanes, steps, screens, bubbles, historic, evidence);
  if (!openTimelineLanes().has(app.id)) return renderTimelineThinLane(app, steps, screens, bubbles, historic, evidence);
  const lane = renderTimelineBoxLane(app, lanes, steps, screens, bubbles, historic, evidence);
  lane.querySelector('.tl-lane-label').replaceChildren(timelineLaneToggle(app, true, { title: '누르면 한 줄로 접어요' }, []));
  return lane;
}

// M2-1217-AO: 동작 없는 박스의 한 줄 — 누른 칩은 없고 "몇 번 단계(어느 레인) 뒤에 바뀜"만.
//   번호는 .tl-box-step-n 이 아닌 따로 둔다 — 같은 단계 번호가 누른 칩과 두 번 세지지 않게.
function renderPassiveRow(appId, grp) {
  const by = typeof laneLabel === 'function' ? laneLabel(grp.by) : grp.by;
  const kind = grp.first ? 'first' : 'change';
  return h('div', {
    class: 'tl-box-passive-row', 'data-testid-tl-passive-step': appId + ':' + grp.at, 'data-passive-kind': kind,
    title: grp.first ? by + ' 단계 ' + grp.at + ' 뒤에 이 화면이 떠 있었어요 (이 레인은 누르지 않음)' : by + ' 단계 ' + grp.at + ' 뒤에 이 화면으로 바뀌었어요 (이 레인은 누르지 않음)',
  }, [
    h('span', { class: 'tl-box-passive-n' }, String(grp.at)),
    h('span', { class: 'tl-box-passive-by' }, grp.first ? by + ' 누른 뒤 떠 있던 화면' : by + ' 누른 뒤 바뀜'),
  ]);
}

// v-lite R1 timeline helpers — 아래 renderMap_frozen() 은 scenario/map 시대 코드 (코드 유지 · 호출 안 함).

// M0-1206-E §[REQ 1]: 미해결 경로는 ID 토큰(order_… · 긴 영숫자 · 전화번호 자릿수)을 지운 짧은 경로로.
//   예: `/checkout/order_01M94XYZABC` → `/checkout/…`. 칩/툴팁에 raw ID · 전화번호 금지.
function shortenScreenPath(raw) {
  if (!raw || typeof raw !== 'string') return raw || '—';
  if (!raw.startsWith('/')) return raw;
  const parts = raw.split('/').filter(Boolean);
  const kept = [];
  let dropped = 0;
  for (const p of parts) {
    const isIdToken = /^(order|cart|payment|customer|checkout_session|session|trans|tender|register)_[A-Za-z0-9]{4,}$/i.test(p)
      || /^[A-Z0-9]{10,}$/.test(p)
      || /^[a-z0-9]{12,}$/.test(p)
      || /^\d{4,}$/.test(p);
    if (isIdToken) { dropped += 1; continue; }
    kept.push(p);
  }
  if (dropped === 0) return raw;
  return '/' + kept.join('/') + (kept.length > 0 ? '/…' : '…');
}

// paths[] 한 항목의 매칭 규칙 (M0-1211-A):
//   'x/*'  = x 아래 하위 경로만
//   'x/'   = 정확히 같을 때만 ('/' 가 모든 경로를 삼키지 않게)
//   'x'    = 같거나 x/ 아래 (조각 단위 — '/sell' 은 '/sellers' 와 다름)
function _pathBase(p) {
  return p.endsWith('/*') ? p.slice(0, -1) : p;
}
function _pathMatches(p, path) {
  const base = _pathBase(p);
  if (p.endsWith('/*')) return path.length > base.length && path.startsWith(base);
  return path === p || (!p.endsWith('/') && path.startsWith(p + '/'));
}

// 화면 screen object 를 반환. 없으면 null.
//   1. screen.id 직접 매칭
//   2. testid → actions / non_action_testids 로 화면 판별 (CD 처럼 URL 고정인 앱)
//   3. paths[] 매칭 — 가장 긴 것 우선 (M0-1207-S · M0-1211-A: 규칙은 _pathMatches)
function _resolveScreenObj(screens, step) {
  if (!step) return null;
  if (step.screen) {
    const exact = screens.find((x) => x.app === step.app && x.id === step.screen);
    if (exact) return exact;
  }
  if (step.testid) {
    for (const s of screens) {
      if (s.app !== step.app) continue;
      if ((s.non_action_testids || []).includes(step.testid)) return s;
      const walk = (acts) => {
        for (const a of acts) {
          if ((a.testids || []).includes(step.testid)) return true;
          if (Array.isArray(a.children) && walk(a.children)) return true;
        }
        return false;
      };
      if (walk(Array.isArray(s.actions) ? s.actions : [])) return s;
    }
  }
  if (step.screen && step.screen.startsWith('/')) {
    const path = step.screen.split(/[?#]/)[0];
    let best = null, bestLen = 0;
    for (const s of screens) {
      if (s.app !== step.app) continue;
      for (const p of (s.paths || [])) {
        if (typeof p === 'string' && _pathMatches(p, path) && _pathBase(p).length > bestLen) {
          best = s;
          bestLen = _pathBase(p).length;
        }
      }
    }
    if (best) return best;
  }
  return null;
}

// 이 단계를 누른 뒤 넘어간 화면 이름. 안 넘어갔으면 null.
//   한 주소를 여러 화면이 같이 쓰기도 해서, 지도가 이 버튼의 도착 화면(goes_to)을 알면 그것을 믿는다.
function screenNameAfterStep(screens, step, evidence) {
  const path = step && evidence.screens?.[step.n]?.[step.app];
  if (!path || path === step.path) return null;
  const byPath = _resolveScreenObj(screens, { app: step.app, screen: path });
  if (!byPath) return screenNameByPath(step.app, path); // 지도에도 설정에도 없는 주소로는 이름을 지어내지 않는다
  const goesTo = findActionForStep(screens, step)?.action.goes_to;
  const s = screens.find((x) => x.id === goesTo) ?? byPath;
  return s.name || s.id;
}

// 설정 apps[].screen_names [{ path, name }] 의 이름 — 지도가 없거나 지도에 없는 주소용 (M2-1219-AW). 없으면 null.
//   주소 그대로일 때만 맞고, 끝이 '/*' 면 그 아래 전부. 여럿이면 가장 긴 것 — 모르는 화면에 윗 주소의 이름을 붙이지 않는다.
function screenNameByPath(appId, screen) {
  const path = String(screen ?? '').split(/[?#]/)[0].replace(/(.)\/$/, '$1');
  const rules = state.config?.apps?.find((a) => a.id === appId)?.screen_names ?? [];
  return rules.filter((r) => path === r.path || (r.path.endsWith('/*') && _pathMatches(r.path, path)))
    .sort((a, b) => _pathBase(b.path).length - _pathBase(a.path).length)[0]?.name ?? null;
}

// 화면 id → YAML name 조회.
//   M0-1211-A: 모르는 경로는 원문을 그대로 보여준다 (R075 의 주소 줄임을 대체).
function timelineScreenName(screens, step) {
  if (!step || (!step.screen && !step.testid)) return null;
  const s = _resolveScreenObj(screens, step);
  if (s) return s.name || s.id;
  if (!step.screen) return null;
  const named = screenNameByPath(step.app, step.screen);
  if (named) return named;
  if (step.screen.startsWith('/')) return '알 수 없는 화면 (' + step.screen + ')';
  return '이름 없는 화면 (' + shortenScreenPath(step.screen) + ')';
}

// M0-1206-E §[REQ 1]: testid → 자연어. 단, 숫자패드 digit testid(key-0 ~ key-9)는 숫자 노출 금지.
function timelineHumanizeTestid(tid) {
  if (!tid) return '';
  if (/^key-\d$/.test(tid)) return '숫자 키';
  return tid.replace(/[-_]/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2');
}

// testid 로 액션/그룹 찾기 — {action, screen, group?} 반환. 없으면 null.
//   M3-1212-B: step.mapTestid(지도에 있는 가장 가까운 조상 testid) 가 있으면 그것으로 찾는다.
function findActionForStep(screens, step) {
  const testid = step?.mapTestid || step?.testid;
  if (!testid) return null;
  for (const s of screens) {
    if (s.app !== step.app) continue;
    const walk = (acts) => {
      for (const a of acts) {
        const tids = Array.isArray(a.testids) ? a.testids : [];
        if (tids.includes(testid)) return a;
        if (Array.isArray(a.children)) {
          const r = walk(a.children);
          if (r) return r;
        }
      }
      return null;
    };
    const act = walk(Array.isArray(s.actions) ? s.actions : []);
    if (!act) continue;
    const groups = Array.isArray(s.action_groups) ? s.action_groups : [];
    const group = groups.find((g) => Array.isArray(g.members) && g.members.includes(act.id));
    return { action: act, screen: s, group };
  }
  return null;
}

// 버튼 라벨 조회 — testid 매칭 액션의 label. 없으면 null (미매핑).
function timelineActionLabel(screens, step) {
  const hit = findActionForStep(screens, step);
  if (!hit) return null;
  return hit.action.label || hit.action.id || null;
}

// 숫자패드 그룹인지? (모든 멤버 액션의 label 이 단일 숫자 '0'~'9' 범위)
function isNumpadGroup(group, screen) {
  if (!group || !Array.isArray(group.members) || group.members.length < 2) return false;
  const actionById = new Map();
  const walk = (acts) => {
    for (const a of acts) {
      if (a.id) actionById.set(a.id, a);
      if (Array.isArray(a.children)) walk(a.children);
    }
  };
  walk(Array.isArray(screen.actions) ? screen.actions : []);
  for (const mid of group.members) {
    const act = actionById.get(mid);
    if (!act) return false;
    if (!/^[0-9]$/.test(String(act.label ?? '').trim())) return false;
  }
  return true;
}

function timelineHasBubbleForStep(bubbles, n) {
  return Array.isArray(bubbles) && bubbles.some((b) => b.step === n);
}

function renderTimelineChip(step, screens, bubbles, historic) {
  const screenName = timelineScreenName(screens, step) || '—';
  const hit = findActionForStep(screens, step);
  const btnLabel = hit ? (hit.action.label || hit.action.id) : null;
  const isUnmapped = !btnLabel;
  // M0-1206-E §[REQ 1]: 숫자패드 단일 입력도 digit 값을 가리고 그룹 이름(또는 '숫자 키')으로.
  let displayBtn;
  if (isUnmapped) {
    displayBtn = '(미매핑: ' + timelineHumanizeTestid(step.testid || '?') + ')';
  } else if (hit && hit.group && isNumpadGroup(hit.group, hit.screen)) {
    displayBtn = hit.group.name || '숫자 키';
  } else {
    displayBtn = btnLabel;
  }
  const hasBub = timelineHasBubbleForStep(bubbles, step.n);
  return h('div', {
    class: 'timeline-chip'
      + (isUnmapped ? ' timeline-chip-unmapped' : ' timeline-chip-mapped')
      + (historic ? ' timeline-chip-historic' : ''),
    'data-testid-timeline-chip': step.app + ':' + step.n,
    'data-step-n': String(step.n),
    'data-step-app': step.app,
    'data-step-screen': step.screen || '',
    'data-mapped': isUnmapped ? '0' : '1',
    'data-historic': historic ? '1' : '0',
    title: '#' + step.n + ' · ' + screenName + ' · ' + displayBtn,
  }, [
    h('span', { class: 'timeline-chip-n' }, String(step.n)),
    h('span', { class: 'timeline-chip-sep' }, '·'),
    h('span', { class: 'timeline-chip-screen' }, screenName),
    h('span', { class: 'timeline-chip-sep' }, '·'),
    h('span', { class: 'timeline-chip-btn' }, displayBtn),
    hasBub ? h('span', { class: 'timeline-chip-bubble', 'data-testid-timeline-bubble': String(step.n), title: '말풍선' }, '💬') : null,
  ]);
}

// M0-1206-E §[REQ 2] · R065: 같은 화면 연속 숫자패드 입력을 묶음 칩 하나로 — 자릿수만 표시.
function renderTimelineNumpadBatch(batchSteps, screenName, group, bubbles, historic) {
  const ns = batchSteps.map((s) => s.n);
  const rng = ns.length === 1 ? String(ns[0]) : (Math.min(...ns) + '~' + Math.max(...ns));
  const digits = batchSteps.length;
  const btnText = (group?.name || '숫자 키') + ' (' + digits + '자리)';
  const hasBub = batchSteps.some((s) => timelineHasBubbleForStep(bubbles, s.n));
  const firstApp = batchSteps[0].app;
  return h('div', {
    class: 'timeline-chip timeline-chip-mapped timeline-chip-numpad-batch'
      + (historic ? ' timeline-chip-historic' : ''),
    'data-testid-timeline-chip-batch': firstApp + ':' + ns.join(','),
    'data-step-range': rng,
    'data-step-app': firstApp,
    'data-mapped': '1',
    'data-historic': historic ? '1' : '0',
    'data-batch-kind': 'numpad',
    title: '#' + rng + ' · ' + screenName + ' · ' + btnText,
  }, [
    h('span', { class: 'timeline-chip-n' }, rng),
    h('span', { class: 'timeline-chip-sep' }, '·'),
    h('span', { class: 'timeline-chip-screen' }, screenName),
    h('span', { class: 'timeline-chip-sep' }, '·'),
    h('span', { class: 'timeline-chip-btn' }, btnText),
    hasBub ? h('span', { class: 'timeline-chip-bubble', title: '말풍선' }, '💬') : null,
  ]);
}

function renderTimelineRow(label, laneApp, steps, screens, bubbles, historic) {
  const rowSteps = (Array.isArray(steps) ? steps : []).filter((s) => s && s.app === laneApp);
  // M0-1206-E §[REQ 2]: 같은 화면 · 같은 숫자패드 그룹 연속 입력을 묶음 칩으로.
  const chips = [];
  let batch = null;
  for (const s of rowSteps) {
    const hit = findActionForStep(screens, s);
    const inNumpad = hit && hit.group && isNumpadGroup(hit.group, hit.screen);
    if (inNumpad) {
      const key = s.screen + ':' + hit.group.id;
      if (batch && batch.key === key) {
        batch.steps.push(s);
        continue;
      }
      if (batch) {
        chips.push(renderTimelineNumpadBatch(
          batch.steps,
          timelineScreenName(screens, batch.steps[0]) || '—',
          batch.group, bubbles, historic));
      }
      batch = { key, steps: [s], group: hit.group };
    } else {
      if (batch) {
        chips.push(renderTimelineNumpadBatch(
          batch.steps,
          timelineScreenName(screens, batch.steps[0]) || '—',
          batch.group, bubbles, historic));
        batch = null;
      }
      chips.push(renderTimelineChip(s, screens, bubbles, historic));
    }
  }
  if (batch) {
    chips.push(renderTimelineNumpadBatch(
      batch.steps,
      timelineScreenName(screens, batch.steps[0]) || '—',
      batch.group, bubbles, historic));
  }
  return h('div', {
    class: 'timeline-row' + (historic ? ' timeline-row-historic' : ' timeline-row-live'),
    'data-testid-timeline-row': laneApp + (historic ? ':history' : ':live'),
    'data-lane-app': laneApp,
  }, [
    h('div', { class: 'timeline-row-label' }, label),
    h('div', {
      class: 'timeline-row-chips',
      'data-testid-timeline-chips': laneApp + (historic ? ':history' : ':live'),
    }, chips.length === 0 ? [h('div', { class: 'timeline-row-empty' }, '—')] : chips),
  ]);
}

// M3-1212-B: 타임라인은 높이가 고정이고 카드마다 자체 스크롤 (레인째 스크롤하면 다른 카드의 머리가 잘린다 · M3-1212-F). render() 가 DOM 을 새로 만드므로
//   스크롤 위치를 되돌리고, 단계가 늘었을 때만 최신 단계로 내린다 (페이지 스크롤은 안 건드림).
let _timelineStepCount = 0;
function captureTimelineScroll() {
  const saved = {};
  document.querySelectorAll('.tl-lane').forEach((el) => {
    const boxes = el.querySelector('.tl-boxes');
    if (boxes) saved[el.dataset.laneApp] = { left: boxes.scrollLeft, tops: [...boxes.querySelectorAll('.tl-box-rows')].map((r) => r.scrollTop) };
  });
  return saved;
}
function restoreTimelineScroll(saved) {
  const added = state.steps.length > _timelineStepCount;
  _timelineStepCount = state.steps.length;
  const lastApp = state.steps[state.steps.length - 1]?.app;
  document.querySelectorAll('.tl-lane').forEach((el) => {
    const boxes = el.querySelector('.tl-boxes');
    if (!boxes) return;
    const rows = [...boxes.querySelectorAll('.tl-box-rows')];
    const { left = 0, tops = [] } = saved[el.dataset.laneApp] ?? {};
    rows.forEach((r, i) => { r.scrollTop = tops[i] ?? 0; });
    boxes.scrollLeft = left;
    if (added && el.dataset.laneApp === lastApp) {
      const last = rows[rows.length - 1];
      if (last) last.scrollTop = last.scrollHeight;
      boxes.scrollLeft = boxes.scrollWidth;
    }
  });
}

// 흐름 글 요약 한 줄 — 모든 레인이 지나온 화면을 걸은 순서대로 + 마지막 합계.
//   누르지 않고 지나간 화면은 말풍선을 단 것만 안다 (타임라인의 "화면 표시" 상자와 같다).
function flowText(steps, screens, evidence, bubbles = []) {
  const names = [];
  for (const s of steps) {
    names.push(timelineScreenName(screens, s), screenNameAfterStep(screens, s, evidence));
    for (const b of bubbles) {
      const shown = b.step === s.n && screens.find((x) => x.id === b.screen_id)?.name;
      if (shown && !names.includes(shown)) names.push(shown);
    }
  }
  return steps.length ? flowSummary({ screens: names, values: evidence.values ?? {}, steps, spec: state.expectedCandidates }) : '';
}
function renderFlowLine(steps, screens, evidence, bubbles) {
  const text = flowText(steps, screens, evidence, bubbles);
  return h('div', { class: 'tl-flow', 'data-testid-tl-flow': '1', title: text }, text);
}

function renderTimeline() {
  const screens = Array.isArray(state.actionMap?.screens) ? state.actionMap.screens : [];

  // v-lite §1 "testMode:'free' 고정" — ctx 조립부에서 자유 상수화.
  state.testMode = 'free';

  // A4 헌장: 코어는 앱 id 를 몰라야 한다. 레인 순서·라벨은 매니페스트(selected_lanes)에서.
  //   `selectedApps()` 는 state.js 가 state.appIds 로 필터한 app 객체 배열을 반환한다.
  const lanes = (typeof selectedApps === 'function') ? selectedApps() : [];

  const title = h('span', { class: 'map-title timeline-title' }, '타임라인');

  // M0-1207-A: 승인 대기 상태 — 마지막 history 항목에서 칩/말풍선 뽑아 화면에.
  const { pending: isPending, steps: displaySteps, bubbles: walkBubs, evidence } = currentWalk();
  // M0-1207-R: 미보냄 말풍선 수 (확인창 뱃지용).
  const unsentCount = walkBubs.filter((b) => isJudged(b) && !b.sent).length;

  // M3-1212-E: 걷는 중이든 끝낸 뒤든 같은 종료 버튼 3개.
  const headRightBtns = renderEndButtons();

  const collapseBtn = h('button', {
    class: 'map-collapse',
    'data-testid-map-collapse': state.mapOpen ? 'collapse' : 'expand',
    'aria-expanded': String(state.mapOpen),
    onClick: () => { state.mapOpen = !state.mapOpen; render(); },
  }, state.mapOpen ? '⌃ 접기' : '⌄ 펼치기');

  const bubbleBtns = [
    h('button', {
      class: 'bubble-toggle' + (state.bubblesVisible ? ' on' : ''),
      'data-testid-bubble-toggle': state.bubblesVisible ? 'on' : 'off',
      'aria-pressed': String(state.bubblesVisible),
      title: '화면의 말풍선 표식과 목록을 보이거나 숨겨요 (말풍선은 지워지지 않아요)',
      onClick: () => setBubblesVisible(!state.bubblesVisible),
    }, state.bubblesVisible ? '말풍선 켜짐' : '말풍선 꺼짐'),
    h('button', { class: 'bubble-toggle', 'data-testid-sent-bubbles-open': '1', onClick: () => openSentBubbles() }, '보낸 말풍선'),
    h('button', { class: 'bubble-toggle', 'data-testid-path-list-open': '1', onClick: () => openPathList() }, '경로 목록'),
    ...partNodes('timelineHead'),
  ];
  // 요약은 머리줄 빈 자리에 — 줄을 더하면 프레임이 아래로 밀린다.
  const headLeft = h('div', { class: 'map-head-left timeline-head-left' }, [title]);
  const head = h('div', { class: 'map-head timeline-head' }, [
    headLeft,
    renderFlowLine(displaySteps, Array.isArray(state.actionMap?.screens) ? state.actionMap.screens : [], evidence, walkBubs),
    h('div', { class: 'map-head-right timeline-head-right' }, [...bubbleBtns, ...headRightBtns, collapseBtn]),
  ]);

  if (!state.mapOpen) {
    const summary = isPending
      ? '승인 대기 · 단계 ' + displaySteps.length + '개'
      : '단계 ' + state.steps.length + ' 개 걸음';
    return h('section', { class: 'map-wrap timeline-wrap', 'aria-label': '타임라인 · 접힘' }, [
      head,
      h('div', { class: 'map-collapsed-line timeline-collapsed-line', 'data-testid-timeline-summary': 'summary' }, summary),
    ]);
  }

  // M0-1207-A: 승인 대기 상태 → 마지막 history 칩을 그 자리에 (gray 톤).
  //   기록 중 상태 → 현재 steps 칩.
  const displayBubs = state.bubblesVisible ? walkBubs : [];
  const isHistoric = isPending;

  const sendStateEl = renderSendStateBar();
  const rows = h('div', {
    class: 'timeline-rows' + (isPending ? ' timeline-rows-pending' : ' timeline-rows-live'),
    'data-testid-timeline-live': isPending ? undefined : '1',
    'data-testid-timeline-history': isPending ? '1' : undefined,
    'data-bubble-block': isPending ? (unsentCount > 0 ? '1' : '0') : undefined,
    onPointerDown: onTimelinePointerDown,
  }, [
    sendStateEl,
    ...lanes.map((app) =>
      renderTimelineLane(app, lanes, displaySteps, screens, displayBubs, isHistoric, evidence)
    ),
  ].filter(Boolean));

  const section = h('section', {
    class: 'map-wrap timeline-wrap',
    'aria-label': '타임라인 · 펼침',
    'data-testid-timeline-wrap': '1',
  }, [head, renderEndNote(), rows, renderTimelineSelHint()].filter(Boolean));
  const pathToast = renderPathToast();
  // M0-1207-P §B: 확인 패널 (open 일 때만).
  const approvalPanel = typeof renderApprovalPanel === 'function' ? renderApprovalPanel() : null;
  // M0-1207-R: 미보냄 확인창.
  const unsentConfirm = typeof renderUnsentConfirmModal === 'function' ? renderUnsentConfirmModal() : null;
  if (!pathToast && !approvalPanel && !unsentConfirm) return section;
  return h('div', { class: 'timeline-wrap-with-modal' }, [section, pathToast, approvalPanel, unsentConfirm].filter(Boolean));
}

// v-lite §1-A · 동결 코드 (삭제 금지 · 호출 안 함). 이름만 renderMap_frozen 으로 분리.
function renderMap_frozen() {
  const curPath = state.paths.find((p) => p.id === state.pathId) ?? state.paths[0] ?? { id: '—', title: '경로 없음', cells: [] };
  const curPathStatus = state.pathStatuses[curPath.id] ?? '미확인';

  // V-2 (M3-1202-F) · R4 R068/R069: TEST TYPE 토글 — 전환 전 진행 중 경로 확인.
  function requestModeSwitch(nextMode) {
    if (nextMode === state.testMode) return;
    if (state.steps.length > 0) {
      state.switchDialog = { intent: 'mode', pending: { testMode: nextMode } };
      render();
    } else {
      state.testMode = nextMode;
      render();
    }
  }
  const testModeSeg = h('div', { class: 'map-seg', role: 'group', 'aria-label': 'TEST TYPE' }, [
    h('button', {
      'data-testid-test-mode': 'free',
      class: state.testMode === 'free' ? 'on' : '',
      onClick: () => requestModeSwitch('free'),
    }, '자유'),
    h('button', {
      'data-testid-test-mode': 'scenario',
      class: state.testMode === 'scenario' ? 'on' : '',
      onClick: () => requestModeSwitch('scenario'),
    }, '시나리오'),
  ]);

  // R058/R069: 자유 모드에서 드롭박스 비활성 + "자유 테스트 중" 표시.
  const pathDisabled = state.testMode === 'free';
  const pathPicker = h('div', { style: 'position:relative' }, [
    pathDisabled
      ? h('div', {
          class: 'path-free-indicator',
          'data-testid-path-free': '1',
        }, '자유 테스트 중')
      : h('button', {
          class: 'path-toggle' + (state.pathOpen ? ' open' : ''),
          id: 'btn-path-toggle', 'aria-expanded': String(state.pathOpen),
          'data-testid-path-toggle': 'map-path-toggle',
          style: 'min-height:30px;padding:3px 10px',
          onClick: () => { state.pathOpen = !state.pathOpen; render(); },
        }, [
          h('span', { class: 'path-id' }, curPath.id),
          h('span', { class: 'path-title' }, curPath.title || ''),
          h('span', { class: badgeClass(curPathStatus) + ' path-status' }, curPathStatus),
          h('span', { class: 'path-caret' }, '▾'),
        ]),
    !pathDisabled && state.pathOpen ? renderPathPopover() : null,
  ]);

  const collapseBtn = h('button', {
    class: 'map-collapse',
    'data-testid-map-collapse': state.mapOpen ? 'collapse' : 'expand',
    'aria-expanded': String(state.mapOpen),
    onClick: () => { state.mapOpen = !state.mapOpen; render(); },
  }, state.mapOpen ? '⌃ 접기' : '⌄ 펼치기');

  const pathSection = h('div', { style: 'display:flex;flex-direction:column;gap:4px;align-items:flex-start' }, [
    testModeSeg,
    pathPicker,
  ]);

  // R060: [선택된 액션만 / 전체] 토글.
  const viewSeg = h('div', { class: 'map-seg', role: 'group', 'aria-label': '보기 모드', 'data-testid-map-view-seg': '1' }, [
    h('button', {
      class: state.showSelectedOnly ? 'on' : '',
      'data-testid-map-view': 'selected',
      onClick: () => { saveShowSelectedOnly(true); render(); },
    }, '선택된 액션만'),
    h('button', {
      class: !state.showSelectedOnly ? 'on' : '',
      'data-testid-map-view': 'all',
      onClick: () => { saveShowSelectedOnly(false); render(); },
    }, '전체'),
  ]);

  // R4 R067 / R-γ2: [경로 종료] — 시나리오 모드면 레퍼런스 저장, 자유 모드면 일치 비교.
  const endPathBtn = h('button', {
    class: 'map-end-path-btn' + (state.steps.length === 0 ? ' disabled' : ''),
    'data-testid-end-path': 'end-path-btn',
    disabled: state.steps.length === 0,
    title: state.steps.length === 0 ? '걸은 단계가 없어요' : '지금 경로를 종료하고 승인을 활성화해요',
    onClick: () => {
      if (state.steps.length === 0) return;
      if (state.testMode === 'scenario') {
        // M0-1205-B: 시나리오 ref 저장 시에도 비-액션 제외.
        const nonActionKeys = buildNonActionKeys();
        saveScenarioRef(state.pathId, buildWalkFingerprint(state.steps, nonActionKeys));
        endPath({ save: true, savedAs: '미승인' });
      } else {
        const snapshot = state.steps.slice();
        endPath({ save: true, savedAs: '미승인' });
        // M0-1205-B: 승인 파일 우선 · 비-액션 제외.
        const nonActionKeys = buildNonActionKeys();
        const match = findScenarioMatch(snapshot, state.paths, nonActionKeys);
        if (match) {
          state.scenarioMatchDialog = { pathId: match.id, pathTitle: match.title };
          render();
        } else if (hasNoRef(state.paths)) {
          // M0-1205-B: 비교 기준이 아예 없으면 힌트.
          state.scenarioNoRefHint = true;
          if (state._noRefHintTimer) clearTimeout(state._noRefHintTimer);
          state._noRefHintTimer = setTimeout(() => {
            state.scenarioNoRefHint = false;
            state._noRefHintTimer = null;
            render();
          }, 8000);
          render();
        }
      }
    },
  }, '경로 종료');

  const head = h('div', { class: 'map-head' }, [
    h('div', { class: 'map-head-left' }, [
      h('span', { class: 'map-title' }, 'TEST TYPE(테스트 유형)'),
      pathSection,
      viewSeg,
    ]),
    h('div', { class: 'map-head-right' }, [endPathBtn, collapseBtn]),
  ]);

  const screens = Array.isArray(state.actionMap?.screens) ? state.actionMap.screens : [];

  if (!state.mapOpen) {
    const summaryLine = screens.map((s) => s.number + ' ' + (s.name || s.id)).join(' · ');
    return h('section', { class: 'map-wrap', 'aria-label': '시나리오 · 접힘' }, [
      head,
      h('div', { class: 'map-collapsed-line', 'data-testid-map-summary': 'summary' }, summaryLine || '지도 데이터 없음'),
    ]);
  }

  if (screens.length === 0) {
    return h('section', { class: 'map-wrap', 'aria-label': '시나리오 · 펼침' }, [
      head,
      h('div', { class: 'map-empty', 'data-testid-map-empty': 'empty' },
        '지도 데이터 없음 — build/action-map.json 이 비었거나 서버가 action_map 을 안 내려줌'),
    ]);
  }

  const screenById = new Map(screens.map((s) => [s.id, s]));

  // R-β2 · M1-1203-T: step → 액션 매핑 (초록/○) + 미매핑 모음 (빨강).
  //   scenario expected set 은 fixture 에 action id 가 아직 없다 — 이번 라운드는 null 로 두고
  //   (REQ 2 끝: "변환기는 다음 라운드 R-δ") 노랑 하이라이트는 scenario fixture 가 변환된 다음부터.
  const classified = classifySteps(state.steps, state.actionMap);
  const ctx = {
    byActionId: classified.byActionId,
    testMode: state.testMode,
    expectedSet: null, // R-δ 에서 scenario 변환 후 채움
    showSelectedOnly: state.showSelectedOnly, // R060
  };

  // R-β3 · M1-1203-U · 결정 6: 가로 흐름 배치.
  // M3-1203-W: 열(column) = 시작 화면에서의 흐름 단계. 같은 단계 갈래는 **같은 열에 위아래로** 쌓음.
  //   주 흐름(main_flow) 은 맨 위 줄에 한 줄로. 선언 없으면 레인별 BFS 선형 경로로 떨어진다.
  //   박스 사이 화살표 = 실제 main_flow goes_to 연결만 (옆 박스마다 붙이지 않음).
  //   레인 간 연동 = SVG 점선 (drawCrossLaneSVG).
  const laneOrder = [];
  const laneScreens = new Map();
  for (const s of screens) {
    const lane = s.app || 'etc';
    if (!laneScreens.has(lane)) { laneScreens.set(lane, []); laneOrder.push(lane); }
    laneScreens.get(lane).push(s);
  }

  // 같은 레인 안 goes_to 수집기 (children 재귀 포함).
  function sameLaneGoesTo(screen, idToScreen) {
    const out = new Set();
    const walk = (act) => {
      if (act.goes_to && idToScreen.has(act.goes_to) && act.goes_to !== screen.id) out.add(act.goes_to);
      for (const g of act.goes_to_any || []) if (idToScreen.has(g) && g !== screen.id) out.add(g);
      for (const c of act.children || []) walk(c);
    };
    for (const a of screen.actions || []) walk(a);
    return [...out];
  }

  // 선언 없을 때의 fallback main flow: 선언 순서 첫 화면에서 goes_to 따라가는 선형 경로.
  function fallbackMainFlow(laneList) {
    if (laneList.length === 0) return [];
    const idToScreen = new Map(laneList.map((s) => [s.id, s]));
    const incoming = new Set();
    for (const s of laneList) for (const t of sameLaneGoesTo(s, idToScreen)) incoming.add(t);
    const root = laneList.find((s) => !incoming.has(s.id)) || laneList[0];
    const chain = [root.id];
    const seen = new Set([root.id]);
    let cur = root;
    while (cur) {
      const next = sameLaneGoesTo(cur, idToScreen).find((id) => !seen.has(id));
      if (!next) break;
      chain.push(next);
      seen.add(next);
      cur = idToScreen.get(next);
    }
    return chain;
  }

  // 레인별 열 배정: main_flow 화면은 순서대로 col 0..N-1,
  //   나머지는 (같은 레인 안) 가장 깊은 부모의 col + 1 로 전파.
  //   부모 없는 고아는 maxCol + 1 부터 하나씩 새 열로 떨어뜨림.
  function assignColumns(laneList, mainFlowIds) {
    const idToScreen = new Map(laneList.map((s) => [s.id, s]));
    const col = new Map();
    const inLane = new Set(laneList.map((s) => s.id));
    const mainFiltered = (mainFlowIds || []).filter((id) => inLane.has(id));
    mainFiltered.forEach((id, idx) => col.set(id, idx));

    let changed = true;
    let safety = laneList.length * laneList.length + 5;
    while (changed && safety-- > 0) {
      changed = false;
      for (const s of laneList) {
        if (col.has(s.id)) continue;
        let deepest = -1;
        for (const p of laneList) {
          if (p.id === s.id) continue;
          if (sameLaneGoesTo(p, idToScreen).includes(s.id) && col.has(p.id)) {
            deepest = Math.max(deepest, col.get(p.id) + 1);
          }
        }
        if (deepest >= 0) { col.set(s.id, deepest); changed = true; }
      }
    }
    let maxCol = 0;
    for (const v of col.values()) maxCol = Math.max(maxCol, v);
    for (const s of laneList) {
      if (!col.has(s.id)) { maxCol += 1; col.set(s.id, maxCol); }
    }
    return col;
  }

  // 레인 간 goes_to(연동) 집합 — 점선 화살표용(crossBadge + SVG).
  const laneOf = new Map(screens.map((s) => [s.id, s.app]));
  function hasCrossLaneTarget(screen) {
    for (const a of screen.actions || []) {
      const walk = (act) => {
        if (act.goes_to && laneOf.get(act.goes_to) && laneOf.get(act.goes_to) !== screen.app) return true;
        for (const g of act.goes_to_any || []) if (laneOf.get(g) && laneOf.get(g) !== screen.app) return true;
        for (const c of act.children || []) if (walk(c)) return true;
        return false;
      };
      if (walk(a)) return true;
    }
    return false;
  }

  const mainFlowsDecl = (state.actionMap && typeof state.actionMap.main_flows === 'object') ? state.actionMap.main_flows : null;

  const lanes = laneOrder.map((lane) => {
    const laneList = laneScreens.get(lane) || [];
    const label = lane === 'etc' ? '기타' : laneLabel(lane);
    const idToScreen = new Map(laneList.map((s) => [s.id, s]));
    const declared = mainFlowsDecl?.[lane];
    const mainFlow = Array.isArray(declared) && declared.length > 0
      ? declared.filter((id) => idToScreen.has(id))
      : fallbackMainFlow(laneList);
    const mainSet = new Set(mainFlow);
    const mainIdx = new Map(mainFlow.map((id, i) => [id, i]));
    const colOf = assignColumns(laneList, mainFlow);

    // 열 → 화면 목록 (주 흐름 먼저, 나머지는 선언 순서).
    const colMap = new Map();
    for (const s of laneList) {
      const c = colOf.get(s.id);
      if (!colMap.has(c)) colMap.set(c, []);
      colMap.get(c).push(s);
    }
    for (const [, list] of colMap) {
      list.sort((a, b) => {
        const aIsMain = mainSet.has(a.id);
        const bIsMain = mainSet.has(b.id);
        if (aIsMain && bIsMain) return mainIdx.get(a.id) - mainIdx.get(b.id);
        if (aIsMain) return -1;
        if (bIsMain) return 1;
        return laneList.indexOf(a) - laneList.indexOf(b);
      });
    }
    const colKeys = [...colMap.keys()].sort((a, b) => a - b);

    const trackChildren = [];
    colKeys.forEach((c, i) => {
      const colScreens = colMap.get(c);
      // R060: showSelectedOnly 시 null 반환 박스 필터링.
      const colBoxes = colScreens.map((s) => renderScreenBox(s, screenById, ctx)).filter(Boolean);
      if (colBoxes.length > 0 || !ctx.showSelectedOnly) {
        trackChildren.push(h('div', {
          class: 'map-col',
          'data-testid-map-col': lane + ':' + c,
          'data-col-index': String(c),
        }, colBoxes));
      }

      if (i < colKeys.length - 1) {
        // 다음 열의 주 흐름 화면이 이번 열의 주 흐름 화면에서 실제 goes_to 로 연결될 때만 → 화살표.
        const nextC = colKeys[i + 1];
        const curMain = colScreens.find((s) => mainSet.has(s.id));
        const nextMain = (colMap.get(nextC) || []).find((s) => mainSet.has(s.id));
        if (curMain && nextMain && sameLaneGoesTo(curMain, idToScreen).includes(nextMain.id)) {
          trackChildren.push(h('div', {
            class: 'map-flow-arrow',
            'data-testid-map-flow-arrow': curMain.number + '→' + nextMain.number,
            'aria-hidden': 'true',
          }, '→'));
        } else {
          // 간격은 유지 (빈 자리) — 주 흐름이 끊긴 지점은 화살표 없이 둔다.
          trackChildren.push(h('div', {
            class: 'map-flow-arrow map-flow-arrow-empty',
            'aria-hidden': 'true',
          }, ''));
        }
      }
    });

    const crossBadge = laneList.some(hasCrossLaneTarget)
      ? h('span', { class: 'map-lane-cross', title: '다른 레인으로 연동 (점선 화살표)' }, ' ⇢')
      : null;
    return h('div', {
      class: 'map-lane map-lane-horizontal',
      'data-testid-map-lane': lane,
      'data-lane-direction': 'horizontal',
    }, [
      h('div', { class: 'map-lane-head' }, [
        h('span', { class: 'map-lane-head-label' }, label),
        h('span', { class: 'map-lane-head-count' }, ' · ' + laneList.length + '개 화면'),
        crossBadge,
      ]),
      // R060: max-height 를 state.mapBodyHeight 인라인으로 적용.
      h('div', { class: 'map-lane-body map-lane-body-horizontal', 'data-testid-map-lane-track': lane, style: 'max-height:' + state.mapBodyHeight + 'px' }, trackChildren),
    ]);
  });

  // 시나리오 모드 "변환 전" 안내 — fixture 가 action id 를 아직 안 가짐.
  const scenarioNotice = (state.testMode === 'scenario')
    ? h('div', {
        class: 'map-scenario-notice',
        'data-testid-map-scenario-notice': 'pre-convert',
      }, '시나리오 모드 — 기존 경로가 액션 id 변환 전 · 노랑 길 표시 없음 (변환기는 R-δ)')
    : null;

  // R066: 미매핑 목록은 카드 스택으로 이관 — 빨간 섹션 폐지.

  // R060: 맵 높이 조절 손잡이 — mousedown → mousemove 로 max-height 조절 · mouseup 에 localStorage 저장.
  const resizeHandle = h('div', {
    class: 'map-resize-handle',
    'data-testid-map-resize': 'handle',
    title: '끌어서 맵 높이 조절',
    onMousedown: (e) => {
      e.preventDefault();
      const startY = e.clientY;
      const startH = state.mapBodyHeight;
      const onMove = (ev) => {
        const newH = Math.max(60, Math.min(2000, startH + ev.clientY - startY));
        document.querySelectorAll('.map-lane-body-horizontal').forEach((el) => {
          el.style.maxHeight = newH + 'px';
        });
      };
      const onUp = (ev) => {
        saveMapBodyHeight(Math.max(60, Math.min(2000, startH + ev.clientY - startY)));
        document.removeEventListener('mousemove', onMove);
        document.removeEventListener('mouseup', onUp);
      };
      document.addEventListener('mousemove', onMove);
      document.addEventListener('mouseup', onUp);
    },
  }, [h('div', { class: 'map-resize-handle-bar' })]);

  // R060: ResizeObserver — CSS resize:vertical 사용자 조절 → localStorage '__map_height__' 저장·복원.
  if (_mapResizeObs) { _mapResizeObs.disconnect(); _mapResizeObs = null; }
  const mapWrapEl = h('section', { class: 'map-wrap', 'aria-label': '시나리오 · 펼침' }, [
    head,
    scenarioNotice,
    h('div', { class: 'map-lanes-wrap', 'data-lanes-wrap': '1' }, [
      h('div', { class: 'map-lanes map-lanes-flow', 'data-testid-map-lanes': 'lanes', 'data-layout': 'horizontal' }, lanes),
      h('svg', { class: 'map-cross-svg', 'data-cross-svg': '1', 'aria-hidden': 'true' }),
    ]),
    resizeHandle,
  ]);
  try { const sh = localStorage.getItem('__map_height__'); if (sh) mapWrapEl.style.height = sh; } catch (_) {}
  requestAnimationFrame(() => {
    if (!mapWrapEl.isConnected) return;
    _mapResizeObs = new ResizeObserver(() => {
      const ht = mapWrapEl.getBoundingClientRect().height;
      if (ht > 0) { try { localStorage.setItem('__map_height__', ht + 'px'); } catch (_) {} }
    });
    _mapResizeObs.observe(mapWrapEl);
  });
  return mapWrapEl;
}

// V-1 (M3-1202-D): 노드 사이 ＋ 가 띄우는 EVENT 선택 메뉴.
//   path.events(중복 제거) 를 그대로 보여 주고 클릭 시 sel 에 kind='insert' 로 추가.
//   자유 입력 아님(spec: machine.js EVENT 목록에서만).
function renderEventPicker(i, pathEvents) {
  const events = Array.isArray(pathEvents) ? pathEvents : [];
  return h('div', {
    class: 'map-insert-menu',
    'data-testid-map-insert-menu': 'menu-' + i,
    onClick: (e) => e.stopPropagation(),
  }, [
    h('div', { class: 'mim-title' }, (i + 1) + '·' + (i + 2) + ' 사이 · EVENT 고르기'),
    events.length === 0
      ? h('div', { class: 'mim-empty' }, '이 경로에 EVENT 가 없다 — paths.json 확인')
      : h('div', { class: 'mim-list' }, events.map((ev) => h('button', {
          class: 'mim-item',
          'data-testid-map-insert-event': 'event-' + ev,
          onClick: () => {
            const tid = 'insert:' + (i + 1);
            const idx = state.sel.findIndex((x) => x.testid === tid);
            if (idx >= 0) state.sel.splice(idx, 1);
            state.sel.push({
              app: 'shell', testid: tid,
              name: (i + 1) + '·' + (i + 2) + ' 사이 · ' + ev,
              kind: 'insert', event: ev,
            });
            state.insertMenuAt = null;
            render();
          },
        }, ev))),
    h('div', { class: 'mim-foot' }, [
      h('button', {
        class: 'mim-close',
        'data-testid-map-insert-close': 'close-' + i,
        onClick: () => { state.insertMenuAt = null; render(); },
      }, '닫기'),
    ]),
  ]);
}

// M0-1207-G: 말풍선 카드 — 썸네일(지칭 부분 노란 테두리) · 단계·화면·버튼 · 원문 · 상태 배지 · [수정][삭제].
function renderBubbleCardSection(displayBubs) {
  if (!Array.isArray(displayBubs) || displayBubs.length === 0) return null;

  const cards = displayBubs.map((b) => {
    const shotInfo = (state.bubbleShots || {})[b.id] ?? null;
    const firstRectTarget = (b.targets || []).find((t) => t.rect);
    // rect 는 화면 픽셀 — 찍을 때의 화면 크기(view)로 나눠 0~1 로 바꾼다.
    const px = firstRectTarget?.rect, view = firstRectTarget?.view;
    const normRect = px && view ? { x: px.x / view.w, y: px.y / view.h, w: px.w / view.w, h: px.h / view.h } : firstRectTarget?.normRect ?? px ?? null;
    const appId = (b.targets || [])[0]?.app ?? (state.appIds[0] ?? '');
    const screens = Array.isArray(state.actionMap?.screens) ? state.actionMap.screens : [];
    const step = walkRecord().steps.find((s) => s.n === b.step);
    // 말풍선의 화면 = 짚은 화면. 마지막으로 누른 단계의 화면은 이미 지나간 화면일 수 있다.
    const screenName = screens.find((s) => s.id === b.screen_id)?.name ?? (step ? (screens.find((s) => s.id === step.screen && s.app === step.app)?.name ?? screenNameByPath(step.app, step.screen) ?? step.screen ?? '—') : '—');
    const stepN = b.step ?? '—';
    const targetNames = (b.targets || []).map(targetLabel).filter(Boolean).join(', ');

    // 상태 배지
    const isSent = b.sent;
    const isAcked = isSent && state.ackBubbleIds?.has(b.id);
    const isDirty = b.dirty;
    const isFailed = b.send_failed;
    const badgeText = isFailed ? '전송 실패' : isAcked ? '오케 확인 ✓' : isSent && !isDirty ? '보냄 ✓' : isDirty ? '안 보냄(수정됨)' : '미보냄';
    const badgeClass = isFailed ? 'bc-badge bc-fail' : isAcked ? 'bc-badge bc-acked' : isSent && !isDirty ? 'bc-badge bc-sent' : 'bc-badge bc-unsent';

    // 썸네일 — 스샷 있으면 img, 없으면 회색 자리.
    const isEditing = state.editingBubbleId === b.id;
    const isHighlight = state.highlightBubbleId === b.id;

    // 타임라인 단계 깜빡임용 ref
    const cardId = 'bubble-card-' + b.id;

    let thumbEl;
    if (shotInfo && shotInfo.url) {
      // 썸네일 + 노란 테두리 오버레이
      const thumbChildren = [
        h('img', {
          class: 'bc-thumb-img',
          src: shotInfo.url,
          alt: '말풍선 ' + b.id + ' 스샷',
          'data-testid-bc-thumb-img': 'thumb-img-' + b.id,
          onClick: () => {
            // 크게 보기 — lightbox 열기
            state.lightboxBubbleId = b.id;
            render();
          },
        }),
      ];
      // 노란 테두리 오버레이 (normRect 있을 때)
      if (normRect) {
        thumbEl = h('div', {
          class: 'bc-thumb',
          'data-testid-bc-thumb': 'thumb-' + b.id,
        }, [
          ...thumbChildren,
          h('div', {
            class: 'bc-thumb-rect',
            style: {
              left: (normRect.x * 100).toFixed(2) + '%',
              top: (normRect.y * 100).toFixed(2) + '%',
              width: (normRect.w * 100).toFixed(2) + '%',
              height: (normRect.h * 100).toFixed(2) + '%',
            },
          }),
        ]);
      } else {
        thumbEl = h('div', { class: 'bc-thumb', 'data-testid-bc-thumb': 'thumb-' + b.id }, thumbChildren);
      }
    } else {
      thumbEl = h('div', {
        class: 'bc-thumb bc-thumb-empty',
        'data-testid-bc-thumb': 'thumb-' + b.id,
        'data-testid-bc-no-shot': '1',
      }, '화면 없음');
    }

    return h('div', {
      id: cardId,
      class: 'bc-card' + (isHighlight ? ' bc-card-highlight' : ''),
      'data-testid-bc-card': 'bc-card-' + b.id,
      'data-bubble-id': String(b.id),
      onClick: (e) => {
        const tgt = e.target;
        if (tgt && tgt.closest && (tgt.closest('button') || tgt.closest('textarea'))) return;
        // 카드 클릭 → 타임라인 단계 깜빡임
        state.highlightBubbleId = b.id;
        render();
        setTimeout(() => {
          if (state.highlightBubbleId === b.id) {
            state.highlightBubbleId = null;
            render();
          }
        }, 1500);
        // 타임라인 ● 도트 깜빡임
        const dot = document.querySelector('[data-testid-timeline-bubble="' + b.step + '"]');
        if (dot) {
          dot.classList.add('tl-bubble-blink');
          setTimeout(() => dot.classList.remove('tl-bubble-blink'), 1500);
        }
      },
    }, [
      thumbEl,
      h('div', { class: 'bc-body' }, [
        h('div', { class: 'bc-meta' }, [
          h('span', { class: 'bc-step', 'data-testid-bc-step': 'step-' + b.id }, stepN + '단계'),
          h('span', { class: 'bc-screen' }, screenName),
          targetNames ? h('span', { class: 'bc-target' }, targetNames) : null,
          h('span', { class: 'bc-kind ' + kindOf(b), 'data-testid-bc-kind': kindOf(b) }, BUBBLE_KINDS[kindOf(b)]),
          h('span', { class: badgeClass, 'data-testid-bc-badge': 'badge-' + b.id }, badgeText),
        ].filter(Boolean)),
        isEditing
          ? h('div', { class: 'bc-edit', 'data-no-jump': '1' }, [
              h('textarea', {
                id: 'bubble-edit-ta-' + b.id,
                class: 'bc-edit-ta',
                'data-testid-bubble-edit-input': 'edit-input-' + b.id,
                value: state.editDraft,
                onPaste: (e) => attachFromPaste(e, (b.attachments ??= [])),
                onInput: (e) => { state.editDraft = e.target.value; },
              }),
              ...renderEditIntent(b),
              h('div', { class: 'bc-edit-row' }, [
                h('button', {
                  class: 'bc-edit-save',
                  'data-testid-bubble-edit-save': 'edit-save-' + b.id,
                  onClick: (e) => { e.stopPropagation(); commitEditBubble(); },
                }, '저장 ⌘Enter'),
                h('button', {
                  class: 'bc-edit-cancel',
                  'data-testid-bubble-edit-cancel': 'edit-cancel-' + b.id,
                  onClick: (e) => { e.stopPropagation(); cancelEditBubble(); },
                }, '취소'),
              ]),
            ])
          : h('div', { class: 'bc-text', 'data-testid-bc-text': 'text-' + b.id }, b.text),
        isJudged(b) ? h('div', { class: 'bc-expected', 'data-testid-bc-expected': b.expected ? 'given' : 'ask' }, '나와야 하는 값 · ' + (b.expected || ASK_LATER)) : null,
        renderAttachments(b.attachments, b.sent ? null : (id) => removeAttachment(b.attachments, id)),
        h('div', { class: 'bc-actions' }, [
          h('button', {
            class: 'bc-edit-btn',
            'data-testid-bc-edit': 'bc-edit-' + b.id,
            onClick: (e) => { e.stopPropagation(); beginEditBubble(b.id); },
          }, '수정'),
          h('button', {
            class: 'bc-del-btn',
            'data-testid-bc-del': 'bc-del-' + b.id,
            onClick: (e) => { e.stopPropagation(); deleteBubble(b.id); },
          }, '삭제'),
        ]),
        // M0-1207-P §C (Q2): 해결 표시된 뒤 같은 경로가 정상이면 absent 단언 추가 안내.
        (() => {
          if (!isAcked) return null;
          const ask = (state.bubbleAbsentAsk || {})[String(b.id)];
          if (ask && (ask.added || ask.dismissed)) {
            return h('div', {
              class: 'bc-absent-done',
              'data-testid-bc-absent-done': 'absent-done-' + b.id,
            }, ask.added ? '정답지에 추가함 (absent)' : '안 하기로 함');
          }
          return h('div', {
            class: 'bc-absent-ask',
            'data-testid-bc-absent-ask': 'absent-ask-' + b.id,
          }, [
            h('div', { class: 'bc-absent-q' }, '앞으로 이 요소가 보이면 실패로 할까?'),
            h('div', { class: 'bc-absent-actions' }, [
              h('button', {
                class: 'bc-absent-add',
                'data-testid-bc-absent-add': 'absent-add-' + b.id,
                onClick: (e) => {
                  e.stopPropagation();
                  if (typeof acceptAbsentAssertForBubble === 'function') {
                    acceptAbsentAssertForBubble(b, b.targets);
                  }
                },
              }, '정답지에 추가'),
              h('button', {
                class: 'bc-absent-no',
                'data-testid-bc-absent-no': 'absent-no-' + b.id,
                onClick: (e) => {
                  e.stopPropagation();
                  if (typeof dismissAbsentAssertForBubble === 'function') {
                    dismissAbsentAssertForBubble(b);
                  }
                },
              }, '안 함'),
            ]),
          ]);
        })(),
        ...underBubble(b, 'card'),
      ].filter(Boolean)),
    ]);
  });

  return h('section', {
    class: 'bc-section',
    'data-testid-bc-section': '1',
    'aria-label': '말풍선 ' + displayBubs.length,
  }, [
    h('div', { class: 'bc-head' }, '말풍선 ' + displayBubs.length),
    h('div', { class: 'bc-list', 'data-testid-bc-list': '1' }, cards),
  ]);
}

// M0-1207-G: 말풍선 썸네일 크게 보기 라이트박스.
function renderBubbleLightbox() {
  if (!state.lightboxBubbleId) return null;
  const b = walkRecord().bubbles.find((x) => x.id === state.lightboxBubbleId);
  const shotInfo = (state.bubbleShots || {})[state.lightboxBubbleId] ?? null;
  if (!b || !shotInfo) return null;
  return h('div', {
    class: 'bc-lightbox-backdrop',
    'data-testid-bc-lightbox': '1',
    onClick: (e) => { if (e.target === e.currentTarget) { state.lightboxBubbleId = null; render(); } },
  }, [
    h('div', { class: 'bc-lightbox' }, [
      h('img', { class: 'bc-lightbox-img', src: shotInfo.url, alt: '말풍선 ' + b.id }),
      h('div', { class: 'bc-lightbox-text' }, b.text),
      h('button', {
        class: 'bc-lightbox-close',
        'data-testid-bc-lightbox-close': '1',
        onClick: () => { state.lightboxBubbleId = null; render(); },
      }, '닫기'),
    ]),
  ]);
}

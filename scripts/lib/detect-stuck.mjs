// scripts/lib/detect-stuck.mjs
//
// 허브 멈춤 감지 pure 로직.
// - evaluateIdleNoLanding: shell prompt 가 5분+ 불변 && 진행 표식(spinner, token) 없음 → idle.
// - extractErrorLine: 화면에서 첫 api-error 라인을 뽑아 ≤80자로 자른다.
// - evaluateAutoContinue: 감지된 stuck kind + 이력 상태로 다음 액션을 결정한다.
//     (자동 이어가기 · blocked · noop)

const PROGRESS_MARKERS_RE = /[⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏]|esc to interrupt|tokens?:/i;
const ERROR_LINE_RE = /\bAPI\s*Error\b|\bError\b|exceeded|rate.?limit/i;

export function hasProgressMarkers(screen) {
  return PROGRESS_MARKERS_RE.test(screen);
}

export function evaluateIdleNoLanding({
  paneState,
  currentScreen,
  history,
  now,
  minUnchangedMs = 5 * 60_000,
}) {
  if (paneState !== 'shell') return { result: false, history: null };
  if (!currentScreen) return { result: false, history: null };

  const unchanged = history !== null && history !== undefined && history.screen === currentScreen;
  const nextHistory = unchanged ? history : { screen: currentScreen, firstSeenAt: now };

  if (!unchanged) return { result: false, history: nextHistory };
  if (now - history.firstSeenAt < minUnchangedMs) return { result: false, history: nextHistory };
  if (hasProgressMarkers(currentScreen)) return { result: false, history: nextHistory };

  return { result: true, history: nextHistory };
}

// 화면 꼬리에서 api-error 를 담은 첫 비어있지 않은 라인을 반환. ≤80 자.
// 없으면 빈 문자열.
export function extractErrorLine(screen, { maxLen = 80 } = {}) {
  if (!screen) return '';
  const lines = screen.split('\n');
  for (const raw of lines) {
    const line = raw.replace(/\s+$/, '').trim();
    if (!line) continue;
    if (ERROR_LINE_RE.test(line)) {
      return line.length > maxLen ? line.slice(0, maxLen) : line;
    }
  }
  return '';
}

// 자동 이어가기 · blocked 판정 (pure).
//
// opts:
//   kind:           'api_error' | 'idle_no_landing' | 'asking_user' | null (현재 tick 감지 결과)
//   line:           kind=api_error 일 때 화면의 첫 에러 라인 (optional)
//   now:            현재 시각 (ms) — 테스트 주입 가능
//   state:          { id, kind, firstSeenAt (ms|null), actions:[{at,what}] }
//                   id 바뀌면 호출측에서 리셋 후 넘길 것.
//   apiErrorMinMs:  api_error 액션 전 유지 시간 (기본 2분)
//   maxApiContinues:api_error 자동 continue 최대 횟수 (기본 2)
//   maxIdleTexts:   idle_no_landing 자동 문구 최대 횟수 (기본 1)
//
// return:
//   { action: 'none' | 'continue' | 'continue-text' | 'blocked',
//     state:  다음 틱에 넘길 상태,
//     note?:  blocked 시 claim note 본문,
//     logKind?, logActionCount? }  — 로그 출력용
export function evaluateAutoContinue({
  kind,
  line = '',
  now,
  state = { id: null, kind: null, firstSeenAt: null, actions: [] },
  apiErrorMinMs = 2 * 60_000,
  maxApiContinues = 2,
  maxIdleTexts = 1,
} = {}) {
  const base = {
    id: state.id ?? null,
    kind: state.kind ?? null,
    firstSeenAt: state.firstSeenAt ?? null,
    actions: Array.isArray(state.actions) ? state.actions.slice() : [],
    line: state.line ?? '',
  };

  // 감지 없음 또는 asking_user — 상태만 업데이트 · 조치 없음.
  if (!kind) {
    return { action: 'none', state: { ...base, kind: null, firstSeenAt: null } };
  }
  if (kind === 'asking_user') {
    return { action: 'none', state: { ...base, kind: 'asking_user', firstSeenAt: now } };
  }

  // kind 전환 또는 첫 감지 → firstSeenAt 리셋 · line 저장.
  if (base.kind !== kind) {
    return {
      action: 'none',
      state: {
        ...base,
        kind,
        firstSeenAt: now,
        line: line || base.line,
      },
    };
  }

  // 같은 kind 유지 중.
  if (kind === 'api_error') {
    const continues = base.actions.filter((a) => a.what === 'continue').length;
    // 2분 미만 유지 → 아직 조치 안함.
    if (now - base.firstSeenAt < apiErrorMinMs) {
      return { action: 'none', state: { ...base, kind, line: line || base.line } };
    }
    // 2분+ 유지 · 이미 continue 2회 → blocked.
    if (continues >= maxApiContinues) {
      const noteLine = base.line || line || '';
      return {
        action: 'blocked',
        state: { ...base, kind, line: noteLine },
        note: `api_error 반복 · 마지막 오류: ${noteLine || '(라인 없음)'}`,
        logKind: kind,
        logActionCount: continues + 1,
      };
    }
    // continue 1회 송신 · firstSeenAt 를 now 로 리셋해 다음 2분 창을 다시 잰다.
    const actions = base.actions.concat({ at: new Date(now).toISOString(), what: 'continue' });
    return {
      action: 'continue',
      state: { ...base, kind, firstSeenAt: now, actions, line: line || base.line },
      logKind: kind,
      logActionCount: continues + 1,
    };
  }

  if (kind === 'idle_no_landing') {
    const texts = base.actions.filter((a) => a.what === 'continue-text').length;
    // detectHubStuck 이 이미 5분 불변을 강제 → 즉시 조치.
    if (texts >= maxIdleTexts) {
      return {
        action: 'blocked',
        state: { ...base, kind, line: line || base.line },
        note: `idle_no_landing 반복 · ❯ 프롬프트 5분+ 불변 · 리포트 없음`,
        logKind: kind,
        logActionCount: texts + 1,
      };
    }
    const actions = base.actions.concat({ at: new Date(now).toISOString(), what: 'continue-text' });
    return {
      action: 'continue-text',
      state: { ...base, kind, firstSeenAt: now, actions, line: line || base.line },
      logKind: kind,
      logActionCount: texts + 1,
    };
  }

  return { action: 'none', state: { ...base, kind, line: line || base.line } };
}

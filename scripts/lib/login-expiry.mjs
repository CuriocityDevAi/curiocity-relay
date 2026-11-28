// scripts/lib/login-expiry.mjs — M2-1129-D (v8.3.8)
//
// Claude Code 로그인 풀림(토큰 만료·세션 폐기) 화면 감지.
//
// 사고 ① (2026-11-28 15:00~21:30 WIB · 5개 허브):
//   모든 허브 pane 이 `Please run /login · API Error: 401 … OAuth access token
//   has been revoked` 를 출력한 채 멈춤 → 러너는 60분 타임아웃을 기다리는 바람에
//   반나절(5개 허브 × ~30분) 유실.
//
// 이 모듈은 pane 스크린 텍스트에서 세 가지 조합 중 하나를 감지하면 즉시 반환한다.
// 러너는 반환 시 claim blocked(note=login-required) + status/runner-pause.json
// 에 reason=login-required 기록 → 모든 허브 큐 투입 중지.
//
// 감지 조합 (OR):
//   (a) "Please run /login" — 슬래시-login 지시 (가장 뚜렷)
//   (b) "OAuth access token has been revoked" — API 응답 원문 (가장 구체적)
//   (c) "authentication_error" + "401" — JSON 에러 본문 조합
//
// 오탐 방지 (Kyu 2026-11-28):
//   커밋 해시·로그 라인에 숫자 "401" 이 단독으로 나오는 사례(예: f9c0ba5→4013435)
//   가 실제로 있었음. 그러므로 숫자 401 단독으로는 발동 X — 반드시 위 조합.
//   (c) 는 "authentication_error" 토큰 AND "401" 둘 다 있어야 한다.
//   JSON wrap 때문에 "authentication_error" 가 줄바꿈으로 쪼개질 수 있으므로
//   정규화(공백·개행 collapse) 후 매칭.

// 각 신호의 정규식. 전부 case-insensitive.
export const PLEASE_RUN_LOGIN_RE = /Please\s+run\s+\/login/i;
export const OAUTH_REVOKED_RE = /OAuth\s+access\s+token\s+has\s+been\s+revoked/i;
export const AUTH_ERROR_RE = /authentication_error/i;
export const API_ERROR_401_RE = /\bAPI\s+Error\s*:\s*401\b/i;
export const STATUS_401_RE = /\b(?:HTTP\/[\d.]+\s+)?401\s+Unauthorized\b/i;

/**
 * pane 화면 텍스트에서 로그인 풀림 화면을 감지.
 * @param {string} screen — pane 마지막 ~4000 자 권장.
 * @returns {{ reason: 'please-run-login'|'oauth-revoked'|'auth-error-401',
 *             matched: string } | null}
 */
export function detectLoginExpiryInScreen(screen) {
  if (!screen || typeof screen !== 'string') return null;
  // JSON 응답이 터미널 폭 때문에 줄바꿈으로 쪼개질 수 있으므로 공백/개행을 1칸으로 정규화.
  const normalized = screen.replace(/[\s ]+/g, ' ');

  if (PLEASE_RUN_LOGIN_RE.test(normalized)) {
    return { reason: 'please-run-login', matched: 'Please run /login' };
  }
  if (OAUTH_REVOKED_RE.test(normalized)) {
    return { reason: 'oauth-revoked', matched: 'OAuth access token has been revoked' };
  }
  // (c): authentication_error + (API Error:401 OR "401 Unauthorized") 둘 다 있어야 함.
  //   단독 "401" 숫자는 커밋 해시·로그 등에서 오탐 가능 → 제외.
  if (AUTH_ERROR_RE.test(normalized) &&
      (API_ERROR_401_RE.test(normalized) || STATUS_401_RE.test(normalized))) {
    return { reason: 'auth-error-401', matched: 'authentication_error + 401' };
  }
  return null;
}

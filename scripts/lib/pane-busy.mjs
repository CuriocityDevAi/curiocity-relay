// scripts/lib/pane-busy.mjs — M2-1129-D (v8.3.8)
//
// Claude REPL pane 이 "일하는 중"(busy) 인지 "입력 대기"(idle) 인지 판정.
//
// 사고 ② (2026-11-29 · M3-1129-C):
//   세션이 Hand-over 리허설을 백그라운드 Monitor 로 기다리는 중이었는데,
//   `esc to interrupt` 가 보이지 않아 러너가 idle 로 간주 → /exit 로 강제 종료.
//   log 마지막 캡처 특징:
//     - `· Hand over 리허설 실행… (almost done thinking)`
//     - `◼ M3-1129-C Hand over spec 추가 & 리…`
//     - `◻ M3-1129-C check:pr & push & 최종 리…`
//     - `⏵⏵ bypass permissions on · 2 shells, 1 monitor`
//
// 기존 판정은 `to interrupt` 토큰만 봤기 때문에 위 상태를 놓쳤다.
// v8.3.8 은 다음을 모두 busy 신호로 본다:
//   (1) `to interrupt` — claude 가 응답 중 (기존)
//   (2) `thinking` / `almost done thinking` — 활성 추론 지표
//   (3) 상태 표시줄의 `\d+ shells?,? \d+ monitors?` — 백그라운드 shell/monitor 작동 중
//   (4) 진행 중 할 일 목록 마커 `◼` / `◻` — claude 가 todo 리스트 display 중
//
// 오탐 방지:
//   (1~2) 는 claude REPL 의 현재 상태 토큰이므로 거짓 양성 가능성 매우 낮다.
//   (3) `2 shells, 1 monitor` 는 bg 작업 없으면 표시되지 않는다 (일반 idle 화면은
//       `⏵⏵ bypass permissions on (shift+tab to cycle)`).
//   (4) `◼` / `◻` 는 리포트 본문에도 등장할 수 있지만, 여기서 보는 tail(~4000자) 은
//       pane 의 마지막 화면이므로 현재 claude 가 todo 를 렌더링 중일 때만 등장.

/** busy 신호 토큰 목록 — 하나라도 매치되면 busy 로 판정. */
export const BUSY_PATTERNS = [
  /\bto interrupt\b/i,               // (1)
  /\bthinking\b/i,                   // (2) — "almost done thinking", "thinking…" 등
  /\b\d+\s+shells?,\s*\d+\s+monitors?\b/i, // (3) status-bar "N shells, N monitor"
  /\b\d+\s+shells?\b.*?\b\d+\s+monitors?\b/i, // (3) 느슨한 변형
  /◼/u,                               // (4) 진행 중 todo
  /◻/u,                               // (4) 대기 todo
];

/**
 * Claude pane 의 마지막 화면이 busy 인지 판정.
 * 하나라도 busy 토큰이 보이면 false(=not idle). 아니면 true(=idle).
 * @param {string} screen — 전체 화면 또는 tail (내부에서 마지막 4000 자만 검사).
 * @returns {boolean} idle 이면 true.
 */
export function isClaudePaneIdleFromScreen(screen) {
  if (!screen || typeof screen !== 'string') return true;
  const tail = screen.slice(-4000);
  for (const re of BUSY_PATTERNS) {
    if (re.test(tail)) return false;
  }
  return true;
}

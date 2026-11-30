// scripts/lib/pane-busy.mjs — M2-1129-D (v8.3.8) · M1-1130-G (v8.3.10) · M3-1130-W (v8.5)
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
//       ※ M3-1130-W: (3) 는 거짓 양성 원인 → BUSY_PATTERNS 에서 제외.
//          사고: 세션이 리포트를 쓴 뒤에도 백그라운드 프로세스(시험 서버·Playwright)를
//          남겨 두면 상태 표시줄에 "N shells, N monitors" 가 계속 보여 idle streak 를
//          reset, 착지를 최대 200분 묶었다 (M1-1130-X · M2-1130-U · M3-1130-V).
//          M3-1129-C 가 패턴 (3)에 의존했던 사례를 역검: 그 화면에는 (2) thinking 과
//          (4) ◼/◻ 도 있었으므로 (3) 없이도 충분히 busy 로 잡힌다.
//   (4) 진행 중 할 일 목록 마커 `◼` / `◻` — claude 가 todo 리스트 display 중
//
// 사고 ③ (2026-11-29 · M0-1130-G):
//   세션이 `✻ Proofing… (11m 27s · ↓ 30.0k tokens)` 상태로 코드 수정 중이었는데,
//   (1)~(4) 어느 것도 매치 안 돼 idle 로 판정 → head-moved 로 pane 종료.
//   PR 생성·리뷰 완료 전에 세션 kill. v8.3.10 은 다음도 busy 로 본다:
//   (5) `✻ Proofing…` · `✻ Reading…` · `✻ Searching…` 등 활동 스피너 (claude 가
//        한 글자 verbs 로 현재 작업을 보여줄 때 반드시 ✻·✶ 로 시작하고 `…` 로 끝난다).
//        `*` 를 클래스에 포함하면 `* Testing...` 같은 markdown 불릿이 오탐됨 (R0-1130-M).
//   (6) `(11m 27s · ↓ 30.0k tokens)` — 스트리밍 중 상태 라인 (답변 생성 중)
//
// 오탐 방지:
//   (1~2) 는 claude REPL 의 현재 상태 토큰이므로 거짓 양성 가능성 매우 낮다.
//   (4) `◼` / `◻` 는 리포트 본문에도 등장할 수 있지만, 여기서 보는 tail(~4000자) 은
//       pane 의 마지막 화면이므로 현재 claude 가 todo 를 렌더링 중일 때만 등장.
//   (5) `✻`·`✶` 는 Claude TUI 전용 Unicode 로 리포트 본문에 들어가지 않는다.
//   (6) 토큰·시간 수치 포맷은 answer streaming 중에만 출력된다.

/** busy 신호 토큰 목록 — 하나라도 매치되면 busy 로 판정. */
export const BUSY_PATTERNS = [
  /\bto interrupt\b/i,                             // (1)
  /\bthinking\b/i,                                 // (2) — "almost done thinking", "thinking…" 등
  // (3) 백그라운드 shell/monitor 표시 — M3-1130-W: 거짓 양성 → 제외 (see comment above)
  /◼/u,                                       // (4) 진행 중 todo ◼
  /◻/u,                                       // (4) 대기 todo ◻
  // M1-1130-G:
  /[✻✶][ \t]+[A-Z][a-z]+(?:ing|ming|ting|zing|fing|aing)(?:…|\.\.\.)/u,  // (5) ✻ Proofing…
  /\(\s*\d+\s*m?\s*\d*\s*s?\s*·\s*[↓↑]/u,                                // (6) "(11m 27s · ↓"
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

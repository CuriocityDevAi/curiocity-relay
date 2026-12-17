M0-1217-Z · relay #351 · head 03ac68433 · 새 e2e 4/4 · popover ×3 (rebase 전 12/12 · rebase 뒤 main 회귀 2건 빨강) · CI 3/3
막힘: origin/main 449aa1f50(#350 M0-1217-Y 머지)부터 `sim-flow2-popover-place` 타임라인 2건이 main 그대로도 빨강 — 말풍선 창이 #350 의 새 "? 전체 안내" 단추를 덮음. 자리 규칙(flow.js placePopover) 또는 #350 단추 자리 손질 몫 → 오케가 M0(placePopover 주인) 또는 M0-1217-Y 후속으로 발부 필요. 이 PR 이 만든 것 아님(base 워크트리에서 main 그대로 재현).

쉬운 말 결론
1. Esc 로 닫으며 남긴 글은 이제 같은 단계 · 같은 대상(묶음)을 다시 고를 때만 되살아나고, 다른 카드를 고르면 빈 칸이다(돌아오면 되살아남).
2. 말풍선 창을 띄운 채 브라우저 창 크기를 바꾸거나 타임라인 줄 · 페이지를 스크롤해도 창이 고른 대상 옆으로 다시 붙는다.
3. 한 번에 담는 대상은 설정값(기본 20)까지이고 넘으면 "N개 중 M개만 담음"이 뜬다. 안을 못 보는 화면이 있으면 한 줄로 알린다. 단, main 에 이미 들어온 다른 변경 때문에 기존 창 자리 시험 2건이 빨강이라 따로 고쳐야 한다.

## 바꾼 것
- `sim/core/shell/flow.js`: `_keptDraft` → 묶음 열쇠(단계 + 대상 열쇠 정렬) Map(최대 20) · `followPopover`(열림 동안 resize + capture scroll → rAF → placePopover · 닫으면 해제) · `capSelection`/`popSelMax`(설정 `bubble_max_targets` · 기본 20) · `crossOriginLanes` 안내 줄(`data-testid-bubble-target-cap` · `data-testid-bubble-cross-origin`).
- 새 e2e `scripts/__tests__/sim-flow2-popover-follow/**` (own-stack 모든 레인 ①②③ + sample-toy 1회).
- `scripts/__tests__/sim-flow/flow.e2e.spec.mjs` `[넓히기]/[좁히기]…` 끝부분 기대값을 새 규칙으로(옛 기대 = 어느 대상에서나 되살아남).
- `docs/plans/sim-usability-backlog-20261217.md` 7 · 8 · 12 → PR #351 (rebase 때 main 의 "발부됨" 줄과 충돌 → PR #351 줄로 정리).
- 창 크기 · 기본 폭 · EVIDENCE · sidebar · intake · proposal · renderer · state 안 건드림. sim-unit-floor 그대로(단위 시험 수 변동 없음).

## 실측 (명령 · 종료 코드 · 합계 · 로그는 /private/tmp/claude-501/s/328304997007/scratchpad/*.log)
- `npx playwright test -c scripts/__tests__/sim-flow2-popover-follow` → exit 0 · 4 passed (rebase 전 · 뒤 모두). own-stack 레인 pos,cd · sample-toy ca,la · 다른 출처: own-stack 없음 / sample-toy 있음.
- `-c sim-flow2-popover --repeat-each=3` → exit 0 · 18 passed (rebase 전).
- `-c sim-flow2-popover-place --repeat-each=3` → exit 0 · 12 passed (rebase 전) / rebase 뒤 1회 exit 1 · 2 passed 2 failed (위 main 회귀 · main 그대로도 sample-toy 건 재현).
- `cd sim && npm run test:unit` → exit 0 · 파일 43 · 돈 시험 470 · 바닥 470.
- `bash scripts/sim-charter-check.sh --mode report` → 합계 36 (main 36).
- `-c scripts/__tests__/sim-flow` → 첫 판 102 passed 1 failed(옛 기대값) → 기대값 고침(그 시험 ×3 3 passed) → 다시 exit 0 · 103 passed (rebase 전 head dc381d172). rebase 뒤 sim-flow 전체는 다시 안 돌림 — 미검증.
- CI (rebased head 03ac68433): charter · dup-gate · sim-unit 3/3 pass.
- 망가뜨리기(scratch · 커밋 안 함 · sample-toy): followPopover 호출 제거 → 빨강 "레인 줄 스크롤: 창이 대상 옆" · resize 구독만 제거 → 빨강 "창 크기 줄임: 창이 화면 밖" · 묶음 열쇠 상수화(되살림 조건 제거) → 빨강 "ca: 다른 대상이면 빈 칸".

## 선택지 · 채택 · 이유
- 상한 넘을 때 남길 것: 먼저 고른 것(A) / 나중 것(B) → A. 고른 순서 보존 · 빠진 수는 안내 줄로.
- 되살림 열쇠: 좌표 포함(A) / testid·css·라벨·within(B) → B. 좌표는 창 크기 · 스크롤에 흔들림.
- 따라오기 구독: 열림 동안만(A) / 늘(B) → A. 닫힌 동안 비용 0.

## 범용 5항
1 intake — 범위 밖(안 건드림). 2 레인 수 무관 — frameRefs · sel 만 돎 · e2e 가 설정 모든 레인 · 가로 넘침 0 확인. 3 whereOf — 안 건드림. 4 단계 사진 — 안 건드림. 5 charter 36 = main · 안내 문구 비교는 설정 레인 라벨을 읽음.

## 이연 순증감
- 새로 미룸 3: ① 앱 화면(iframe) 안 스크롤 때 창 따라가기(bridge 가 좌표 재전송 안 함 · bridge 몫) ② 상한에 걸려 빠진 대상의 bridge 테두리 남음 ③ popover-place 의 "? 전체 안내" 덮음(main 회귀 · #350 뒤).
- 이번에 끝낸 미룬 것 3: 백로그 7 · 8 · 12.
- 순증감 = 3 − 3 = 0.

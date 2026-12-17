M0-1217-O · 착지 · relay PR #328 · 따로 올라감 이름표 한 곳 + 공백만 친 값

쉬운 말 결론:
1. 경로 목록의 "따로 올라감" 이름표(손님 · 지역 · N단계에 친 값 …)를 새 파일 한 곳에서만 정하고, 정답지를 올리는 쪽과 목록 쪽이 같이 씁니다. 기록된 정답지 이름과 지문은 한 글자도 안 바뀌었습니다(실제 정답지 지문 8ba219db 를 시험으로 고정).
2. 시험이 코드 글 모양 대신 실제 조건 목록으로 확인합니다. 이름표를 하나 빼거나 새로 더하면 시험이 빨강이 되는 것을 망가뜨리기로 확인했습니다.
3. 공백만 친 값이 이제 "(빈 값)" 이 아니라 "(공백만 3칸)" 처럼 보입니다. 화면 변화는 이것 하나뿐입니다. PR CI 초록 · 머지는 안 했습니다.

## PR
- https://github.com/CuriocityDevAi/curiocity-relay/pull/328 · 가지 M0-1217-O · 커밋 fe89a54d1 (origin/main e8018982b 기준 · cd82ba6 #326 포함)
- 워크트리 ~/projects/curiocity-relay-wts/M0-1217-O (node_modules 는 M3-1212-J 의 것을 심볼릭 링크 · 미추적 · 커밋 안 함)

## 선택지 · 채택 · 이유
- 이름표 자리: A) promote.mjs export · B) 새 condition-labels.mjs → B. library.mjs 가 promote.mjs 의 crypto · 파일 쓰기 · 재생기 의존을 끌어오지 않게.
- conditionsOf: promote.mjs 안에 두고 export 만(기록 규칙 · 지문 계산 코드를 옮기지 않음). '시작 조건' 은 placeFor 만 쓰므로 시험에 WHAT.old 로 따로 넣음.
- 공백만 표시 글: "(공백만)" · "(공백만 N칸)" → "(공백만 N칸)". 1칸과 3칸은 다른 조건(다른 지문)이라 칸 수까지 보임.

## 건드린 파일 (고정 머리 범위 안)
- sim/core/store/condition-labels.mjs (새) · sim/core/store/promote.mjs (이름표 import · conditionsOf export) · sim/core/store/library.mjs (APART_WHAT = CONDITION_WHAT · 공백만 표시) · sim/core/store/__tests__/library-apart.test.mjs
- sim/core/shell/ · 8094/8095 안 건드림.

## 실제로 친 명령 · 종료 코드 · 합계 (로그 = /private/tmp/claude-501/s/787475243101/scratchpad/*.log)
| 명령 | 종료 | 합계 |
|---|---|---|
| node --test sim/core/store/__tests__/library-apart.test.mjs | 0 | 8 pass / 0 fail |
| node --test scripts/__tests__/sim-flow2-promote/promote.test.mjs | 0 | 25 pass / 0 fail (promote.log) |
| npx playwright test -c scripts/__tests__/sim-flow2-library-apart (1회) | 0 | 5 passed (pw-apart-1.log) |
| 같은 것 (2회) | 0 | 5 passed (pw-apart-2.log) |
| npx playwright test -c scripts/__tests__/sim-flow2-library | 0 | 18 passed (pw-lib.log) |
| cd sim && npm run test:unit | 0 | 343 pass · 돈 시험 343 ≥ 바닥 341 (unit.log) |
| bash scripts/sim-charter-check.sh --mode report | 0 | TOTAL 36 = main 과 같음 (첫 판에서 시험 재료 'pos' 낱말로 ① +2 → 'till' 로 바꿔 0) |
| 망가뜨리기 ① CONDITION_WHAT 에서 '데이터' 빼기 | 1 | 3 fail (mut1.log) |
| 망가뜨리기 ①' promote 에 새 이름표 '시간대' 를 글로 더하기 | 1 | 2 fail (mut1b.log) |
| 망가뜨리기 ② 공백만 고침 되돌리기 | 1 | 1 fail (mut2.log) |
| PR #328 CI (charter · dup-gate · sim-unit) | - | 3/3 pass |
- 지문 고정 값은 옮기기 전 코드(origin/main 의 promote.mjs)로 잼: 8ba219db(실제 정답지 29148e290b-c8ba219db 재료) · 76d827fd(모든 조건 종류).

## 남은 것 · 알림
- sim-unit 이 "바닥 값을 343 으로 올려 달라" 경고 — sim/sim-unit-floor.txt 는 파일 범위 밖이라 안 건드림(오케 판단).
- 이연 순증감: 0 (새로 미룬 것 0 − 끝낸 미룬 것 0 · #326 리뷰 nit 2·3 은 이연 항목이 아니라 이번에 해소, nit 1 은 발부서에서 이미 닫힘).

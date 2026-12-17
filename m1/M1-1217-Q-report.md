M1-1217-Q · relay #324 APPROVE blocker 0 nit 3 · 본 head 1625b0e7ba424d49fb13c2a87f8957954e22f32b
- 차이 표시는 실제 조건과 맞다: 목록이 읽는 번호 끝 `-c<8자>` · 이름 끝 "<무엇>: <값>" 은 promote.mjs 가 쓰는 규칙 그대로다. 앞 이름(화면 id `a → b`)에는 " · " 가 없어 엉뚱하게 잘리는 흐름이 없다.
- 옛 기록 · 지우기 · 찾기는 그대로다: 차이가 안 적힌 옛 기록은 표시 없음 · 원래 것이 없어도 오류 없음 · 기존 목록 e2e 18 · 사이드바 8 초록 · 찾기는 차이 글로 그 줄만 걸린다.
- 시험이 고친 것을 잡는다: 차이 줄 그리는 줄을 빼면 새 e2e 가 빨강(1 failed). 단위 337 ≥ 바닥 335 · CI 3/3 초록 · main 과 충돌 없음.

## 리뷰 주소 (리포 · 번호 2회 확인)
- https://github.com/CuriocityDevAi/curiocity-relay/pull/324#pullrequestreview-6384895046 — COMMENTED (같은 계정이라 APPROVE 거절됨 → 본문 첫 줄 `판정: APPROVE`) · commit_id 1625b0e7ba42…
- 시작 head = 대상 head = 리뷰 직전 head = 1625b0e7ba424d49fb13c2a87f8957954e22f32b (바뀌지 않음)

## 실측 (워크트리 ~/projects/curiocity-relay-wts/M1-1217-Q · detached 1625b0e7b · own-stack · 코드 수정 없음)
| 명령 | 종료 | 합계 |
|---|---|---|
| node --test sim/core/store/__tests__/library-apart.test.mjs | 0 | 2 pass |
| npx playwright test -c scripts/__tests__/sim-flow2-library-apart (1회 / 2회) | 0 / 0 | 4 passed (59.9s) / 4 passed (32.7s) |
| npx playwright test -c scripts/__tests__/sim-flow2-library | 0 | 18 passed (2.8m) |
| npx playwright test -c scripts/__tests__/sim-flow2-sidebar | 0 | 8 passed |
| node --test scripts/__tests__/sim-flow2-promote/promote.test.mjs | 0 | 25 pass |
| cd sim && npm run test:unit | 0 | 337 pass · 29초 · 바닥 335 이상. M0 1회차의 300초 끊김은 재현되지 않음 |
| 망가뜨리기: shell/library.js 의 data-testid-path-apart 줄 삭제 (scratch · 커밋 안 함 · git checkout 으로 되돌림) | 1 | 1 failed · 3 passed |
| bash scripts/sim-charter-check.sh --mode report | 0 | 36 (M0 리포트의 main 36 과 같음) |
| gh pr checks 324 | 0 | charter · dup-gate · sim-unit 3/3 pass |
| git merge-tree --write-tree origin/main HEAD (main f5928b6c4) | 0 | 충돌 없음 |
| scratch 탐침 (원래 것 없음 · 값 속 " · " · 빈 값) | 0 | 오류 없음 · nit 1·2 재현 |
- #325(M3-1217-I) 는 flow.js · app.js · index.html · popover.css · sidebar/flow/popover e2e 를 건드린다. #324 는 shell/library.js · store/library.mjs · 새 시험만 → 같은 파일 없음.
- 로그: /Users/kyu.lee/.hub-runner/reports/m1/M1-1217-Q/ 의 u-apart.log · u-promote.log · unit-1.log · apart-1.log · apart-2.log · sim-flow2-library.log · sim-flow2-sidebar.log · break.log · charter.log
- 미검증: 없음 (설계심 상시 서버 8094/8095 실기 확인은 범위 밖 — Kyu 확인 항목은 M0 리포트에 있음)

## nit (머지 안 막음)
1. 친 값에 " · " 가 들어 있으면 차이 글이 잘린다 (`3단계에 친 값: x · y` → `x`). 표시만 짧아지고 다른 줄에 붙지는 않는다.
2. 빈 값 차이(`N단계에 친 값: `)는 `/^[^:]+: ./` 에 안 걸려 버려진다. 유일한 차이면 그 줄은 옛 모양으로 나온다(오류 없음).
3. "원래 것을 지운 뒤" 경우를 시험이 고정하지 않는다 (탐침으로는 오류 없음 확인).

## 선택지 / 채택 / 이유
- APPROVE 로 올리려 했으나 같은 계정이라 GitHub 가 거절 → 지시대로 COMMENT 리뷰 본문 첫 줄 `판정: APPROVE`.
- node_modules 는 다른 relay 워크트리와 같은 방식(M3-1212-J 의 node_modules symlink)으로 연결 · 커밋 안 함.

## 이연 순증감
- 새로 미룸 3 (nit 1~3, PR 리뷰에 적음) − 끝낸 미룬 것 0 = **+3**

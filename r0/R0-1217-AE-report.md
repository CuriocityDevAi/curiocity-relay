R0-1217-AE · relay #326 APPROVE blocker 0 nit 3 · 본 head e4b5d8a5367e11cff67c0dbb10a25764dfe833f6
- 친 값 · 빈 값: 값 안에 " · " 가 있어도 차이 글이 끝까지 나오고(`3단계에 친 값: x · y`), 빈 값은 `(빈 값)` 으로 보인다. 그 하나뿐이어도 "따로 올라감" 표시가 나온다.
- 원래 것을 지워도: 원래 정답지를 지운 뒤에도 따로 올라간 두 줄이 오류 없이 차이를 보인다(단위 · e2e 둘 다 고정).
- 시험 바닥값: 돈 시험 실제 341 = 바닥 341 → 맞다(CI sim-unit 초록).

## 리뷰 주소 (리포 · 번호 2회 확인)
- https://github.com/CuriocityDevAi/curiocity-relay/pull/326#pullrequestreview-6385231476 — COMMENTED · commit_id e4b5d8a5367e…
- APPROVE 시도 → GitHub 거절("Can not approve your own pull request") → 지시대로 COMMENT 리뷰 본문 첫 줄 `판정: APPROVE`.
- 시작 head = 대상 head = 리뷰 직전 head = e4b5d8a5367e11cff67c0dbb10a25764dfe833f6 (바뀌지 않음 · `git ls-remote` 로도 확인)

## 판정 근거
- `APART_WHAT` 이름표 9개 = promote.mjs:74-98 이 쓰는 <무엇>(손님 · 지역 · 통화 · 계산대 · 로그인 · 데이터 · 시작 조건 · N단계에 친 값 · N단계에서 고른 손님)과 같음. 이름표로 시작 안 하는 조각은 앞 값에 " · " 로 이어 붙음.
- 바뀐 곳은 store/library.mjs 의 읽기(apartOf)뿐 · promote.mjs 기록 규칙 · 정답지 내용 안 바뀜. shell/library.js 는 apart.diffs 를 그대로 잇기만 해 손댈 필요 없음.

## 실측 (워크트리 ~/projects/curiocity-relay-wts/R0-1217-AE · detached e4b5d8a53 · own-stack 시험 포트 · 8094/8095 안 건드림 · 코드 수정 없음)
| 명령 | 종료 | 합계 |
|---|---|---|
| node --test sim/core/store/__tests__/library-apart.test.mjs | 0 | 6 pass · 0 fail |
| npx playwright test -c scripts/__tests__/sim-flow2-library-apart (1회 / 2회) | 0 / 0 | 5 passed (38.4s) / 5 passed (37.8s) |
| npx playwright test -c scripts/__tests__/sim-flow2-library | 0 | 18 passed (2.9m) |
| npx playwright test -c scripts/__tests__/sim-flow2-sidebar | 0 | 8 passed |
| node --test scripts/__tests__/sim-flow2-promote/promote.test.mjs | 0 | 25 pass |
| cd sim && npm run test:unit | 0 | 파일 34 · 돈 시험 341 · 바닥 341 · 문제 0 |
| 망가뜨리기 A: library.mjs 를 origin/main 판으로 되돌림 (scratch · git checkout 으로 복구) | 1 / 1 | 단위 4 fail · e2e 2 failed(찾기 · 새 시험) |
| 망가뜨리기 B: `(빈 값)` 대체만 뺌 | 1 | 단위 2 fail |
| 망가뜨리기 C: APART_WHAT 에 '메모' 추가(이름표 어긋남) | 1 | 단위 1 fail(이름표 대조 시험) |
| gh pr checks 326 | 0 | charter · dup-gate · sim-unit 3/3 pass |
| git merge-tree --write-tree origin/main(8713b1dcd) HEAD | 0 | 충돌 없음. #325 는 이미 머지됨 · 그 파일(shell/flow.js · app.js · index.html · popover.css · e2e)과 겹치는 파일 없음 |
- 로그: /Users/kyu.lee/.hub-runner/reports/r0/R0-1217-AE/logs/ (u-apart · u-promote · unit · apart-1 · apart-2 · sim-flow2-library · sim-flow2-sidebar · break-A-unit · break-A-e2e · break-B-unit · break-C-unit)
- 미검증: 설계심 상시 서버 실기(범위 밖 · PR 본문의 Kyu 확인 항목)
- 워크트리에 node_modules symlink(M3-1212-J 것) · test-results/ 남음 — 커밋 안 함.

## nit (머지 안 막음 · PR 리뷰에 적음)
1. 친 값 자체가 이름표처럼 생기면(예: `x · 손님: y`) 새 차이로 갈라진다. " · " 로 잇는 기록 꼴이 그대로인 한 풀 수 없는 모호함 — B안이 A안보다 낫다.
2. 이름표 대조 시험이 promote.mjs 글 모양(`what: '…'` 홑따옴표 · `${s.n}…` 템플릿 · START 객체)에 기댄다. 다른 꼴로 이름표를 더하면 시험이 못 잡는다.
3. 공백만 친 값도 `(빈 값)` 으로 보인다(표시만의 차이).

## 선택지 / 채택 / 이유
- A) APPROVE 리뷰 / B) COMMENT + `판정: APPROVE`. 같은 계정이라 A 거절 → B 채택(지시대로).

## 이연 순증감
- 새로 미룸 3 (nit 1~3) − 끝낸 미룬 것 3 (#324 리뷰 nit 1~3 이 고쳐진 것을 확인) = **0**

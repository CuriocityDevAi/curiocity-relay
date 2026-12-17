M2-1217-AD · relay #328 APPROVE blocker 0 nit 2 · 본 head fe89a54d1b6f0933c44b66782781fd65ee5e50f3
- 기록된 정답지 이름 · 지문: 그대로다. main 과 PR 에서 같은 재료 17가지로 지문을 쟀더니 모두 같았다(8ba219db · 76d827fd 포함 · 조건 종류별 1개 이상).
- 이름표: 새 파일 `condition-labels.mjs` 한 곳에서만 정한다. 이 파일은 아무것도 import 하지 않고, library.mjs 는 promote.mjs 를 import 하지 않는다.
- 공백만 친 값: "(공백만 N칸)" 으로 보이고 진짜 빈 값은 "(빈 값)" 그대로다. 찾기에서도 각각 걸린다.

## 리뷰 주소 (리포 · 번호 2회 확인)
- https://github.com/CuriocityDevAi/curiocity-relay/pull/328#pullrequestreview-6385593523 · COMMENTED · 본문 첫 줄 `판정: APPROVE` · commit_id fe89a54d1b6f…
- APPROVE 리뷰는 "자기 PR 은 승인 못 함" 으로 거절됨 → 지시대로 COMMENT 리뷰로 올림.
- head 확인: 시작할 때 fe89a54d1b6f0933c44b66782781fd65ee5e50f3 (지시서의 fe89a54d1b6f 와 같음 · 리뷰 올릴 때까지 안 바뀜)

## [REQ] 결과
1. 기록 불변: main 의 promote.mjs 에서 `conditionsOf` 만 export 로 바꾼 임시 사본(미추적 · 바로 지움)과 PR 코드를 같은 재료 17가지로 비교 → 지문 · `[key,what,is]` · 이름 꼬리 글자 모두 불일치 0 (logs/fpcmp.log).
   재료: 실제 정답지 29148e290b(qris · 다시 온 손님)=8ba219db · 모든 종류=76d827fd · 번호 안 넣은 손님 · 알 수 없는 손님 상태 · 지역 객체 · 통화 · 계산대 · 로그인 중첩 · 데이터 시드 · 데이터 없음 · 가린 칸 · 공백 1칸 · 탭+줄바꿈 · 빈 값 · 고른 손님 · 이름 없는 고른 손님 · replay 없음.
   실제 채널(curiocity-sim-channel main · scratch 에 읽기 전용 clone)에는 따로 올라간 정답지(`-c<8자>`)가 0개(path.json 6개 전부 해당 없음). 그래서 실제 기록 대조는 e2e 에서 실제로 올라간 29148e290b-c8ba219db 의 재료로 함 → 지문 · 이름 꼬리 `손님: 다시 온 손님` 이 main 과 같음.
   `CONDITION_WHAT` = main `APART_WHAT` 와 순서까지 같음(true).
2. 의존: condition-labels.mjs 의 import 0개. library.mjs 에서 promote 는 주석에만 나오고 import 는 없음. library.mjs 를 쓰는 곳 = 서버 `sim/core/build/routes/library.mjs` 하나 · 브라우저 shell 은 둘 다 import 안 함.
3. 공백만 표시 (logs/spaces.log · 뒤에 다른 차이가 붙은 경우도 확인):
   공백 1칸 → (공백만 1칸) · 공백 3칸 → (공백만 3칸) · 탭 → (공백만 1칸) · 탭+공백+줄바꿈 → (공백만 3칸) · 줄바꿈만 → (공백만 1칸) · 진짜 빈 값 → (빈 값) · " 7 " → 값 그대로.
   찾기(library.js 와 같은 규칙: 낱말이 모두 들어 있으면 걸림): 공백만 친 줄은 "공백만" 에만 걸리고, 빈 값 줄은 "빈 값" 에만 걸림.
4. 시험: 아래 표.

## 실제로 친 명령 · 종료 코드 · 합계 (워크트리 ~/projects/curiocity-relay-wts/M2-1217-AD · 로그 = 이 폴더 logs/)
| 명령 | 종료 | 합계 |
|---|---|---|
| node fpcmp.mjs (main vs PR 지문) | 0 | 17 재료 · 불일치 0 |
| node spaces.mjs (공백만 표시 · 찾기) | 0 | 14 경우 기대대로 |
| node --test sim/core/store/__tests__/library-apart.test.mjs | 0 | 8 pass / 0 fail |
| node --test scripts/__tests__/sim-flow2-promote/promote.test.mjs | 0 | 25 pass / 0 fail |
| npx playwright test -c scripts/__tests__/sim-flow2-library-apart 1회 | 0 | 5 passed |
| 같은 것 2회 | 0 | 5 passed |
| npx playwright test -c scripts/__tests__/sim-flow2-library | 0 | 18 passed |
| cd sim && npm run test:unit | 0 | 343 pass · 바닥 341 · 문제 0 · 경고 "343 으로 올려 주세요" |
| 망가뜨리기: CONDITION_WHAT 에서 WHAT.db 빼기 (커밋 안 함 · git checkout 으로 되돌림) | 1 | 5 pass / 3 fail (listLibrary · nit 1 · nit 2 시험) |
| bash scripts/sim-charter-check.sh --mode report | 0 | TOTAL 36 (① 0) |
| gh pr checks 328 | - | charter · dup-gate · sim-unit 3/3 pass |
| git merge-tree --write-tree origin/main(ebd11ed43) HEAD | 0 | 충돌 없음 · #327(sim/core/shell/flow.js · sidebar.js · e2e 2개)과 겹치는 파일 없음 |
- e2e 는 own-stack(설정 포트 8196)으로만 돌림. 8094/8095 · 실채널 · 러너 relay 폴더는 쓰지 않음.
- 바닥 값을 343 으로 안 올린 판단: 반쯤만 맞다. 파일 범위 밖이라 건드리지 않은 건 이해되지만, 바닥 파일 머리말이 "시험이 늘면 여기에 적는다" 고 하므로 343 으로 올리는 게 규칙에 맞다(nit 2).
- 미검증: main 쪽 charter TOTAL 을 직접 다시 재지는 않음(M0 리포트에는 main 도 36). 설계심 상시 서버에서 직접 확인은 범위 밖.
- 워크트리에 node_modules symlink(M3-1212-J 것) · test-results/ 남음 — 커밋 안 함.

## nit (머지 안 막음 · PR 리뷰에 적음)
1. 탭 · 줄바꿈도 한 칸으로 세어서, 탭 하나가 공백 1칸처럼 "(공백만 1칸)" 으로 보인다(지문은 서로 다름). 보이는 글만 다르다.
2. .github/workflows/sim-unit-floor.txt 가 341 그대로다 → 343 으로 올려야 한다. 이대로 두면 이 PR 의 시험 2개가 사라져도 CI 가 잡지 못한다.

## 선택지 / 채택 / 이유
- A) APPROVE 리뷰 / B) COMMENT 리뷰 + 첫 줄 `판정: APPROVE` → 같은 계정이라 A 가 거절돼 B (지시대로).
- 실제 기록 대조 재료: A) 실제 채널의 따로 올라간 정답지 / B) e2e 에서 실제로 올라간 29148e290b-c8ba219db 의 재료 → 채널에 해당 파일이 0개라 B.

## 이연 순증감
- 새로 미룬 것 2 (nit 1·2) − 끝낸 미룬 것 2 (#326 리뷰 nit 2·3 이 고쳐진 것 확인) = **0**

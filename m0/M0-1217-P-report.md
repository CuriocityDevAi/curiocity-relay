M0-1217-P · relay #327 APPROVE blocker 0 nit 4 · 본 head dce45690ca0a784b7cca6c2cd5ce79966662ccbd

쉬운 말 결론
- 길을 승인하면 사이드바 경로 목록 수가 바로 바뀐다("통과 확정 1"). 실패 저장 때도 0에서 1로 바로 바뀐다. 다시 읽기는 한 번뿐이고, 무한 반복이나 깜빡임은 없다. 이 고침을 빼면 새 시험이 빨강이 된다.
- 접어 둔 말풍선 목록은 새 말풍선을 달아도 저장값이 "접힘" 그대로다. 새로고침해도 접힌 채다.
- 다른 설계심 화면 시험은 그대로 초록이다(sidebar · popover · library · library-apart). 단위 시험은 main 과 합친 트리에서 341개로, 바닥 341과 같다. CI 3개도 초록이다.

## PR 리뷰
- 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/327#pullrequestreview-6385676101
- 확인 내용: 리포는 `CuriocityDevAi/curiocity-relay`, PR 번호는 327이다. 올리기 전과 올린 뒤에 두 번 확인했다.
- 리뷰 종류: COMMENT(같은 계정이라서). 본문 첫 줄은 `판정: APPROVE`다.
- 리뷰가 붙은 커밋: dce45690ca0a784b7cca6c2cd5ce79966662ccbd. 시작할 때 본 head 와 같다.

## 실제로 친 명령 · 종료 코드 · 합계
시험 폴더는 두 곳이다.
- `~/projects/curiocity-relay-wts/M0-1217-P`: PR head 를 받은 새 워크트리
- `~/projects/curiocity-relay-wts/M0-1217-P-main`: origin/main 7770513 을 받은 워크트리

e2e 는 모두 own-stack 으로 돌렸다. 8094/8095 · 실채널 · 러너 폴더에는 쓰지 않았다.

| 명령 | 종료 | 합계 |
|---|---|---|
| `npx playwright test -c scripts/__tests__/sim-flow2-sidebar` 1·2회 | 0 · 0 | 8 passed · 8 passed |
| `npx playwright test -c scripts/__tests__/sim-flow2-popover` 1·2·3회 (PR head) | 0 · 0 · 0 | 6 passed × 3 · 150초 시간 초과 재현 안 됨 |
| 같은 것 1회 (origin/main) | 0 | 5 passed · main 에서도 시간 초과 없음 |
| `npx playwright test -c scripts/__tests__/sim-flow2-library` | 0 | 18 passed |
| `npx playwright test -c scripts/__tests__/sim-flow2-library-apart` | 0 | 4 passed |
| `cd sim && npm run test:unit` (PR head) | 0 | 파일 34 · 돈 시험 337 · head 바닥 335 · 문제 0 |
| 같은 것 (origin/main + PR 을 `merge --no-commit` 한 트리 · 끝나고 abort) | 0 | 돈 시험 341 · 바닥 341(#326) · 문제 0 |
| 망가뜨리기 1: sidebar.js 의 `reloadPathsWhenDecided()` 호출을 빼고 popover `-g "승인 전"` | 1 | 1 failed · `승인 직후 사이드바 경로 수` element(s) not found |
| 망가뜨리기 2: popover.css 의 `position:fixed` 를 `static` 으로 바꾸고 sidebar 시험 | 1 | 7 passed · 1 failed · Expected "fixed" Received "static" |
| `bash scripts/sim-charter-check.sh --mode report` | 0 | TOTAL 36 · 모두 ② sim-adapter-check · main 에서도 36 · 이 PR 과 무관 |
| `gh pr checks 327` | 0 | charter · dup-gate · sim-unit 모두 pass |
| `git merge-tree --write-tree origin/main HEAD` | 0 | 충돌 없음 · relay #328(`sim/core/store/` 4파일)과 겹치는 파일 0 |
| GET 세기 임시 시험(scratch · 3개) | 0 | 3 passed |
| GET 세기 임시 시험(scratch · 실패 저장 다시) | 0 | 1 passed |

- 망가뜨리기 1·2 는 끝나자마자 `git checkout` 으로 되돌렸다. 커밋하지 않았다.
- GET 세기 임시 시험은 `scripts/__tests__/zz-m0count` 에 만들었고, 끝난 뒤 지웠다. 커밋하지 않았다.

### `/sim/paths` 를 몇 번 부르나 (REQ 1)
| 순간 | 8초 안 GET 수 | 사이드바 |
|---|---|---|
| 승인 | 1 | "통과 확정 1" 이 바로 보임 |
| 실패 저장 | 1 | "경로 목록 0" 에서 "경로 목록 1" 로 바로 바뀜 |
| 버리기 | 1 | — |
| 아무것도 안 함(비교용) | 0 | — |
| 승인 뒤 35초 그대로 둠 | 1 | 30초 받기 때문이다(채널 판이 바뀜). 반복은 없다 |
| 승인 뒤 5초 동안 사이드바 DOM 변화 | 0 | 깜빡임 없음 |

다시 읽는 조건은 `pathEnded` 가 **true 에서 false 로** 바뀔 때다. dropWalk 가 POST 성공 뒤에 이 값을 내린다. 발부문 REQ 1 에는 "false→true" 로 적혀 있지만, 코드와 PR 본문 쪽이 맞다.

### 로그
- 폴더: `/private/tmp/claude-501/s/592115596828/scratchpad/p/`
- 시험: `sidebar-1·2.log` · `popover-1·2·3.log` · `popover-main.log` · `library.log` · `library-apart.log`
- 단위 시험: `unit-head.log` · `unit-merged.log`
- GET 세기: `count.log` · `count-fail.log`
- 망가뜨리기: `break.log` · `break-sidebar.log`

## nit 4 (막지 않음 · 리뷰 본문에 적음)
1. `resumeWalk()` 도 pathEnded 를 true 에서 false 로 내린다(종료를 취소하고 더 걸을 때, 새로고침 뒤 이어 걸을 때). 그래서 GET 한 쌍이 더 나간다. 해는 없지만, 주석에는 "승인 · 실패 저장 · 버리기" 만 적혀 있다.
2. 새 sidebar 시험은 1440 폭 하나만 본다. "팝업은 사이드바 오른쪽" 은 1024 에서는 확인하지 않는다. 1024 · 1440 에서 "밀지 않음" 은 popover 시험의 반복 시험이 본다.
3. 처음 쓰는 사람이 말풍선 줄을 한 번도 누르지 않았다면, 말풍선을 단 뒤 새로고침하면 이제 접힌 채로 뜬다. 예전에는 펼침이 저장됐다. 의도한 변화지만 Kyu 실기 안내에 한 줄 적어 두면 좋다.
4. 발부문 REQ 1 의 "false→true" 는 코드와 반대로 적힌 문서 오기다.

## 미검증
- 사람 눈으로 하는 Kyu 실기(설계심 재기동 뒤 승인, 접고 새로고침)는 하지 않았다. 리뷰 권한 밖이다.

## 이연 순증감
0 (새로 미룬 것 0 − 끝낸 미룬 것 0). nit 4건은 원장에 미룸으로 올리지 않았다.

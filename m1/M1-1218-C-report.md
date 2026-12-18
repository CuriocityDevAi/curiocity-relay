M1-1218-C · relay #357 CHANGES · blocker 1 nit 3 · 범용 5항 통과 2/해당 없음 3 (빠짐 0) · 본 head 878505f45d2c881d43570c2eb27ae922b4474e20

1. **정말 되나**: 창 폭이 380px에서 320px로 줄었다. [접기]를 누르면 한 줄로 줄고, 닫았다 다시 열어도 접힌 채다. 쓰던 글은 접기·펼치기, 한글 조합 중, 다른 대상을 고를 때, 접은 채 보낼 때 모두 사라지지 않았다.
2. **전과 똑같은가/안전한가**: 아니다. 창이 '? 전체 안내' 단추를 피하려고 머리줄 아래로 내려오면서, **펼친 창이 손님 화면을 main보다 훨씬 더 가린다**. 1280 폭에서 main은 0%, 이번 PR은 18~26%다. 1024 폭에서는 0%가 38~100%로 늘었다. Kyu의 원래 불만이 펼친 기본 상태에서 오히려 커진다. 접으면 대부분 0%다.
3. **머지해도 되나**: 아직 안 된다(CHANGES). 창을 머리줄의 빈 자리에 두고 단추만 피하게 고친 뒤, 실제 자리에서 main과 견주는 시험이 초록이면 된다. 시험은 전부 초록이다(103건 포함).

PR 리뷰 주소(리포·번호 두 번 확인): https://github.com/CuriocityDevAi/curiocity-relay/pull/357#pullrequestreview-6402199071
- COMMENTED · 본문 첫 줄 "판정: CHANGES" · commit 878505f45.
- 같은 계정이라 request-changes는 GitHub가 거절했다("Can not request changes on your own pull request"). 그래서 COMMENT로 올렸다.

## blocker 1 — 펼친 창의 레인 가림이 main보다 크다 (REQ 5① 미충족)
같은 대상을 main(b8ffa24d5)과 이 head에서, 창이 **실제로 놓인 자리**대로 쟀다. 값은 각 레인 넓이 중 창에 가린 %다.

| 폭 | 대상 | main 펼침 | #357 펼침 | #357 접힘 |
|---|---|---|---|---|
| 1280 | [화면 전체] pos | 0 (창 y=8) | cd 17.8 (창 y=76) | 0 |
| 1280 | [화면 전체] cd | pos 2.3 | pos 9.9 | pos 3.7 |
| 1280 | pos 앱 안 요소 | cd 0.3 | cd 26.2 | cd 9.9 |
| 1024 | [화면 전체] pos | 0 | cd 38.2 | 0 |
| 1024 | [화면 전체] cd | pos 0.4 | pos 22.4 | 0 |
| 1024 | pos 앱 안 요소 | pos 0.5 | cd 100 | 0 |

- 작업자 숫자(1440: 2.3 vs 3.3 · 1024: 9.6 vs 6.1)는 main과 견준 것이 아니다. 새 자리에 놓은 창의 폭만 380으로 바꿔 잰 값이라 실제보다 작게 나왔다.
- 의견: blocker. 1280에서도 펼친 창이 손님 화면을 18~26% 덮는다. 창은 처음에 펼친 채 뜬다. 그래서 Kyu의 원래 불만이 되살아나는 정도다.
- 고칠 방향(리뷰에 적음):
  - (가) 머리줄 전체가 아니라 머리줄 안의 단추·링크만 피한다.
  - (나) 자리 고르기에서 레인 가림을 머리줄보다 먼저 본다.
  - (다) 위가 안 되면, 내려간 자리가 레인을 많이 가릴 때 창을 접힌 채 연다.

## nit 3
1. 접힌 채 ⌘Enter를 처리하는 리스너가 이벤트 전파를 막지 않는다. ⌘O로 보내기가 대기 중일 때 누르면 말풍선 달기와 오케 보내기가 한 번에 일어날 수 있다.
2. 접힌 창에서는 `C` 단축키가 아무 일도 안 한다.
3. `size-pos-1024.png`는 예전 코드로 찍은 스샷이다. 또 이 PR은 옛 base에서만 시험했다. main에 sidebar.js 등이 더 들어왔으니 rebase한 뒤 다시 돌려야 한다(merge-tree 겹침은 0).

## 글 지키기 (scratch e2e · head)
- 쓰는 중 접기 → 펼치기: 글 그대로 ✅
- 한글 조합 중 [접기]: 조합이 확정되고 글이 남는다 ✅
- 글칸에서 한글 조합 중 Enter: 접히지도 보내지지도 않는다 ✅
- 접은 채 다른 대상 Shift+클릭 · 그냥 클릭: 접힘과 글이 유지된다 ✅
- 접은 채 ⌘Enter: 말풍선이 달리고 글이 비워지며 창이 닫힌다 ✅
- 접은 채 Esc로 닫고 다시 열기: 접힌 채다 ✅ (새 e2e ②)

## 요구 대조 (M0-1217-AB [REQ])
1. 기본 폭: ✅ CSS 변수 320 하나 · 설정으로 바꿀 수 있음 · 창 안 넘침 0
2. [접기]: ✅ 한 줄 · 다시 열 때 기억 · Enter/Space를 keydown에서 처리 · 접힌 채 Esc · ⌘Enter
3. '? 전체 안내' 안 덮기: ✅ `-place` 초록. 다만 머리줄 전체를 피한 탓에 blocker 1이 생겼다.
4. #346 · #351 규칙: ✅ `-place` · `-follow` ×3 초록
5. 시험: ②③ ✅ · ① ❌ main과 견준 값이 아니다(blocker 1). CI 3/3 pass. sim-flow 103 ✅ (리뷰어가 돌림)
6. 망가뜨리기: 작업자 기록만 있다. 리뷰어는 다시 돌리지 않았다(미검증).

## 범용 5항
1. intake app 필드: 해당 없음
2. 레인 수 무관: 통과
3. whereOf 레인 3개: 해당 없음
4. 단계 사진 레인 무관: 해당 없음
5. 앱 이름 · 경로: 통과 (charter head 36 = main 36)

## 실제로 친 명령 · 종료 코드 · 합계
워크트리는 `~/projects/curiocity-relay-wts/M1-1218-C`(detached 878505f45)이고, 시험은 모두 own-stack으로 돌렸다. 로그: `~/.hub-runner/reports/m1/M1-1218-C/logs/`

| 명령 | 종료 코드 | 합계 |
|---|---|---|
| `npx playwright test -c scripts/__tests__/sim-flow2-popover-size` ×3 (따로) | 0 · 0 · 0 | 5/5 · 5/5 · 5/5 |
| `-c sim-flow2-popover --repeat-each=3` | 0 | 18 passed |
| `-c sim-flow2-popover-place --repeat-each=3` | 0 | 12 passed |
| `-c sim-flow2-popover-follow --repeat-each=3` | 0 | 12 passed |
| `-c scripts/__tests__/sim-flow` | 0 | **103 passed** (15.7m) |
| `cd sim && npm run test:unit` | 0 | pass 502 · fail 0 |
| `bash scripts/sim-charter-check.sh --mode report` | — | head 36 · main 36 |
| `git merge-tree --write-tree origin/main HEAD` | 0 | 겹침 0 |
| `git merge-tree --write-tree pull/358/head HEAD` | 0 | 겹침 0 |
| `gh pr checks 357` | — | charter · dup-gate · sim-unit pass |

- 흔들림: 0. 위 시험은 모두 한 번에 초록이었다.
- 가림 재기 scratch e2e: 첫 회는 내 스크립트 쪽 대기 문제로 2건이 시간 초과였다. 고친 뒤 head와 main 모두 exit 0이었다(measure2-*.log). scratch는 지웠고 커밋하지 않았다.
- 시험 뒤 남은 프로세스 0 (pgrep 확인). main 비교용 워크트리는 지웠다.
- 실채널 · 8094/8095 · Air 설치본에는 쓰지 않았다.
- 러너 폴더에서는 처음에 `git fetch`(원격 ref 갱신)를 한 번 했다. 그 밖의 쓰기는 0이다.

## 선택지 · 채택 · 이유
- 가림을 어떻게 잴지: (A) 작업자 방식(같은 자리, 폭만 바꿈) (B) main과 head에서 실제로 놓인 자리. B를 채택했다. REQ 2와 5①이 "main과 나란히"를 요구하기 때문이다.

## Kyu 확인 항목
설계심에서 카드를 Shift+클릭하면 창이 전보다 좁다. [접기]를 누르면 한 줄로 줄고, 닫았다 열어도 접힌 채다. (단, 지금은 펼친 창이 손님 화면을 전보다 더 가린다. 고친 뒤 다시 확인해야 한다.)

## 이연 순증감: 0
새로 미룬 것 0 − 끝낸 미룬 것 0. 작업자가 못 돌린 sim-flow 103을 이번에 돌렸지만, 이연 목록 항목은 아니어서 셈에 넣지 않았다.

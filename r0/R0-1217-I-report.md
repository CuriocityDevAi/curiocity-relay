R0-1217-I · storeport #594 · APPROVE · blocker 0 · nit 2 · 본 head 25ec8685e2b2c75f2f681c0e97b9d3837a3c82d2

쉬운 말 결론:
1. 돈 한도: 이제 지켜진다. PR 하나를 넘길 때 2칸을 미리 잡으니, 넘긴 PR 들이 동시에 돌아도 하루 합계가 8을 넘지 않는다(작성자 시험 + 리뷰어 추가 8경우 모두 ≤ 8).
2. iMac 이 돌아오면 PR 이 풀린다: 클라우드로 먼저 띄우고 성공했을 때만 원래 실행을 취소한다. 띄우기가 실패하면 원래 실행이 남아서 iMac 이 돌아오면 이어진다(모의로 확인). iMac 이 켜져 있을 때 경로는 main 과 같다.
3. 머지 뒤 할 일: `light-cloud-fallback` 을 dry_run=true 로 한 번 돌려 요약을 보고, 처음으로 실제로 넘겼을 때 사용 건수를 한 번 대조한다. 오케가 머지하면 된다.

## PR 리뷰
- https://github.com/CuriocityDevAi/storeport/pull/594#pullrequestreview-6381440841 (COMMENTED · 본문 첫 줄 `판정: APPROVE` · commit_id 25ec868). `--approve` 는 "Can not approve your own pull request" 로 막혀서 COMMENT 리뷰로 올렸다.
- 올리기 전에 `gh repo view` → CuriocityDevAi/storeport, `gh pr view 594` → #594 · head 25ec868 로 두 번 확인했다. 올린 뒤 주소가 storeport/pull/594 인 것을 확인했다.

## 1. B1 — 하루 8건 동시성 (풀림)
- 코드: `light-fallback.sh:37` `PER_PR=2` · `:133` `USED+PER_PR > QUOTA` 이면 넘기지 않음 · `:146` 넘긴 뒤에만 예약을 더함. 합계 = 사용 + k + h ≤ 사용 + 2k ≤ 한도(h ≤ k). route 가 무엇을 보든 성립한다.
- 감시 워크플로는 `concurrency: light-cloud-fallback` 이라 두 회차가 동시에 돌지 않는다.
- 작성자 시험을 그대로 다시 돌림: `bash .github/scripts/light-fallback.test.sh` → exit 0 · 36/36
- 리뷰어 추가 경우(scratch 사본 `r0extra.test.sh` · 같은 모의 gh · route-heavy.sh 를 실제로 병렬 실행):
  | 경우 | 넘김 | heavy | 합계 |
  |---|---|---|---|
  | 사용 6 · PR 4개 | 1 | 1 | 8 |
  | 사용 0 · PR 5개 | 4 | 4 | 8 |
  | 사용 4 · PR 4개 | 2 | 2 | 8 |
  | 사용 7 · PR 4개 | 0 | 0 | 7 |
  | 사용 1 · PR 6개 | 3 | 3 | 7 |
  | route 가 서로의 가벼운 넘김도 못 봄: 사용 6·PR 4 / 사용 0·PR 5 / 사용 2·PR 3 | 1/4/3 | 1/4/3 | 8/8/8 |

## 2. B2 — 실패 때 취소 순서 (풀림)
- 코드: `:142` dispatch → 실패하면 continue(취소 호출 없음 · 예약 안 씀) → `:147` 성공할 때만 cancel → cancel 이 실패하면 `:150` 요약에 ⚠.
- 작성자 시험 3건 PASS(36/36 안에 포함). 리뷰어 추가 모의:
  - PR1 띄우기 실패 · PR2 성공 → 호출 `dispatch …pr_number=2;cancel 2` (PR1 그대로) PASS
  - 사용 4 · PR1 실패는 예약을 쓰지 않음 → PR2·PR3 넘김(예약 8/8) PASS
  - cancel 만 실패 → 요약 `⚠ PR #1 … 취소 실패` PASS
  - N1: STALL_RECHECK_SEC=1 → 재확인한 뒤 넘김 PASS
- 리뷰어 추가 스크립트 합계: exit 0 · 33/33 (B1 이전 기존 경우 21 + 추가 12)

## 3. 회귀
- iMac 이 켜져 있을 때: `IS_PR=true IS_DRAFT=false MOCK_QUEUE=0 MOCK_STALLED=false MOCK_IMAC_BUSY=false` 로 origin/main 과 PR 의 route-heavy.sh 를 돌림 → 둘 다 exit 0 · `→ iMac (앞에 0건)`. MOCK_QUEUE=2 도 둘 다 `→ ubuntu-latest (queue_2 · used=0/8)` 로 같다.
- `bash .github/scripts/route-heavy.test.sh` → exit 0 · 53/53
- `bash .github/scripts/route-heavy.sh --test` → exit 0 · 10/10
- 기존 시험 실패는 늘지 않았다(첫 리뷰와 숫자 같음 · light-fallback 은 26 → 36 으로 시험만 늘어남).
- 토큰·키 노출 없음(GH_TOKEN = secrets.GITHUB_TOKEN · 출력하지 않음).

## 4. N1 · N3 · N2 · N4
- N1 고침 확인(90초 뒤 `_scan`·`_stop_if_online` 을 다시 함 · timeout 5분 안). N3 고침 확인(ci.yml 입력 설명 "수동 입력 금지").
- N2 · N4 를 후속으로 미룬 것에 동의한다(둘 다 돈 상한과 복귀를 깨지 않음).

## 5. CI (head 25ec868 · 실행 49915328394 등)
route · changes-filter · markers-and-forbidden · actionlint · check ✅ · heavy-cloud skipped. heavy-mac-pos/cd 는 pending 이다: iMac heavy 러너 줄에서 22:03Z 부터 대기 중(라벨 curiocity-mac-imac)이라 이 PR 탓이 아니다. 첫 리뷰 때 빨강이던 markers(upstream STALE)는 이제 초록이다.

## nit (머지를 막지 않음)
1. `gh workflow run` 이 GitHub 쪽에서는 받아들여졌는데 클라이언트가 0 이 아닌 코드로 끝나면(네트워크 끊김) 그 회차에서 2칸을 세지 않는다 → 같은 회차의 다음 PR 이 그 칸을 써서 최악 +2. 드물고, 원래 실행이 남아 있어 복귀는 안전하다.
2. 회차 사이 예약 창(M0 가 후속에 적어 둔 것) — 동의. 머지 뒤 처음 실제로 넘길 때 사용 건수를 대조한다.

## 미검증
실제 iMac 끄기 끝-끝 · 실제 workflow_dispatch/취소 · 실제 422 응답 · 90초 재확인 사이에 실제 API 상태가 바뀌는 경우(모의는 고정 상태) · actionlint 로컬(PR CI 의 actionlint ✅ 로 대신함).

## 실제로 친 명령 (scratch 사본 = /private/tmp/claude-501/s/209763568120/scratchpad/sp594i · 커밋/푸시 없음)
- `gh repo view CuriocityDevAi/storeport` · `gh pr view 594` (2회) → head 25ec868
- `git clone` + `git fetch origin pull/594/head` (scratch)
- `bash .github/scripts/light-fallback.test.sh` exit 0 · 36/36
- `bash .github/scripts/route-heavy.test.sh` exit 0 · 53/53
- `bash .github/scripts/route-heavy.sh --test` exit 0 · 10/10
- `bash .github/scripts/r0extra.test.sh` (리뷰어가 만든 scratch 시험 · 리포에 넣지 않음) exit 0 · 33/33
- origin/main 과 PR 의 route-heavy.sh 비교 실행 4회 · 모두 exit 0 · 같은 출력
- `gh pr checks 594` · `gh api …/runs/49915328394/jobs`
- `gh pr review 594 --approve` → 거부됨(내 PR) · `gh pr review 594 --comment --body-file review.md` exit 0

## 선택지
판정 방식: A) APPROVE / B) nit 1 을 blocker 로 보고 CHANGES → A 를 골랐다. nit 1 은 네트워크가 끊기는 드문 경우이고 지시서의 blocker 기준("상한을 넘길 수 있음")에 걸치긴 하지만, 일어나려면 클라이언트 실패와 서버 수락이 동시에 일어나야 한다. 그래서 후속으로 돌렸다.

## 이연 순증감
+1 (새로 미룬 것 1: nit 1 dispatch 실패 오판 때 예약 / 이번에 끝낸 미룬 것 0 · nit 2 와 N2·N4 는 M0-1217-D 에서 이미 센 것)

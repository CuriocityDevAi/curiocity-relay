R0-1217-AC · storeport #602 APPROVE blocker 0 nit 3 · 본 head 28c86050dfe8836f9c1b273cedca00878a7147d0

## 쉬운 말 결론
1. **번호가 엉뚱한 주문에 안 붙나**: 안 붙는다. A 손님이 결제 전에 번호를 넣는 중이면 B 주문의 번호 입력 시작은 "다른 손님 입력 중"으로 거절된다. A 를 결제해도 화면은 A 키패드에 남고, A 가 넣던 번호도 그대로다. 새 검사를 빼면 시험이 빨강이 되는 것도 확인했다.
2. **거절 뒤 B 가 영원히 막히는 길은 없나**: 없다. A 가 Skip · 번호 확인 · 결제 뒤 Skip 중 하나를 하거나, 캐셔가 Reset 을 누르거나, iPad 조회가 끊긴 채 10분이 지나면 B 는 바로 번호 입력을 시작할 수 있다(실측 7/7). 단, iPad 가 켜져 있으면 10분이 지나도 A 입력이 끝나지 않는다. 이때 푸는 길은 Reset 이다(nit 2).
3. **결제 뒤 규칙은 그대로인가**: 그대로다. #584 · #588 · #596 · 화면 점유 시험과 단위 시험이 모두 초록이다.

막힌 것 없음. 코드 수정 · 커밋 없음. heavy-cloud 는 리뷰 시점에 진행 중이었다(미검증 · 머지 전 확인 필요).

## PR 리뷰
- 리포 `CuriocityDevAi/storeport` · PR 602 · 가지 `M0-1217-I` · head 28c86050dfe8836f9c1b273cedca00878a7147d0. 시작할 때와 올리기 직전에 두 번 확인했고, 바뀌지 않았다.
- 주소: https://github.com/CuriocityDevAi/storeport/pull/602#pullrequestreview-6384586874 (storeport/pull/602 맞음 · state COMMENTED · commit_id 28c8605 · 본문 첫 줄 `판정: APPROVE`)
- `gh pr review --approve` 는 "Can not approve your own pull request" 로 거절돼서 COMMENT 리뷰로 올렸다.

## REQ 판정
1. **blocker 1 막힘**: `orchestrator.ts` `start_entry` 형제 검사에 `isPrePayEntryInProgress(s) && s.order_id && s.order_id !== snapshot.order_id` 가 들어갔다. 자기 기록과 같은 주문의 기록은 뺀다. 시나리오 X 는 첫 리뷰 재현을 그대로 따른다. 결제 뒤 진입점 `phone-entry` 는 active 형제를 `new_cart_started` 로 거절하고, `ask-phone-on-display` 는 흐름 상태를 orchestrator 에 맡긴다. 그래서 우회 구멍은 찾지 못했다.
2. **새 영구 잠금 없음**: scratch 시험 y1~y5 로 확인했다(Skip · Reset · 확인 · 결제 뒤 Skip · 조회 끊김 10분). POS 에서 보이는 것은 POS 코드(pos-r0 origin/master `useAskPhoneOnDisplay.ts` · `api/hooks/customer-flow.ts`)를 읽어 확인했다. 서버가 `phone_entry_busy` 를 주면 POS 는 "Display busy / Other order … entering…" 토스트를 띄운다. 그런데 POS 는 실제로 `register_session_id` 만 보낸다. 그러면 서버는 화면에 떠 있는 A 를 대상으로 삼아 `invalid_transition` 을 돌려주고(y7 실측), 토스트는 뜨지 않는다(nit 1).
3. **머지 커밋 깨끗함**: `git diff origin/main...HEAD --stat` 에는 PR 범위 파일 6개만 나온다. `git show --remerge-diff 28c8605` 는 비어 있다(손으로 푼 충돌 없음).

## nit 3
1. POS 실제 경로(register 만 보냄)는 새 busy 검사에 닿지 않고 `invalid_transition` 으로 끝난다. 그래서 B 캐셔에게 안내 토스트가 없다. 안전한 쪽(A 그대로 · B 안 열림)이다. 다음 PR 에서 서버가 `phone_entry_busy` 로 답하게 하거나 POS 가 snapshot_id 를 보내게 하라고 권했다.
2. `lifecycle.ts` 주석은 "10분 TTL 안전망"이라고 하지만, 이는 iPad 조회가 끊겼을 때만 맞다. 조회가 계속되면 A 는 남는다(y6). 그때 푸는 길은 Reset 이다. 주석과 실기 안내를 고치라고 권했다.
3. 거절 뒤 풀리는 경우(y1~y5)를 m0-1217-i 에 시험으로 넣으라고 권했다.

## 실제로 친 명령(새 worktree `~/projects/storeport-sim-wts/R0-1217-AC` · 로컬 임시 DB · 끝나고 worktree 삭제)
| 명령 | 종료 | 합계 |
|---|---|---|
| `pnpm install --frozen-lockfile --prefer-offline` | 0 | — |
| `bash scripts/it.sh m0-1217-i` | 0 | 7/7 |
| `bash scripts/it.sh m1-1214-m` | 0 | 3/3 |
| `bash scripts/it.sh m0-1216-b` | 0 | 2/2 |
| `bash scripts/it.sh cd-occupancy-server` | 0 | 15/15 |
| `bash scripts/it.sh m0-1213-ah` | 0 | 112/112 |
| `pnpm test` (commerce-core) | 0 | 94 suites · 1145 passed · 1 skipped |
| `npx tsc --noEmit` | 0 | 에러 0 |
| 망가뜨리기: `\|\| prePayBusy` 제거 → `it.sh m0-1217-i` (scratch · `git checkout` 으로 복구) | 1 | (x) 만 빨강 · 1 failed / 7 |
| scratch `it.sh r0-1217-ac-scratch` (y1~y7 · 커밋 안 함 · 실행 뒤 삭제) | 0 | 7/7 (y6 관찰: busy 유지 · y7 관찰: invalid_transition) |
| `git merge-tree --write-tree origin/main(1abf75d) HEAD` | 0 | 충돌 없음 · main ⊇ 1abf75d |
| `git show --remerge-diff 28c8605` | 0 | 빈 diff |
| `gh pr checks 602` | — | check · changes-filter · markers-and-forbidden · route · fork e2e-cd-pos 트리거 pass / heavy-cloud in_progress(02:50Z 시작 · 03:40Z 에도 pending) |

로그: `/private/tmp/claude-501/s/793997096708/scratchpad/` (it-*.log · unit.log · tsc.log · mutation.log · scratch.log · r0-1217-ac-scratch.spec.ts · review.md)

## 미검증
- heavy-cloud 결과. 리뷰 시점에 진행 중이었다. 머지 전에 초록인지 확인해야 한다.
- 실제 iPad · POS 앱 화면. POS 코드는 읽어서 판단했고, y7 은 POS 요청 모양을 서버에 직접 보내 확인했다.

## 이연
- 순증감 **+0**: 이번에 끝낸 미룬 것은 0이다. 새로 미룬 것도 0이다. nit 3개는 PR 쪽 권고로만 남겼고 판정에는 영향이 없다.

R0-1217-AY · storeport #613 APPROVE blocker 0 nit 2 · 본 head 5df9224621af7ece8b23017e58b4e0dead629fc5

## 쉬운 말 결론
1. **A 손님 번호는 지켜진다**: 손님 A 가 번호를 넣는 중에 다른 주문 B 의 Ask phone 이 오면 거절된다. 이때 A 화면, 상태, 넣던 번호는 그대로다. 고친 부분을 빼면 시험 6개가 빨강이 된다.
2. **거절된 B 는 다시 할 수 있다**: A 가 Skip 하거나, 캐셔가 Reset 하거나, A 가 번호를 확인하거나, A 결제 뒤 Skip 하고 10초가 지나거나, iPad 조회가 끊긴 채 10분이 지나면 B 가 바로 번호 입력을 시작한다. 다섯 가지 모두 시험으로 확인했다(13/13). 같은 주문의 다시 묻기(Ask again)는 이번 변경에 닿지 않는다.
3. **실제 POS 에 안내가 뜬다(코드 기준)**: POS 의 기존 코드가 서버 응답(`phone_entry_busy` + 주문 id)을 그대로 받아 "Display busy" 토스트를 띄운다. 실기 화면은 미검증이다.

막힌 것 없음. 코드 수정 · 커밋 없음. 같은 계정이라 APPROVE 리뷰는 GitHub 이 막았다. 그래서 COMMENT 리뷰 첫 줄에 `판정: APPROVE` 로 올렸다.

## PR 리뷰
- 리포 `CuriocityDevAi/storeport` · PR 613 · 가지 `M0-1217-W` · head 5df9224621af7ece8b23017e58b4e0dead629fc5. 시작할 때와 올리기 직전에 두 번 확인했고 바뀌지 않았다.
- 리뷰 주소: https://github.com/CuriocityDevAi/storeport/pull/613#pullrequestreview-6390910971 (state COMMENTED · commit_id 5df9224 · `storeport/pull/613` 맞음)

## 판단 근거
1. **거절 조건**: 새 분기는 전이표가 이미 거절한 경우(`!verdict.ok`)에만 탄다. 조건은 `source=pos` + start_entry + 대상이 번호 흐름 중(isPrePayEntryInProgress 또는 isPhoneEntryOpen)이다. 그래서 none · skipped · confirmed 에서 하는 start_entry 는 그대로 통과한다. 여기에는 같은 주문 Ask again, Re-enter, 결제 뒤 건너뜀 10초가 들어간다. 상태는 쓰지 않고 거절 사유만 바뀐다. cd_unresponsive(#609)는 `registers/[id]/snapshot` 라우트에서만 계산하므로 영향이 없다.
2. **풀리는 길**: y1~y5 는 거절과 A 그대로를 먼저 단언한다. 그 뒤 화면이 B 로 바뀌고, register 만 보내는 start_entry 가 ok 이며, B 가 entering 이고 phone_partial 이 null 인지를 단언한다. M0 가 적은 관찰(결제 뒤 Skip 10초 동안 대상이 A)은 skipped 가 받아 주는 전이라 새 분기 밖이다. 이번 변경으로 나빠지지 않는다.
3. **POS**: fork origin/master `components/customer-display/useAskPhoneOnDisplay.ts:42-45` 는 `!res.ok && reason==='phone_entry_busy'` 이면 "Display busy" 와 `Other order ${entering_order_id} entering…` 를 띄운다. 서버 라우트는 200 + `entering_order_id` 로 내린다.

## nit 2
1. A 입력 중에 같은 주문 A 의 캐셔가 Ask phone 을 다시 누르면 "Other order <A> entering…" 토스트가 뜬다. 자기 주문을 "다른 주문"이라고 부르는 셈이다. 예전에는 조용한 invalid_transition 이었고, 거절된다는 점은 같다.
2. `entering_order_id` 는 내부 order id 라서 캐셔가 읽기 어렵다(기존부터 있던 문제).

## 실제로 친 명령 (새 worktree `~/projects/storeport-sim-wts/R0-1217-AY` · 로컬 임시 DB · 끝나고 worktree 삭제)
| 명령 | 종료 | 합계 |
|---|---|---|
| `pnpm install --frozen-lockfile --prefer-offline` | 0 | — |
| `bash scripts/it.sh m0-1217-i` | 0 | 13/13 |
| `bash scripts/it.sh m0-1217-j-cd-offline-unlock` | 0 | 2/2 |
| `bash scripts/it.sh m0-1216-b-handover-during-entry` | 0 | 2/2 |
| `bash scripts/it.sh cd-occupancy-server` | 0 | 15/15 |
| `pnpm test` (commerce-core) | 0 | 95 suites · 1159 passed · 1 skipped |
| `npx tsc --noEmit` | 0 | 에러 0 |
| 망가뜨리기: orchestrator.ts 를 origin/main 으로 덮은 뒤 `it.sh m0-1217-i`, 그다음 `git checkout` 으로 복구 | 1 | 6 failed / 13 = (r) · y1 · y2 · y3 · y4 · y5 |
| `git merge-tree --write-tree origin/main HEAD` | 0 | 충돌 없음 (tree 891463c) |
| `gh pr checks 613` | — | check · changes-filter · markers-and-forbidden · route · fork e2e-cd-pos 트리거 = pass / heavy-cloud skipping / heavy-mac-cd · heavy-mac-pos = pending |
| `gh pr review 613 --approve` | 실패 | 본인 PR 승인 불가 → `gh pr review 613 --comment` 종료 0 |

로그: `/private/tmp/claude-501/s/407488580849/scratchpad/logs/` (install · it-*.log · unit.log · tsc.log · mutation.log) · 리뷰 본문 `/private/tmp/claude-501/s/407488580849/scratchpad/review.md`

## 미검증
- heavy-mac-cd · heavy-mac-pos: 리뷰 시점에 pending 이었다. 머지 전에 초록인지 확인해야 한다.
- 실제 iPad · POS 화면의 토스트. POS 코드만 읽어서 판단했다.

## 이연
- 순증감 **+0**: 이번에 끝낸 미룬 것 0개, 새로 미룬 것 0개. nit 2개는 PR 리뷰에 권고로만 남겼다.

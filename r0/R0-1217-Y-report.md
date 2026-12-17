R0-1217-Y · storeport #602 CHANGES blocker 1 nit 3 · 본 head 87f02a6aeb15dd34c5f8618bf1d67415d7e080ba

## 쉬운 말 결론
1. **번호가 엉뚱한 주문에 붙나**: PR 이 겨냥한 길(A 입력 중 → B 결제 화면 · 오가기 · Reset · Skip · 확인)은 막혔다. 그런데 새 길이 하나 생겼다: A 가 결제 전에 번호를 넣는 중에 B 에서도 `Ask phone` 을 누르고 A 를 결제하면, 손님 화면이 A 키패드에서 B 키패드로 넘어간다. A 손님이 번호를 다시 치면 B 주문에 붙는다. 화면이 넘어가는 것은 실측했고, 번호가 실제로 B 에 붙는 끝단은 코드로만 판단했다.
2. **결제 버튼이 영원히 잠기나**: 아니다. Reset 이 잠긴 결제 버튼 바로 옆에 같은 조건으로 보이고(POS `app/checkout/[draftOrderId].tsx:135` · `:407`), 한 번 누르면 풀린다. 두 주문이 같이 입력 중이면 두 번 누른다.
3. **결제 뒤 규칙은 그대로인가**: 기존 시험은 모두 초록이다. 다만 위 경우에는 결제 뒤 입력 중인 손님 화면을 결제 전 주문이 가져가고, 그 결제 전 주문의 결제 버튼이 풀린다. main 에서는 A 가 화면을 지키므로 이 PR 이 만든 회귀다(11-29 "진행 중이면 손님 화면은 건드리지 않는다"와 어긋남).

막힌 것 없음. 코드 수정 · 커밋 없음.

## PR 리뷰
- 리포 `CuriocityDevAi/storeport` · PR 602 · 가지 `M0-1217-I` · head 87f02a6aeb15dd34c5f8618bf1d67415d7e080ba (시작 · 올리기 직전 두 번 확인, 바뀌지 않음)
- 주소: https://github.com/CuriocityDevAi/storeport/pull/602#pullrequestreview-6383817329 (storeport/pull/602 맞음 · state COMMENTED · commit_id = 87f02a6 · 본문 첫 줄 `판정: CHANGES`)
- `gh pr review --request-changes` 는 "Can not request changes on your own pull request" 로 거절돼서 COMMENT 리뷰로 올렸다.

## blocker 1 — 결제 전 입력 중(rank 0.5)이 결제 뒤 입력 중(rank 1)보다 앞선다
- 순서: A 결제 전 start_entry + 7자리 → B 결제 화면 → `POST /admin/pos/customer-flow {start_entry, B}` = 200 ok(orchestrator 의 busy 검사는 paid 형제만 봄) → A 결제.
- PR: 화면 **B** entering · A partial 이 화면에서 사라짐 · cd_occupant=B in_progress · B 결제 버튼 **풀림**.
- main(lifecycle/service 를 main 것으로 바꿔서): 화면 **A** entering · partial 0812000 유지 · occupant A · B 막힘.
- 장바구니만 오가도 계산대 1대에서 같은 일이 생긴다. PR 리포트가 "새로 미룸 1"로 넘긴 "결제 전 두 주문이 다 입력 중"이 바로 이 문제의 입구다.
- 권장 고침: (가) orchestrator `start_entry` busy 검사에 `isPrePayEntryInProgress` 형제를 넣어 `phone_entry_busy` 로 거절한다. (나) 필요하면 결제 뒤 입력 중(phone_deferred 아님)을 0.5 보다 앞에 둔다. 시나리오 X 시험도 추가한다(main 초록 · PR 빨강 확인함).

## nit 3
1. 망가뜨리기(rank 0.5 줄 삭제)를 잡는 시험은 6개 중 (a) 하나뿐이다. 시나리오 X 를 넣으면 더 단단해진다.
2. 주석에는 "시간 초과로 끝내지 않는다"고 했지만, 결제 전 기록은 기존 active 10분 TTL 로 expired 된다(코드 읽기 · 미검증). 영구 잠금을 막는 쪽이라 문제는 아니지만 주석과 리포트에 적어 둘 것.
3. `m1-1214-m` 기대값 변경은 정당하다. 화면이 A 에 남으니 snapshot_id 없는 옛 요청도 A 로 가고, B=null 검사도 그대로 있다. 준비 단계에서 서버 기록으로 행을 찾는 것도 시험이 지키던 것을 약하게 하지 않는다. blocker 를 (가)로 고치면 `setCustomerFlow` 우회 줄의 주석만 맞추면 된다.

## REQ 1 순서 판정(한 줄)
결제 전 0.5 가 "우회 결제돼 아직 화면에 안 오른 대기 주문(1)"보다 앞서는 것은 결정과 맞다. "이미 화면에서 입력 중인 결제 주문(1)"보다 앞서는 것은 11-29 와 어긋난다(blocker).

## 실제로 친 명령(새 worktree `~/projects/storeport-sim-wts/R0-1217-Y` · 로컬 임시 DB · 끝나고 worktree 삭제)
| 명령 | 종료 | 합계 |
|---|---|---|
| `bash scripts/it.sh m0-1217-i` | 0 | 6/6 |
| `bash scripts/it.sh m1-1214-m` | 0 | 3/3 |
| `bash scripts/it.sh m0-1216-b` | 0 | 2/2 |
| `bash scripts/it.sh cd-occupancy-server` | 0 | 15/15 |
| `bash scripts/it.sh m0-1213-ah` | 0 | 112/112 |
| `pnpm test` (commerce-core) | 0 | 93 suites · 1138 passed · 1 skipped |
| `npx tsc --noEmit` | 0 | 에러 0 |
| 망가뜨리기: rank 0.5 줄 삭제 → `it.sh m0-1217-i` (scratch · 복구함) | 1 | 1 failed / 6 |
| scratch `it.sh r0-1217-y-scratch` (PR) | 1 | X 빨강 · Y(대조) 초록 |
| 같은 scratch · main lifecycle/service 로 바꿔서 | 0 | 2/2 |
| `gh pr checks 602` | 0 | check · changes-filter · markers · route · fork 트리거 · heavy-cloud pass / heavy-mac-cd · heavy-mac-pos pending |
| `git merge-tree --write-tree origin/main(9c2fc96) HEAD` | 0 | 충돌 없음 |

로그: `/private/tmp/claude-501/s/414110928106/scratchpad/` (it-*.log · unit.log · mutation.log · scratch.log · scratch-main.log · r0-1217-y-scratch.spec.ts · review.md)

## 미검증
- 실제 iPad · POS 앱 화면(서버 값에 POS 판정식을 적용해 판단).
- blocker 에서 A 손님 번호가 실제로 B 주문에 확정되는 끝단(CD 앱 동작은 코드 추론).
- heavy-mac-cd · heavy-mac-pos 결과(리뷰 시점 pending).

## 이연
- 순증감 **0**: 새로 미룬 것 0 · 끝낸 것 0. blocker 는 PR 에서 고칠 일로 넘김. PR 이 미뤘던 "결제 전 두 주문 동시 입력"은 미룰 수 없다고 판정했고, 그 일은 PR 쪽 몫이다.

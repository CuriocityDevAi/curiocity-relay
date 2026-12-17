R0-1217-AM · storeport #610 CHANGES · blocker 1 nit 1 · 재현 합계 320(목표 320) · 본 head b20829017972c95953bd7e9b574a43c7700133df

쉬운 말 결론
1. **지난 구멍은 막혔습니다.** 지난 리뷰의 재현(도중 죽음 → 재시도 때 조회 실패 → r2)은 이제 합계 320 · 빚 0 입니다(이전 420). 조회가 두 번 연속 실패해도 320 이고, 같은 포인트를 두 번 깎지 않습니다.
2. **새 구멍이 하나 있습니다.** 첫 시도부터 장부 조회가 실패했습니다. 그 사이 손님 잔액이 늘었고, 그 뒤 같은 환불이 재시도됩니다. 이때 이미 현금으로 덜 돌려준 60 을 포인트로 또 깎아 손님이 **380** 을 냅니다(적립 320 보다 60 많음). main 도 380 이지만, 이 PR 이 다루는 "조회 실패 뒤 재시도" 경로라서 blocker 로 봤습니다. 고치기는 한 줄이고, scratch 로 넣어 보니 시험이 모두 초록이었습니다.
3. **아직 머지하면 안 됩니다.** 위 한 줄과 재현 시험이 들어오면 APPROVE 할 수 있습니다. CI heavy-mac 둘은 아직 pending(미검증)입니다.

## PR 리뷰
- 올리기 전 두 번 확인: `gh repo view` → `CuriocityDevAi/storeport` · `gh pr view 610` → `610 M1-1217-S b20829017972c95953bd7e9b574a43c7700133df`(발부 head 와 같음 · 시작할 때와 올리기 직전 모두 확인).
- `gh pr review 610 --comment --body-file …/review.md` → exit 0. 같은 계정이라 request-changes 가 막히므로 COMMENT 로 올렸습니다. 본문 첫 줄은 `판정: CHANGES` 입니다.
- 리뷰 주소: https://github.com/CuriocityDevAi/storeport/pull/610#pullrequestreview-6386270608 (state COMMENTED · commit_id = 본 head · 주소에 `storeport/pull/610` 이 있음 · 첫 줄 확인)

## blocker 1 — 자리표시 재시도 때 덜 돌려준 현금을 포인트로 한 번 더 깎음 (380 > 320)
- 원인: `recover.ts` 의 `toDebit = Math.max(0, Math.min(requested, balanceBefore))` 가 withheld(이미 현금으로 정산한 몫)를 빼지 않습니다. 평소에는 미리보기 직후라 withheld = requested − 잔액이어서 맞습니다. M1-1217-U 의 (가)는 자리표시를 재계산하는데, 그 재시도가 늦게 오면 그 사이 잔액이 늘어 requested 전부를 깎습니다.
- S5: r1 첫 시도 조회 실패(60) → 잔액 +1,000 → r1 재시도(160 깎음) → r2 160 → 380
- S4: r1 첫 시도 조회 실패 → 잔액 +1,000 → r2(260) → r1 재시도(60 깎음) → 380
- 비교: 이전 head 38481ee 는 S4 · S5 가 320(no-op 이라서) · main 은 380. main 대비 새 손해는 아닙니다.
- 호출처: pos-refund step 의 ref 는 receipt_id, return route 의 ref 는 return_id 입니다. 같은 영수증 재전송으로 같은 ref 재시도가 실제로 생깁니다.
- 제안: alreadyWritten 이 없을 때 `toDebit = Math.max(0, Math.min(requested - withheld, balanceBefore))` + S4/S5 재현 시험.

## nit 1
- (가) 재조회가 또 실패하면 entries 는 되돌리지만, basis.requestedBefore · withheldBefore · claimedBefore 는 되돌리지 않습니다. 곧바로 idemResult 로 나가서 지금은 해가 없습니다.

## 새 순서 scratch (커밋 안 함 · `~/curiocity-live/r0-1217-am-logs/zz-r0-am.unit.spec.ts`)
| 순서 | 이 head | 38481ee | main |
|---|---|---|---|
| S1 도중 죽음 → 조회 실패 2연속 → r2 | 320 | 420 | 320 |
| S2 도중 죽음 → 조회 실패 → 재시도 성공(alreadyWritten · 다시 안 깎음 · 장부 100) → 또 재시도 → r2 | 320 | 420 | 320 |
| S3 도중 죽음 + 조회 실패 · r2 도 조회 실패 → 둘 다 재시도 | 320 | 320 | 478 |
| S4 첫 시도 조회 실패 → 잔액↑ → r2 → r1 재시도 | **380** | 320 | 380 |
| S5 첫 시도 조회 실패 → 잔액↑ → r1 재시도 → r2 | **380** | 320 | 380 |
| 제안 한 줄 넣은 이 head | S1~S5 모두 320 | | |

## 실제로 친 명령 (워크트리 `~/curiocity-live/storeport-wts/R0-1217-AM` · detached b208290 · 로컬 임시 DB · 로그 `~/curiocity-live/r0-1217-am-logs/`)
| 명령 | 종료 | 합계 |
|---|---|---|
| `pnpm install --frozen-lockfile --prefer-offline` | 0 | — |
| R0-1217-AI 재현 `npx jest zz-r0-probe` (REQ 1) | 0 | 1/1 · 합계 320 · 장부 260 · 빚 0 |
| 새 순서 `npx jest zz-r0-am` · 이 head | 1 | 3 passed · 2 failed (S4 · S5 380) |
| 같은 시험 · recover.ts 를 38481ee / origin/main 으로 바꿔서 (되돌림) | 1 / 1 | 위 표 |
| 제안 한 줄 scratch + `pnpm test` (되돌림) | 0 | 97 suites · 1163 passed · 1 skipped |
| `npx jest recover-ledger-guard` | 0 | 15/15 |
| `npx jest preview-recover-restore` | 0 | 4/4 |
| `bash scripts/it.sh m0-1212-i` | 0 | 30/30 |
| `bash scripts/it.sh m1-1217-k` | 0 | 4/4 |
| `bash scripts/it.sh m0-1217-l` | 0 | 2/2 |
| `bash scripts/it.sh refund-recover` | 0 | 30 + 6 |
| `pnpm test` (commerce-core · scratch 뺀 상태) | 0 | 95 suites · 1157 passed · 1 skipped |
| `npx tsc --noEmit` | 0 | 오류 0 |
| `git merge-tree --write-tree origin/main HEAD` (main 167eefc) | 0 | 충돌 없음 |
| `gh pr checks 610` (13:33 WIB) | — | check · changes-filter · markers-and-forbidden · route pass · heavy-cloud skipping · heavy-mac-pos/cd pending |
- REQ 3 그대로여야 할 것(평소 260 · M0-1217-L 도중 죽음 260 · 조회 실패 단독 320 · 같은 ref max 160 · 미리보기 = 실제 160)은 recover-ledger-guard 와 preview-recover-restore 의 해당 시험이 모두 초록입니다.
- 워크트리는 깨끗합니다(scratch 시험은 로그 폴더로 옮김 · recover.ts 되돌림 · 변경 0줄). 코드 수정 · 커밋 · push 는 없습니다.

## 미검증
- CI heavy-mac-pos · heavy-mac-cd: 13:33 WIB 에 pending 이었습니다. 판정이 CHANGES 라서 다음 head 에서 다시 확인해야 합니다.
- 실제 POS · 개발 서버는 쓰지 않았습니다. 잔액이 늘어나는 순서는 단위 시험 모형에서만 재현했습니다.

## 선택지 · 채택 · 이유
- 선택지: (A) S4/S5 는 main 과 같으니 APPROVE 하고 후속 일로 넘김 (B) CHANGES.
- 채택: B. 고정 머리의 blocker 기준 "손님이 적립보다 더 내는 경우가 남음"에 해당합니다. 이번 리뷰의 질문("조회 실패 뒤 재시도해도 320 인가")에도 S5 가 직접 380 으로 답합니다. 고치기는 한 줄이고, 단위 시험 전체가 초록인 것을 scratch 로 확인했습니다.

## 이연 순증감
- 이번에 새로 미룬 것 1(nit 1 · basis 되돌리기) − 이번에 끝낸 미룬 것 1(R0-1217-AI nit 1 · 같은 ref 재시도 no-op → 이제 나머지 몫을 걷음, 시험 541줄 초록) = **0**
- blocker 1 은 미룬 것이 아니라 PR #610 재작업입니다.

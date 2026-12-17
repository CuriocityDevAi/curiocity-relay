R0-1217-AD · storeport #607 APPROVE blocker 0 nit 2 · 본 head 7fda483ba8945584d105628244feaa1d358b71ab
- **미리보기와 실제가 같습니다.** 회수 기록만 사라진 주문을 환불할 때 미리보기 부족분은 이제 320 으로, 실제 회수와 같습니다(예전 640). 손님은 현금을 320 덜 받지 않습니다. 고친 줄을 빼면 시험 3곳이 빨강이 됩니다.
- **평소 환불 금액은 그대로입니다.** 기록이 있는 회수는 되살리지 않으므로, 안 죽은 환불은 main 과 같은 숫자입니다(장부 260 · 미리보기 160). 미리보기는 DB 에 아무것도 쓰지 않습니다.
- **손님 돈 · 포인트가 잘못 빠지는 새 길은 없습니다.** 남긴 두 가지(nit)는 둘 다 실제로는 닿기 어렵습니다. 하나는 손님이 덜 받는 쪽이 아니고, 다른 하나는 main 에서도 같은 동작입니다.

## PR 리뷰
- 리포 · PR 을 두 번 확인했습니다: `gh repo view` → `CuriocityDevAi/storeport` · `gh pr view 607` → `607 M2-1217-AA 7fda483ba8945584d105628244feaa1d358b71ab` (발부 때 head 와 같음 · 올리기 직전에 다시 확인).
- `gh pr review --approve` 는 "Can not approve your own pull request" 로 막혔습니다(exit 1). 그래서 COMMENT 리뷰로 올렸고, 본문 첫 줄은 `판정: APPROVE` 입니다.
- 리뷰 주소: https://github.com/CuriocityDevAi/storeport/pull/607#pullrequestreview-6384920464 (state COMMENTED · commit_id = 본 head · 주소에 `storeport/pull/607` 이 있는 것 확인 · 본문 첫 줄 확인)

## 실측 (새 워크트리 `~/curiocity-live/storeport-wts/R0-1217-AD` = PR head · 로컬 Postgres 임시 DB · 끝나고 워크트리 지움)
| REQ | 명령 | 종료 | 합계 |
|---|---|---|---|
| 4 | `pnpm install --frozen-lockfile` | 0 | — |
| 4 | `npx jest preview-recover-restore` | 0 | 3/3 |
| 4 | `npx jest recover-ledger-guard` | 0 | 8/8 |
| 4 | `npx tsc --noEmit` | 0 | 오류 0 |
| 1·3 | `bash scripts/it.sh m0-1212-i` | 0 | 30/30 |
| 1·2 | `bash scripts/it.sh m0-1217-l` | 0 | 2/2 (base 시험은 이 PR 에서 안 바뀜 · crash 미리보기 160 = 실제 160) |
| 4 | `bash scripts/it.sh m1-1217-k` | 0 | 4/4 |
| 2 | `bash scripts/it.sh refund-recover` | 0 | 30 + 6 |
| 4 | `bash scripts/it.sh link-earn` | 0 | 7/7 |
| 4 | `pnpm test` (commerce-core 단위) | 0 | 95 묶음 · 1149 통과 · 1 건너뜀 |
| 4 | 망가뜨리기(커밋 안 함 · `git checkout` 으로 되돌림 · status 깨끗): 미리보기의 `restoreUnrecordedRecovers` 호출 삭제 → `jest preview-recover-restore` / `it.sh m0-1212-i` / `it.sh m0-1217-l` | 1 · 1 · 1 | 3/3 실패 · 1 실패 29 통과(미리보기부족분 **640** ≠ 320) · 1 실패 1 통과(crash) → 잡습니다 |
| 4 | `git merge-tree --write-tree origin/main HEAD` (main 65434d9 · #602 머지 뒤) | 0 | 충돌 없음 |
| 4 | `gh pr checks 607` (11:15 WIB) | — | changes-filter · check · markers-and-forbidden · route · **heavy-mac-cd pass**(1m21s) · heavy-cloud skipping · **heavy-mac-pos pending(미검증)** |

로그: `~/curiocity-live/r0-1217-ad-logs/` (summary.txt · unit-* · tsc · it-* · unit-all · mut-* · review.md)

## 판정 근거
- REQ 1 미리보기 = 실제: 두 길이 같은 순서로 돕니다. `loadRecoverBasis` → `restoreUnrecordedRecovers` → `pointsToRecover(basis, refunded + withheldBefore + 이번 금액)`. 차이는 `currentRef` 하나입니다(미리보기 null · 실제 = 이번 ref). 새 ref 로 환불하는 평소 길(영수증 id 또는 타임스탬프)에서는 결과가 같습니다. 미리보기는 DB 에 쓰지 않습니다. 되살리기는 장부 · 빚을 읽고 메모리의 basis 만 바꿉니다. 조회가 실패하면 경고만 남기고 main 과 같은 동작으로 돌아가므로 지금보다 나빠지지 않습니다.
- REQ 2 평소 환불: 기록에 있는 ref 는 `known` 으로 걸러져 되살리지 않으므로, 안 죽은 경우 basis 는 바뀌지 않습니다. `noteFromMeta` 는 `requested` 가 null 이거나 ""일 때만 바뀝니다. recover.ts 는 늘 숫자를 적습니다. 옛 줄(meta 없음 · requested undefined → 전에도 NaN → null)의 해석은 그대로입니다.
- REQ 3 시험 기대 변경: 예전 재현(320 을 `reference_id:"test"` 로 되돌려 줌)은 실제로 생기지 않는 상태였고, 기대값 640 은 버그를 굳힌 값이었습니다. 새 재현(기록만 지움 · 장부 줄 남음)은 실제 도중 죽음 상태입니다. 미리보기 = 실제 요구 = 못 거둠 = 덜 돌려준 돈 = 320 을 직접 단언하고, 망가뜨리면 640 으로 빨강이 됩니다. (가) 채택은 옳습니다.
- nit 1: Void 처럼 같은 ref 로 다시 하는 경우, 장부를 쓴 뒤 기록 전에 프로세스가 죽고 다시 시도하면 미리보기와 실제가 어긋납니다. 미리보기는 자기 줄을 "앞선 회수"로 되살리고, 실제는 `alreadyWritten` 으로 보고 되살리지 않습니다. 그래서 미리보기 요구가 작아지고, 그 차이는 덜 돌려준 돈이 아니라 빚으로 갑니다. 손님이 덜 받는 쪽은 아니고, main 은 같은 경우 더 많이 뺍니다. 회수 step 은 돈이 움직인 뒤 workflow 끝에 돌기 때문에 실제로는 닿기 어렵습니다. 코드를 읽어서만 판단했고 미검증입니다.
- nit 2: 같은 조회가 `recoverForOrder` 안에서는 try 로 감싸져 있지 않습니다. DB 읽기가 실패하면 미리보기 부족분만큼 덜 돌려줬는데 회수 · 기록은 남지 않습니다. main 과 같은 동작이고, 기록용으로 남깁니다.

## 미검증
- heavy-mac-pos 는 11:15 WIB 기준 pending(시작 전 대기)이었습니다. 머지 전에 오케가 초록을 확인해야 합니다. 나머지 CI 와 heavy-mac-cd 는 pass 입니다.
- nit 1 은 코드 읽기로만 판단했고, 시험으로 재현하지 않았습니다.
- 실제 POS · 개발 서버 · Railway · Xendit 는 쓰지 않았습니다.

## 선택지 · 채택 · 이유
- 선택지: (A) heavy-mac-pos 를 기다린 뒤 판정 (B) 지금 APPROVE 하고 CI 미검증을 적음.
- 채택: B. 상한이 60분이고, 머지는 CI 초록 뒤 오케가 합니다. 로컬에서 같은 묶음(it 5개 · 단위 전체 · tsc)을 모두 초록으로 확인했습니다.

## 이연 순증감
- 이번에 끝낸 미룬 것 0건(리뷰만 · 대상 이연은 머지 때 셈).
- 이번에 새로 미룬 것 0건(nit 1 · 2 는 기록용 · 손님 손해 없음 · nit 2 는 main 과 같음).
- 순증감 = **0**

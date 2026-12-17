R0-1217-AI · storeport #610 CHANGES blocker 1 nit 1 · 본 head 38481eef9786d8ebf390d41e67aea1c2dff8c1c5
- **장부를 읽지 못해도 덜 돌려준 현금은 기록됩니다.** 이 경우 다음 환불까지 합한 손님 부담은 320 으로 맞습니다. 다만 하나가 겹치면 틀립니다. 같은 환불이 장부에 적힌 뒤 죽고, 다시 시도할 때 장부 읽기가 실패하는 경우입니다. 이때 손님은 **420 을 냅니다(적립 320 보다 100 많음)**. main 은 같은 경우 320 이므로, 이 PR 이 만든 새 손해입니다 → CHANGES.
- **같은 환불을 다시 시도해도 두 번 걷지 않습니다.** max(입력, 장부 메모)는 손님에게 불리해지지 않고, 미리보기와 실제가 같습니다(160). 이 고침을 빼면 시험 2개가 빨강이 됩니다.
- **평소 환불 숫자는 그대로입니다**(장부 260 · 미리보기 160). 로컬 시험은 모두 초록입니다. CI heavy-mac-pos/cd 는 12:29 WIB 에 아직 pending 이라 미검증입니다.

## PR 리뷰
- 올리기 전에 두 번 확인했습니다: `gh repo view` → `CuriocityDevAi/storeport` · `gh pr view 610` → `610 M1-1217-S 38481eef9786d8ebf390d41e67aea1c2dff8c1c5`. 시작할 때와 올리기 직전 모두 발부 head 와 같았습니다.
- `gh pr review --request-changes` 는 "Can not request changes on your own pull request" 로 막혔습니다(exit 1). 그래서 COMMENT 리뷰로 올렸고(exit 0), 본문 첫 줄은 `판정: CHANGES` 입니다.
- 리뷰 주소: https://github.com/CuriocityDevAi/storeport/pull/610#pullrequestreview-6385648687 (state COMMENTED · commit_id = 본 head · 주소에 `storeport/pull/610` 이 있음 · 첫 줄 확인)

## blocker 1 — 같은 ref 도중 죽음 + 재시도 때 조회 실패 → 420 > 320
- 무슨 일이 생기나: r1 장부에서 100 을 깎은 뒤 죽습니다. 재시도에서 조회가 실패하면 `recordWithheldOnly` 가 r1 을 requested 60 으로 기록합니다. 그러면 r1 이 entries 에 있으므로 이후 조회에서 `known` 으로 걸러지고, r1 장부 줄(요구 160 · 깎은 100)이 되살려지지 않습니다. 결국 다음 환불은 260 을 요구합니다.
- 실측(scratch 시험 · 커밋 안 함 · `~/curiocity-live/r0-1217-ai-logs/zz-r0-probe.unit.spec.ts`):
  - PR: 재시도 기록 requested 60 → r2 요구 260 · 장부 360 · 빚 0 · 합계 60+360 = **420**
  - main recover.ts: 재시도가 던짐 → r2 요구 160 · 장부 260 · 합계 **320**
- 제안: (가) idempotent 확인에서 `ledger_lookup_failed` 줄은 끝난 것으로 보지 않습니다. 다시 조회해 성공하면 그 줄을 정상 계산으로 바꿔 씁니다. `alreadyWritten` 이 있으면 다시 깎지 않습니다. (나) 다른 방법으로, 되살리기에서 그런 줄을 장부 값으로 교체합니다. 어느 쪽이든 재현 시험을 같이 넣어야 합니다.

## nit 1
- 조회 실패로 기록한 뒤 같은 ref 재시도는 no-op 입니다. 그래서 그 환불의 나머지 몫(100)은 다음 회수가 있어야만 걷힙니다(가게 손해 · 손님 손해 아님). 위 (가)로 같이 풀립니다.

## REQ 판정 근거
- REQ 1: 조회 실패 · withheld>0 · mode 없음 → 깎지 않고 빚도 없이 기록만 남깁니다. withheld 0 이거나 mode all/catch_up 이면 던집니다. 다음 회수 합계는 320 입니다(단위 시험). 겹치는 경우만 위 blocker 입니다.
- REQ 2: requested 는 "실제 현금 refunded + withheld" 기준입니다. max 는 첫 시도에서 정말 덜 돌려준 몫만 되돌리고 빚을 줄이는 쪽이라, 손님에게 불리한 경우를 찾지 못했습니다. M0-1217-L 도중 죽음 260 과 겹쳐도 it 2/2 입니다. preview 를 고치지 않은 판단도 맞습니다. 미리보기(currentRef null)는 같은 ref 줄을 앞선 회수로 되살려 부족분 0 이고, 실제는 요구 160 · 빚 0 으로 같습니다.

## 실제로 친 명령 (워크트리 `~/curiocity-live/storeport-wts/R0-1217-AI` · detached 38481ee · 로컬 임시 DB · 로그 `~/curiocity-live/r0-1217-ai-logs/`)
| 명령 | 종료 | 합계 |
|---|---|---|
| `pnpm install --frozen-lockfile --prefer-offline` | 0 | — |
| `npx jest recover-ledger-guard` | 0 | 12/12 |
| `npx jest preview-recover-restore` | 0 | 4/4 |
| `bash scripts/it.sh m0-1212-i` | 0 | 30/30 |
| `bash scripts/it.sh m0-1217-l` | 0 | 2/2 |
| `bash scripts/it.sh m1-1217-k` | 0 | 4/4 |
| `bash scripts/it.sh refund-recover` | 0 | 30 + 6 |
| `bash scripts/it.sh link-earn` | 0 | 7/7 |
| `pnpm test` (commerce-core) | 0 | 95 suites · 1154 passed · 1 skipped |
| `npx tsc --noEmit` | 0 | 오류 0 |
| 망가뜨리기: withheld max → 입력값만 (scratch · 되돌림) | 1 | 2 failed / 16 → 시험이 잡음 |
| 겹침 재현 scratch · PR | 1 | 420 ≠ 320 |
| 겹침 재현 scratch · main recover.ts | 0 | 320 |
| `git merge-tree --write-tree origin/main HEAD` (main e6d580e) | 0 | 충돌 없음 |
| `gh pr checks 610` (12:29 WIB) | — | check · changes-filter · markers-and-forbidden · route pass · heavy-cloud skipping · heavy-mac-pos/cd pending(시작 전) → **미검증** |
- 워크트리는 깨끗합니다(scratch 파일을 뺐고 recover.ts 를 되돌림 · 변경 0줄). 코드 수정 · 커밋은 없습니다.

## 미검증
- CI heavy-mac-pos · heavy-mac-cd: 12:29 WIB 에 pending 이었습니다. 끝까지 기다리지 않았습니다(판정이 CHANGES 라서 다음 head 에서 다시 확인해야 함).
- 실제 POS · 개발 서버 · Railway 는 쓰지 않았습니다.

## 선택지 · 채택 · 이유
- 선택지: (A) 겹침은 드무니 APPROVE 하고 nit 으로 남김 (B) CHANGES.
- 채택: B. 발부의 blocker 기준인 "회수 합계가 적립 초과"에 해당하고, main(320)보다 나빠지는 새 길입니다. 고치기도 작습니다(idempotent 확인 한 곳).

## 이연 순증감
- 이번에 새로 미룬 것 1건(nit 1 · M1 재작업 때 (가)로 같이 풀 수 있음) − 이번에 끝낸 미룬 것 0건 = **+1**
- blocker 1 은 미룬 것이 아니라 PR #610 재작업입니다.

M1-1217-V · 착지 · storeport PR #610 · S4/S5 합계 320/320(목표 320) · 새 head 0c36a99

## 쉬운 말 결론
- 장부 조회가 첫 시도부터 실패한 환불을 나중에 다시 하면, 현금으로 덜 돌려준 60 을 포인트로 또 깎아 손님이 380 을 냈습니다. 이제 320 만 냅니다(빚 0).
- 리뷰가 제안한 한 줄을 그대로 넣었습니다. 회수할 때 이미 현금으로 정산한 몫을 빼고 깎습니다. 리뷰 nit 1(재조회가 또 실패할 때 basis 되돌리기)도 같이 고쳤습니다.
- 기존 시험과 통합 시험은 모두 초록입니다. CI 의 heavy-mac 두 줄은 15분 기다렸는데도 시작하지 않아 미검증입니다.

## 바뀐 것 (가지 M1-1217-S · 커밋 0c36a99 · 부모 b208290)
- `apps/commerce-core/src/lib/loyalty/recover.ts`:
  - `alreadyWritten` 이 없을 때 `toDebit = Math.max(0, Math.min(requested - withheld, balanceBefore))` 로 바꿨습니다.
  - nit 1: 자리표시 재시도에서 재조회가 또 실패하면 자리표시와 함께 위에서 뺀 `basis.requestedBefore · withheldBefore · claimedBefore` 도 되돌립니다.
- `apps/commerce-core/src/lib/loyalty/__tests__/recover-ledger-guard.unit.spec.ts`: S5 · S4 시험 2개를 더했습니다(describe "M1-1217-V").
- 새 파일은 없습니다. 고정 머리 목록 밖의 파일은 건드리지 않았습니다. PR #610 본문에 "R0-1217-AM 고침" 절과 precheck 를 붙였습니다.

## S4 · S5 빨강 → 초록 (32,000 결제 · 적립 320 · 잔액 100 · 덜 돌려준 60)
| 시험 | b208290 | 0c36a99 |
|---|---|---|
| S5 · r1 조회 실패 → +1,000 → r1 재시도 → r2 | 380 (r1 이 160 깎음) | 320 · 빚 0 |
| S4 · r1 조회 실패 → +1,000 → r2(260) → r1 재시도 | 380 (r1 이 60 깎음) | 320 · 빚 0 |

## 실제로 친 명령 · 종료 코드 · 합계 (워크트리 ~/curiocity-live/storeport-wts/M1-1217-V · apps/commerce-core)
로그 폴더: ~/.hub-runner/reports/m1/M1-1217-V/logs/
| 명령 | 종료 | 합계 | 로그 |
|---|---|---|---|
| `npx jest recover-ledger-guard` (시험만 넣고 고치기 전) | 1 | 2 failed(S4 · S5) · 15 passed | red.log |
| 합계 측정 scratch `zz-probe` · b208290 recover.ts | 0 | S5 380 · S4 380 (빚 0) | probe-b208290.log |
| 같은 scratch · 고친 recover.ts | 0 | S5 320 · S4 320 (빚 0) | probe-fixed.log |
| 망가뜨리기: `- withheld` 를 뺌 (scratch · 커밋 안 함 · 되돌림) | 1 | S4 · S5 2 failed · 15 passed | sabotage.log |
| `npx jest recover-ledger-guard` | 0 | 17/17 | green.log |
| `npx jest preview-recover-restore` | 0 | 4/4 | preview.log |
| `bash scripts/it.sh m0-1212-i` | 0 | 30/30 | it-m0-1212-i.log |
| `bash scripts/it.sh m0-1217-l` | 0 | 2/2 | it-m0-1217-l.log |
| `bash scripts/it.sh m1-1217-k` | 0 | 4/4 | it-m1-1217-k.log |
| `bash scripts/it.sh refund-recover` | 0 | 30/30 + 6/6 | it-refund-recover.log |
| `bash scripts/it.sh link-earn` | 0 | 7/7 | it-link-earn.log |
| `pnpm test` (commerce-core) | 0 | 95 suites · 1159 passed · 1 skipped | pnpm-test.log |
| `npx tsc --noEmit` | 0 | 오류 0 | tsc.log |
| `git merge origin/main` | 0 | Already up to date (충돌 없음) | — |
| `npm run check:pr` (리포 루트) | 0 | PASS=5 FAIL=0 | check-pr.log |
| `git push origin HEAD:M1-1217-S` | 0 | b208290..0c36a99 (14:23 WIB) | — |
| `gh pr checks 610` (14:28 → 14:38 WIB, 30초마다 확인) | — | check · changes-filter · markers-and-forbidden · route pass · heavy-cloud skipping · heavy-mac-pos · heavy-mac-cd pending → **미검증** | — |

그대로여야 할 시험(평소 260 · 미리보기 160 · M0-1217-L 260 · 조회 실패 단독 320 · 도중 죽음 → 재시도 조회 실패 320 · 두 번 연속 실패 320 · 같은 ref max 고침 160)은 위 17/17 · 4/4 안에서 모두 초록입니다.

## 선택지 · 채택 · 이유
- (가) 리뷰 제안대로 한 줄 `requested − withheld` 를 모든 경로에 적용 · (나) 자리표시 재시도 경로에서만 withheld 를 빼기.
- 채택 (가): 평소 경로에서는 withheld 가 미리보기 때 requested − 잔액이라 계산 결과가 같습니다. 그리고 "현금으로 이미 낸 몫은 포인트로 다시 깎지 않는다" 는 규칙을 한 곳에서 지킵니다.
- nit 1 은 같은 파일의 몇 줄이라 미루지 않고 함께 고쳤습니다.

## 이연 순증감
- 새로 미룬 것 0 − 끝낸 미룬 것 0(nit 1 은 미루지 않고 이번에 고침) = **0**
- 열린 일: heavy-mac-pos · heavy-mac-cd CI 결과(iMac 줄 대기)는 오케가 머지 전에 확인해야 합니다.

M1-1217-S · 착지 · storeport PR #610 · 회수 조회 실패 · 같은 ref 재시도
- **장부 읽기가 실패해도 덜 돌려준 현금은 기록에 남습니다.** 예전에는 기록 없이 사라져 다음 환불이 포인트를 또 걷었습니다(손님이 낸 합계 379 > 적립 320). 이제 합계 320 입니다. 장부 · 빚은 건드리지 않습니다.
- **같은 환불을 다시 시도해도 첫 시도에서 덜 돌려준 돈을 잊지 않습니다.** 리뷰는 "손님 불리 아님"으로 봤지만, 시험으로 재현하니 빚 59 가 더 생겼습니다(손님 불리). 그래서 고쳤고, 이제 빚 0 이고 미리보기 160 = 실제 160 입니다.
- **평소 환불은 그대로입니다**(장부 260 · 미리보기 160). 로컬 확인은 모두 초록입니다. CI 의 heavy-mac-pos · heavy-mac-cd 는 리포트를 쓸 때까지 대기 중(시작 전)이었고 **미검증**입니다. 머지 전에 오케가 초록을 확인해야 합니다.

## PR
- https://github.com/CuriocityDevAi/storeport/pull/610 · 가지 `M1-1217-S` · head `38481eef9786d8ebf390d41e67aea1c2dff8c1c5` · origin/main 131dd71 위 · 머지하지 않음
- 워크트리 `~/curiocity-live/storeport-wts/M1-1217-S` · 로컬 Postgres 임시 DB(it.sh 가 실행마다 고유 DB 를 만듦)

## 바뀐 것 (recover.ts · recoverForOrder 의 되살리기 조회 부분)
- nit 2: `restoreUnrecordedRecovers` 가 던지고 이번 환불에 withheld > 0 이면, 깎지도 빚을 만들지도 않고 `{requested: withheld, recovered: 0, uncollected: withheld, withheld, ledger_lookup_failed: true}` 만 기록합니다. withheld 가 0 이거나 mode(all/catch_up)면 예전처럼 던집니다(손님이 낸 것이 없음).
- nit 1: withheld = max(입력, 장부 줄 note 의 withheld(alreadyWritten)). 손님에게 유리한 쪽으로만 바뀝니다. preview-recover.ts 는 ref 를 몰라 고치지 않았습니다.

## 실측 (로그 `~/curiocity-live/m1-1217-s-logs/`)
| 명령 | 종료 | 합계 |
|---|---|---|
| `pnpm install --frozen-lockfile` | 0 | — |
| `npx jest recover-ledger-guard` (고친 뒤) | 0 | 12/12 (+4) · unit-guard.log |
| `npx jest preview-recover-restore` | 0 | 4/4 (+1) · unit-preview.log |
| 재현: nit 1 고침 전 `npx jest recover-ledger-guard` | 1 | 1 failed (requested 159 · 빚 59) · unit-guard-nit2only.log |
| 망가뜨리기 ① nit 2 고침 뺌 (scratch · 커밋 안 함) | 1 | 1 failed (`db down` 던짐 = main) · mut-nit2.log |
| 망가뜨리기 ② nit 1 고침 뺌 (scratch · 커밋 안 함) | 1 | 2 failed · mut-nit1.log |
| `bash scripts/it.sh m0-1212-i` | 0 | 30/30 |
| `bash scripts/it.sh m0-1217-l` | 0 | 2/2 (안 죽은 경우 장부 260 · 도중 죽음 260) |
| `bash scripts/it.sh m1-1217-k` | 0 | 4/4 |
| `bash scripts/it.sh refund-recover` | 0 | 6/6 |
| `bash scripts/it.sh link-earn` | 0 | 7/7 |
| `pnpm test` (commerce-core 단위) | 0 | 95 suites · 1154 passed · 1 skipped · unit-all.log |
| `npx tsc --noEmit` | 0 | 오류 0 · tsc.log |
| `npm run check:pr` (커밋 뒤) | 0 | PASS=5 FAIL=0 · check-pr.log |
| PR CI | — | changes-filter · check · markers-and-forbidden · route = pass · heavy-cloud skipping · **heavy-mac-pos · heavy-mac-cd pending (미검증)** |

## 선택지 · 채택 · 이유
- 선택지: (A) 단계 실패로 올려 workflow 가 재시도/보상 (B) 덜 돌려준 몫만 회수 기록에 메모 (C) 조회 없이 예전처럼 깎기.
- 채택: B. 호출자 4곳이 모두 오류를 삼켜서 A 는 파일 범위 밖을 고쳐야 합니다. C 는 같은 돈을 두 번 깎을 수 있습니다.
- B 는 손님이 현금으로 낸 회수만 적습니다. 그래서 다음 회수가 나머지만 걷습니다.

## 미검증 · 남은 것 (기록용)
- CI heavy-mac-pos · heavy-mac-cd: 대기 중(시작 전)이었습니다.
- `loadRecoverBasis`(주문 읽기 자체)가 실패하면 여전히 던집니다. 주문을 못 읽으면 기록도 못 씁니다. 다만 깎지도 않으므로 손님이 두 번 손해 보지는 않습니다.
- 장부 조회 실패와 같은 ref 도중 죽음이 겹치는 경우(둘 다 드묾): 그 ref 의 장부 줄은 나중에 되살려지지 않습니다. 시험하지 않았습니다.
- 실제 POS · 개발 서버 · Railway · Xendit 는 쓰지 않았습니다(서버 내부 · 시험으로 판정).

## 이연 순증감
- 이번에 끝낸 미룬 것 2건: R0-1217-AD nit 1 · nit 2
- 이번에 새로 미룬 것 0건(위 "남은 것" 두 줄은 기록용이고 손님 손해는 없음)
- 순증감 = **−2**

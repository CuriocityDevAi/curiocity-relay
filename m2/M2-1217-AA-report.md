M2-1217-AA · 착지 · storeport PR #607 · 환불 미리보기 = 실제 회수(장부 줄 되살리기)
- **미리보기와 실제가 같아졌습니다.** 회수 기록만 사라지고 장부 줄은 남은 주문에서 미리보기 부족분이 640 → 320 이 되어, 실제 회수 요구(320)와 덜 돌려준 돈(320)이 같습니다. 이제 손님이 현금을 320 덜 받지 않습니다. NET 도중 죽음 경우도 미리보기 319 → 160(실제 160)입니다.
- **평소 환불 금액은 그대로입니다.** 안 죽은 경우는 장부 260 · 미리보기 160 으로 main 과 같습니다. 회수 규칙 · 적립 · PIN · DB 구조 · POS 는 바꾸지 않았습니다.
- **고친 줄을 빼면 시험이 잡습니다.** 미리보기의 되살리기 호출을 빼면 단위 3개 · 통합 2묶음이 빨강입니다. `noteFromMeta` 의 null 처리를 빼면 단위 1개가 빨강입니다.

PR: https://github.com/CuriocityDevAi/storeport/pull/607 · 가지 `M2-1217-AA` · head `7fda483ba8945584d105628244feaa1d358b71ab` · base origin/main 1abf75d · 머지 안 함

## 실측 (워크트리 `~/curiocity-live/storeport-wts/M2-1217-AA` · 로컬 Postgres 임시 DB)
| REQ | 명령 | 종료 | 합계 |
|---|---|---|---|
| 1 | main 코드 + 바뀐 시험 · `bash scripts/it.sh m0-1212-i` | 1 | 29/30 · 미리보기 부족분 **640** · 실제 요구 320 · 못 거둠 320 · 덜 돌려준 돈 **640** (M2-1217-T 실측과 같음) |
| 1 | main 코드 + 바뀐 시험 · `bash scripts/it.sh m0-1217-l` | 1 | 1/2 · `{"base":[260,160],"crash":[260,319]}` · 미리보기 319 ≠ 실제 160 |
| 3 | `npx jest recover-ledger-guard` | 0 | 8/8 |
| 3 | `npx jest preview-recover-restore` (새 단위) | 0 | 3/3 |
| 3 | `bash scripts/it.sh m0-1212-i` | 0 | 30/30 |
| 3 | `bash scripts/it.sh m0-1217-l` | 0 | 2/2 · `{"base":[260,160],"crash":[260,160]}` |
| 3 | `bash scripts/it.sh m1-1217-k` | 0 | 4/4 |
| 3 | `bash scripts/it.sh refund-recover` | 0 | 30 + 6 |
| 3 | `bash scripts/it.sh link-earn` | 0 | 7/7 |
| 3 | `pnpm test` (commerce-core 단위) | 0 | 95 묶음 · 1149 통과 · 1 건너뜀 |
| 3 | `npx tsc --noEmit` | 0 | 오류 0 |
| 3 | 망가뜨리기 1(커밋 안 함 · 되돌림): 미리보기의 `restoreUnrecordedRecovers` 호출 삭제 · 단위 / it m0-1212-i / it m0-1217-l | 1 · 1 · 1 | 단위 3/3 실패 · 1 실패 29 통과 · 1 실패(crash 319) → 잡음 |
| 3 | 망가뜨리기 2(커밋 안 함 · 되돌림): `noteFromMeta` null 처리 삭제 · 단위 | 1 | 1 실패 2 통과 → 잡음 |
| 3 | `pnpm run check:pr` | 0 | PASS=5 FAIL=0 |
| 3 | `git merge-tree --write-tree origin/main HEAD` (main 1abf75d) | 0 | 충돌 없음 |
| 3 | `gh pr checks 607` (10:38 WIB) | — | changes-filter · check · markers-and-forbidden · route pass · heavy-cloud skipping · **heavy-mac-cd · heavy-mac-pos 진행 중(미검증)** |

로그: `~/curiocity-live/m2-1217-aa-logs/` (main-it-*, it-*, unit-*, mut1-*, mut2-*, tsc, check-pr)

## 건드린 파일 (고정 머리 목록 안)
- `apps/commerce-core/src/lib/loyalty/preview-recover.ts`: `previewRecoverForOrder` 가 `restoreUnrecordedRecovers(container, order_id, basis, null)` 를 거칩니다(실패는 경고만).
- `apps/commerce-core/src/lib/loyalty/recover.ts`: 머리 주석을 사실에 맞추고(nit 1), `noteFromMeta` 가 `requested` 가 null 이거나 비어 있으면 옛 줄 추정으로 가게 했습니다(nit 2).
- `integration-tests/loyalty/m0-1212-i-refund-recover-api.spec.ts`: "회수 기록이 없는 주문" 시험의 재현과 기대값만 바꿨습니다. 단언은 "미리보기 부족분 = 실제 요구 = 못 거둔 포인트 = 덜 돌려준 돈 = 320 · 빚 0" 입니다.
- `integration-tests/loyalty/m0-1217-l-net-recover-crash.spec.ts`: crash 경우에 미리보기 = 실제 = 160 단언을 넣었습니다.
- `src/lib/loyalty/__tests__/preview-recover-restore.unit.spec.ts`: 새 단위 시험 1파일입니다.

## 선택지 · 채택 · 이유
- 선택지: (가) m0-1212-i 기대 부족분을 실제와 같은 320 으로 (나) 재현에서 장부 줄도 지워 640 유지.
- 채택: (가). 재현도 실제 도중 죽음 상태(기록만 지움 · 장부 줄 남음 · 남은 320 다 씀)로 바꿨고, 인위적인 `reference_id:"test"` 되돌림은 뺐습니다.
- 이유: (나)는 고친 길을 시험하지 않습니다. (가)는 실제 상태에서 미리보기 = 실제를 직접 단언합니다.

## 미검증
- PR CI heavy-mac-cd · heavy-mac-pos 는 리포트를 쓸 때 진행 중이었습니다(#605 기준 약 40분). 결과는 오케가 확인해야 합니다.
- 실제 POS · 개발 서버 · Railway · Xendit 는 쓰지 않았습니다. 서버 내부 고침이라 Kyu 실기는 없습니다.

## 이연 순증감
- 이번에 끝낸 미룬 것 1건(plan.json held order 5 의 ② · #605 리뷰 nit 1 · 2 포함 · 머지 때 종결).
- 이번에 새로 미룬 것 0건.
- 순증감 = **−1**

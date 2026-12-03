PR storeport#533 · fork#334 · relay 3d2ae433a · 4곳 R- 0 ✓ · display_id 0 ✓ · 설계심 닉네임 idr-seed 가 orderNumberModule.setNickname("SIM") 호출 · 테스트 receipt-lines 50/50 · receipt-view-model 15/15 · CD screens 12/12 · commerce-core pos-settings 31/31 · fork 1319 passed

# M2-1203-A — 영수증 번호 정리 (Queue #N + Order {긴 번호} 2개만)

## 원장 대사

- Kyu 결정 2026-12-03 08:26·08:41 — `curiocity-relay/ledger/decision-receipt-numbers-20261203.md`
- 정본 스펙 — `curiocity-relay/specs/domain/order-number.md` (§1~§3 갱신 · §1.5 변경 이력)
- 설계 계획 — `curiocity-relay/plans/receipt-single-source-20261127.md` (렌더러 4곳 대사표)
- 진단 — storeport #530 (위=pos_order_num · 아래=display_id 폴백 · "Queue 1 vs Order 2" 재현)

## 4곳 대사표 (파일:줄 · 전/후)

| 영역 | 파일 | 전 | 후 |
| --- | --- | --- | --- |
| **프린터** (ESC/POS) | `storeport/packages/receipt-lines/src/resolve-receipt-lines.ts` + `storeport/docs/testing/receipt-escpos-printer-*.txt` (5종) + `fork/lib/printer/receipt-escpos.ts` | `No. R-261127-0012` · `Order #42` (중복) · `Original No. R-...` · QR caption `No. R-...` | 위 `Queue #42` (pos_order_num) · 아래 `Order PIM26B1042` · 환불은 `Original Order PIM26B1042` · QR caption=null |
| **POS ReceiptCard** | `fork/components/receipt/ReceiptCard.tsx:267-290` · `fork/lib/receipt-custom-id.ts` | `No. {receipt.receipt_no}` · `Original: No. {parent_receipt_no}` · QR 아래 `No. {receipt_no}` · `resolveCustomDisplayId` display_id 폴백 | R- 라인 전부 제거 · `Original Order {cid}` · QR 캡션 없음 · display_id 폴백 금지 |
| **손님 화면** (CD) | `storeport/apps/customer-display/src/screens/ReceiptScreen.tsx:351-355,426-433` + `storeport/packages/receipt-view-model/src/receipt-view.ts` | `${labels.order} ${topOrderNumber}` (i18n) · 하단은 숫자만 · display_id 폴백 | 위 `Queue ${topOrderNumber}` (영어 고정) · 아래 `Order ${bottomOrderNumber}` · display_id/fallbackOrderNumber 폴백 제거 |
| **Admin 미리보기** | `storeport/apps/commerce-core/src/admin/routes/pos-settings/components/ReceiptPreview.tsx:82-92,169-182` · `SettingImpactPreviewModal.tsx` | 위 `Order {topOrderNumber}` · 하단은 숫자만 · display_id 폴백 | 위 `Queue {topOrderNumber}` · 아래 `Order {bottomOrderNumber}` · 폴백 금지 |

## 설계심 닉네임 (REQ 3)

- **원인**: `sim/apps/meros-pos-cd/seed/idr-seed.ts` 가 레지스터 세션만 만들고 `order_number` 모듈의 매장 닉네임을 설정하지 않아 `order_custom_display_id` = null → 영수증 아래 `Order` 줄이 조용히 숨겨지고, CD/POS 비교(walkthrough M-order-match)에서 긴 번호가 뜨지 않음.
- **처방 (1줄)**: relay PR 에서 `idr-seed.ts` 에 `orderNumberModule.setNickname(base.stock_location_id, "SIM")` 호출 추가. 실패 시 fail-loud. **app-level fixture (매니페스트 range · `sim/apps/meros-pos-cd/seed/idr-seed.ts`) 에만 두고 코어 storeport 는 미터치.**

## 회귀 단언 (4곳 공통 — "R- 0 · display_id 0 · 번호 2개")

`packages/receipt-lines/tests/parity.test.ts`:
- **M2-1203-A: 어떤 kind 에도 'R-YYMMDD' 패턴/'No. R-' 텍스트 없음 (sale)** — passed
- **M2-1203-A: 맨 위 Queue #N 1개 · 아래 Order {cid} 1개 · display_id 0 (sale)** — passed

`packages/receipt-lines/tests/resolve-receipt-lines.test.ts`:
- Queue # + Date + Cashier 는 유지, `No. ` / `Order #` TextLine 금지 — passed
- 아래 center "Order PIM26B1042" 1개 — passed
- void/refund: `Original No. R-` 제거 → `Original Order PIM26B1042` — passed
- shape stability: 아래 Order center 가 footer 직전에 1개 — passed

`fork/__tests__/m1-1127-h-receipt-escpos-r2.test.ts`:
- `R-YYMMDD` 패턴 미노출 · `Order #N` 메타 줄 미노출 (pos_order_num=100/215) — passed
- `Original No. R-` 제거 — passed

`fork/__tests__/m3-1124-n-custom-display-id-priority.test.ts`:
- `order_display_id` 폴백 금지 (both custom null → null · "Order ..." 줄 생략) — passed

설계심 walkthrough — `sim/verify/kyu-walkthrough.spec.mjs` M-order-match 재정의:
- 더 이상 "Order #N" 가짜 매칭 안 함 · `Queue #(\d+)` 와 긴 번호 `([A-Z]{2,4}-?\d{2}[0-9A-C]\d{3,5})` 를 각각 POS=CD 로 어설트. `fixme:S5` 해제.

## PR

| 리포 | PR | 브랜치 | 범위 |
| --- | --- | --- | --- |
| **storeport** | https://github.com/CuriocityDevAi/storeport/pull/533 | `fix/m2-1203-a-receipt-numbers` | view-model + CD + Admin + receipt-lines + baseline 5종 + 테스트 |
| **fork** | https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/334 | `fix/m2-1203-a-receipt-numbers` | ReceiptCard + receipt-custom-id + receipt-escpos + vendored receipt-lines sync + 테스트 |
| **relay (명세)** | 직접 push (main) — `3d2ae433a` | — | specs/domain/order-number.md · specs/screens/customer-display.md · specs/screens/pos-payment-flow.md · sim/verify/kyu-walkthrough.spec.mjs · sim/apps/meros-pos-cd/seed/idr-seed.ts |

## 스샷

CD 결제 완료 영수증 3종 (`apps/customer-display/screenshots/` · `receipt-same-as-pos.spec.ts` 통과):
- `m0-1125-c-receipt-cash.png` · 위 `Queue #7` · 아래 `Order PIM26B1042`
- `m0-1125-c-receipt-split.png` · 위 `Queue #7` · 아래 `Order PIM26B1042`
- `m0-1125-c-receipt-qris.png` · 위 `Queue #7` · 아래 `Order PIM26B1042`

본 러너 공간에 복제 (gitignore 됨 · 러너 저장소에서 접근): `~/.hub-runner/reports/m2/M2-1203-A/screenshots/*.png`.

프린터/POS/Admin 은 코드 경로 `packages/receipt-lines/tests/parity.test.ts` byte-equal 로 검증 — baseline 파일 `docs/testing/receipt-escpos-printer-*.txt` 5종이 실제 프린터 출력물의 정본. Admin 은 `ReceiptPreview.tsx` 가 공용 뷰모델을 그대로 소비하므로 CD 와 동일한 규칙 자동 반영. 로컬 Admin UI 스샷은 e2e 확장으로 후속 추가 예정.

## 테스트 요약

```
storeport @storeport/receipt-lines        · 50 passed (parity 5종 byte-equal + 회귀 2종)
storeport @storeport/receipt-view-model   · 15 passed (display_id 폴백 금지 어설션 포함)
storeport customer-display src tests      · 12 passed
storeport commerce-core pos-settings unit · 31 passed
storeport typecheck (영향 패키지 4개)     · clean
fork tests                                · 1319 passed · 6 expected fail · 3 todo
fork typecheck (receipt/printer 영역)     · clean (pre-existing unrelated 에러만)
naming-check                              · PASS (meros 매치 = 0)
```

## 머지 후 후속 (fork 측)

storeport #533 머지 → fork PR #334 에 commit 1개 추가 (small):
1. `lib/receipt-lines/{currency,index,line-types,render-text,resolve-receipt-lines,snapshot-types}.ts` 를 storeport main 의 새 HEAD 로 재복사.
2. `lib/receipt-lines/index.ts` 의 `RECEIPT_LINES_VENDORED_FROM` 을 새 SHA 로 bump.
3. `__tests__/m1-1127-m-receipt-lines-sync.test.ts` 의 `RECEIPT_LINES_VENDORED_FROM === 'd890f626'` 어설션도 새 SHA 로 갱신.

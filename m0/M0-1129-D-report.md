PARTIAL · PR #494 · 리허설 queue 대기(10분 상한 내 미완)

# M0-1129-D · QRIS CD 영수증 서버 데이터 = Cash 와 동일

- **PR**: https://github.com/CuriocityDevAi/storeport/pull/494
- **브랜치**: `fix/M0-1129-D-qris-receipt-parity`
- **HEAD**: `b4e96bdd00fb7e8ca83e2f01f3d8c69b9a99b22e` (origin/main rebase 완료)
- **상태**: PARTIAL — 코드·테스트·precheck 모두 PASS, 리허설만 queue 대기

## 분기별 RED / GREEN 로그

| 검사 | main (fix 전) | 브랜치 (fix 후) |
|---|---|---|
| `integration-tests/pos/qris-receipt-parity.spec.ts` (신규) | **FAIL 2 / 2** (아래 diff) | **PASS 2 / 2** (18.8s) |
| `cd-full-flow` | — | PASS 8 / 8 (22.0s) |
| `cd-parallel-pay` | — | PASS 15 / 15 (19.4s) |
| `cd-pos-screen-sync` | — | PASS 7 / 7 (18.6s) |
| `cd-pos-sync-m0-1129-c-race` | — | PASS 2 / 2 (35.1s) |
| `cd-pos-sync-v3` | — | PASS 3 / 3 |
| `cd-pos-sync-v4-next-customer` | — | PASS 4 / 4 (14s) |
| `cd-pos-sync-v4-pos-chip-skipped` | — | PASS 3 / 3 (31s) |
| `cd-pos-sync-v4` | — | PASS 20 / 20 (25s) |
| `pos-qris-simulate` | — | PASS 12 / 12 |
| `tenders` (Cash/Card/QRIS 바이트 패리티) | — | PASS 99 / 99 (77s) |
| 단위 (`TEST_TYPE=unit`) | — | PASS 894 / 894 (29.6s · 75 suites) |
| `pnpm typecheck` (apps/commerce-core) | — | PASS |
| `bash scripts/naming-check.sh` | — | PASS |
| `node scripts/feature-map-check.mjs` | — | PASS (내 신규 파일은 `pos-tenders-fulfill` glob 커버) |
| `bash scripts/precheck.sh` (= `npm run check:pr`) | — | PASS 5 / 5 (rebase 후 origin/main 최신) |

**RED 로그 (`qris-receipt-parity` on main)**:

```
FAIL integration-tests/pos/qris-receipt-parity.spec.ts (25.886 s)
    M0-1129-D · QRIS 결제 영수증 서버 데이터 = Cash 와 동일
      ✕ 같은 주문 (Iced Tea 15,000 · PB1 10%) Cash 와 QRIS 의 CD receipt 비교: 결제수단 줄만 다름 (6598 ms)
      ✕ QRIS 경로도 store 헤더 · PB1 · items 단가·receipt_no 를 전부 갖춘다 (직접 가드) (7909 ms)
```

**GREEN 로그 (fix 후 브랜치)**:

```
PASS integration-tests/pos/qris-receipt-parity.spec.ts (44.21 s)
    M0-1129-D · QRIS 결제 영수증 서버 데이터 = Cash 와 동일
      ✓ 같은 주문 (Iced Tea 15,000 · PB1 10%) Cash 와 QRIS 의 CD receipt 비교: 결제수단 줄만 다름 (1470 ms)
      ✓ QRIS 경로도 store 헤더 · PB1 · items 단가·receipt_no 를 전부 갖춘다 (직접 가드) (4949 ms)
Tests:       2 passed, 2 total
```

## Cash vs QRIS receipt JSON 비교 요약

### main (수정 전) · 첫 번째 테스트 실패 diff

```diff
@@ items[0] (Iced Tea 15,000 · PB1 10%) @@
      {
-       "total": 15000,      // Cash 영수증 — 세전 (정답)
+       "total": 16500,      // QRIS 영수증 — PB1 10% 포함된 세금 포함 값 (버그)
        "unit_price": 15000,
        "quantity": 1,
        "discount": 0,
      }

@@ snapshot.receipt @@
-   "payment_method": "cash",    // Cash
+   "payment_method": "qris",    // QRIS (정답 — 이 줄만 다르면 OK)
```

두 번째 테스트 (direct 가드) 는 `qrisReceipt` 가 `.items / .receipt_no / .store.address / .tax` 를 아예 안 담아 `toBeTruthy()` 에서 실패 — CD 영수증이 "결제수단 Cash · 로고 공란 · PIM 번호 공란 · 품목가 모순" 으로 떴던 **Order #230 실기 1:1 재현**.

### 수정 후 Cash·QRIS 동치 블록 (normalize 제거 전 양쪽 동일)

```json
{
  "items": [
    { "title": "Iced Tea", "unit_price": 15000, "total": 15000, "quantity": 1, "discount": 0, "variant_title": null }
  ],
  "subtotal": 15000,
  "tax":           { "label": "PB1", "rate_pct": 10, "amount": 1500, "show": true },
  "service_charge": null,
  "grand_total": 16500,
  "store": {
    "name": "",                                    // store_name 은 pos_settings 에 저장 창구 없음 (아래 "store.name 공란 원인" 참조)
    "address": "Jl. Kemang Raya 55, Jakarta",
    "logo_url": null                               // (설정 누락 · 아래 "로고 공란 원인" 참조)
  },
  "receipt_no":              "R-YYMMDD-NNNN",      // 양쪽 각자 mint · 값은 다르나 **존재** 는 동일
  "cashier":                 null,                 // 테스트가 cashier_user_id 를 안 심어서 양쪽 null (일관)
  "labels": {"subtotal":"Subtotal","total":"TOTAL",...},
  "order_type": "takeaway",
  "tenders": [
    {"method":"cash","amount":16500,"received_amount":20000,"change":3500} // Cash
    // OR
    {"method":"qris","amount":16500,"issuer":null,"reference_no":"pr_test_..."} // QRIS
  ]
}
```

normalize (tenders[*].method · receipt_no · issued_at · order_display_id · register_session_id · payment_method · qr_string 제거) 후 Cash ↔ QRIS 가 **1:1 deep-equal** → 테스트 PASS.

## 로고 공란 원인 (코드 수정 아님)

`store.logo_url` 이 Cash 경로에서도 `null` 이었던 것은 `pos_settings.logo_url` 이 settings row 에 **저장 안 됐기 때문**. tenders/route.ts 와 xendit/route.ts 두 경로 모두 `(settings.logo_url as string) ?? null` 을 흘리는데, admin PUT `/admin/pos/settings` 가 `logo_url` 을 받긴 하지만(STORE_PATCH_KEYS 포함 · `http(s):// 접두 검증`) 테스트 매장은 애초에 등록된 적이 없다. **Order #230 (오케 매장)** 쪽도 마찬가지일 가능성 — admin 에 로고 URL 미등록 → `settings.logo_url = undefined` → `store.logo_url = null` → CD 가 그 줄 숨김.

**조치 (코드 수정 아님 · 설정)**: 매장 담당자가 Admin → POS 설정에서 `logo_url` 에 `https://...` URL 을 저장하면 즉시 반영. tenders · xendit 두 경로가 **같은 소스** (`pos_settings.logo_url`) 를 읽으므로 한 번 저장되면 양쪽 영수증에 동시 등장.

참고: `store.name` 이 `""` 로 떠 있는 것도 **설정 누락** (M0-1105-F 이후 settings PUT 에 `store_name` 키 창구가 없어 pos_settings 에 저장할 수단이 없다). 다만 이 PR 범위는 "두 경로 동치"이므로, Cash 와 QRIS 모두 **동일하게** 빈 문자열을 흘린다 → 이 PR 로 해결되는 영역 밖. 후속 라운드 (예: pos_settings PUT 에 `store_name` 허용 또는 Store 엔티티 연계) 가 필요.

## 변경 요약

- **신규** `apps/commerce-core/src/api/admin/pos/_shared/receipt-snapshot.ts` (162줄)
  - `buildPosReceiptSnapshot({container, order, settings, tenderList, cashierUserId, registerSessionId, orderType, preorder, delivery, overrides})` → `Record<string, unknown>`
  - 품목 `line_total` = **세전** (`item.subtotal - item.discount_total`) 고정. Medusa 의 `item.total` 은 PB1 tax_lines 가 들어가면 세금 포함 값으로 바뀌어 "품목 16,500 vs Subtotal 15,000" 괴리가 나던 뿌리.
- **수정** `apps/commerce-core/src/api/admin/pos/orders/[id]/tenders/route.ts`
  - inline `receiptSvc.buildSnapshot(...)` 호출 → helper 위임. items 로컬 정의 삭제 (helper 가 담당).
- **수정** `apps/commerce-core/src/api/hooks/payment/xendit/route.ts`
  - QRIS webhook 이 helper 를 사용해 full snapshot (pb1 · service_charge · store.address · cashier · discount_total · tax_total · receipt header/footer/logo_mode) 로 `createReceiptForOrder` + `patchSnapshotReceiptByOrder` 양쪽 수행. `order.metadata.cashier_user_id` 복원, `register_session_id` metadata 복원, `pos_totals` override 로 전달.
- **신규** `apps/commerce-core/integration-tests/pos/qris-receipt-parity.spec.ts` (361줄 · 2 tests)
- **수정** `apps/commerce-core/src/api/admin/pos/orders/[id]/tenders/__tests__/snapshot-total-field.unit.spec.ts`
  - 공용 helper 이관을 가드. tenders/route.ts 는 `line_total:` 금지, helper 쪽은 `OrderLineForReceipt` + `line_total:` 유지.

## 리허설 (CD fork master `e2e-cd-pos`)

- **디스패치 1** (`storeport_sha=f1d02a8c` · PR head 리베이스 전): run 46206561669 → **cancelled** (디스패치 2 가 force-push 로 올라오면서 concurrency 로 취소됨).
- **디스패치 2** (`storeport_sha=b4e96bdd` · PR head 리베이스 후): run 46206825896 → **pending** (self-hosted `curiocity-mac` heavy 풀 concurrency 대기). 10분 상한 내 in_progress 로 전이하지 않음 → **미검증**.
- 링크: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/46206825896

리허설 결과 확인 후 머지 가능 여부 판단 필요. 본 PR 은 자체 CI (`heavy-mac`) 대기 중이며 `check` · `markers-and-forbidden` · `route` · `changes-filter` · `ci-mirror-main` PASS.

## 보존 가드 (실행 확인)

- Cash·Card 영수증 출력 (바이트 그대로) : tenders.spec.ts 99/99 PASS (receipt 조립 byte diff 없음 — helper 가 old inline 과 동일 shape)
- 적립 계산 (loyalty-earn-on-paid) : unit 894/894 PASS (loyalty snapshot/earn/preview 가드 포함)
- #492 · #493 동작 (M0-1129-B · M0-1129-C) : cd-pos-sync-m0-1129-c-race 2/2 PASS · phone-entry route 가드 포함

## 처리하지 않은 것 (후속 후보)

- `store_name` 이 pos_settings PUT 창구에 없어 `store.name=""` 으로 떨어지는 것 — 범위 밖 (양쪽 경로 동치).
- workflows/pos-refund · pos-return · pos-fulfill · pos-void 는 자체 `receiptSvc.buildSnapshot` 호출 유지 (refund/return 경로는 이 PR 범위 밖. 필요 시 별도 라운드로 helper 적용 가능).
- admin 에 로고/스토어 이름 등록 안내 — 운영 담당자 TODO.

## processes

- `commerce-core.pos-tenders-fulfill`
- `commerce-core.payment-providers`
- `commerce-core.receipt`

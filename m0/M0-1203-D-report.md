R049 해소(PR#234·M0-1105-BI·2026-11-12) · R052 해소(PR#209·M0-1105-AG·2026-11-11) · relay commit c42de0bc0

## git remote
origin https://github.com/CuriocityDevAi/storeport.git (fetch)
origin https://github.com/CuriocityDevAi/storeport.git (push)

## R049 — 건네기 전 전액 환불 → reservation 유령

**판정: 해소**

- 수정: PR #234 (M0-1105-BI) · `fix/m0-1105-bi-refund-ghost-xendit-webhook` · merged 2026-11-12T16:35Z
- 수정 파일: `apps/commerce-core/src/workflows/pos-refund/steps/cancel-if-unshipped.ts` (신설)
  - `cancelIfUnshippedStep:35` — `orderModule.cancel(order_id)`
  - `cancelIfUnshippedStep:44-59` — `inventoryModule.deleteReservationItems(resIds)`
  - 조건: `has_shipped_fulfillment=false` (미출고 주문만)
- #BB-refund · #BB-stale: PR #232 에서 `it.failing` → PR #234 에서 일반 `it` 반전

실측 (2026-12-03 10:16 로컬 Postgres · HEAD 2c6b08e5):
```
PASS refund-ghost-reservation.spec.ts (47.556 s)
  ✓ #BB-void   (11983 ms)
  ✓ #BB-return (5804 ms)
  ✓ #BB-refund (2404 ms)  ← 구 it.failing · 현 PASS
  ✓ #BB-stale  (2016 ms)  ← 구 it.failing · 현 PASS
  ✓ #BB-query_open (2850 ms)
Tests: 5 passed, 5 total
```

## R052 — 배달 주문 courier 없는 fulfill/hand_over 400

**판정: 해소**

- 수정: PR #209 (M0-1105-AG) · `fix/m0-1105-ag-delivery-courier-guard` · merged 2026-11-11T08:28Z
- 수정 파일: `apps/commerce-core/src/api/admin/pos/orders/[id]/fulfill/route.ts:112-121`
  - `order_type === "delivery"` + `courier` 없거나 공백 → 400 반환
  - stage 무관 (hand_over 포함)
- 의미: R052 원래 버그 = "delivery 주문이 가드 없이 fulfill 됨". 400 은 의도된 거절 응답.

실측 (2026-12-03 10:17 로컬 Postgres · testNamePattern: M0-1105-AG):
```
PASS tenders.spec.ts (36.527 s)
  M0-1105-AG · POS fulfill · delivery courier 가드
    ✓ #61 delivery · courier 생략 → 400 · 재고/예약 불변 (5826 ms)
    ✓ #62 delivery · courier 공백 → 400 (4394 ms)
    ✓ #63 delivery · stage=hand_over · courier 생략 → 400 (stage 무관) (781 ms)
    ✓ #64 delivery · courier 있음 · hand_over → 200 (1830 ms)
    ✓ #65 takeaway · hand_over → 200 (회귀 가드) (2524 ms)
Tests: 5 passed (94 skipped)
```

## 결론

두 버그 모두 11월 중 수정·머지 완료. 현재 main 에서 재현 없음.
storeport PR 불필요 (기존 테스트가 CI 커버).
relay ledger: `ledger/diag-m0-1203-d.md` · commit `c42de0bc0` (direct push to main)

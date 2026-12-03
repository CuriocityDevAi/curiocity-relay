# M0-1203-D 진단 — R049 · R052 현재 main 상태

진단일: 2026-12-03  
진단 범위: storeport `main` HEAD `2c6b08e5` (feat/receipt-lines M0-1128-D)  
git remote: `https://github.com/CuriocityDevAi/storeport.git`

---

## R049 — 건네기 전 전액 환불 → reservation 유령

**판정: 해소** (PR #234 · M0-1105-BI · merged 2026-11-12T16:35Z)

### 근거

| 항목 | 내용 |
|------|------|
| 수정 커밋 | `e3a2be7c` on branch `fix/m0-1105-bi-refund-ghost-xendit-webhook` |
| 머지 PR | #234 · `merged_at: 2026-11-12T16:35:41Z` |
| 수정 파일 | `apps/commerce-core/src/workflows/pos-refund/steps/cancel-if-unshipped.ts` (신설) |
| 메커니즘 | `posRefundWorkflow` Step 3 = `cancelIfUnshippedStep` — `has_shipped_fulfillment=false` 이면 `orderModule.cancel(order_id)` + `inventoryModule.deleteReservationItems(resIds)` 실행 |
| 테스트 반전 | `integration-tests/pos/refund-ghost-reservation.spec.ts` — PR #232 에서 `it.failing` 이었던 `#BB-refund` · `#BB-stale` 이 PR #234 에서 일반 `it` 로 반전 |

### 실측 실행 결과 (2026-12-03 10:16 로컬 Postgres)

```
PASS integration-tests/pos/refund-ghost-reservation.spec.ts (47.556 s)
  M2-1105-BB · 건네기 전 전액 환불 → reservation ghost 재현
    ✓ #BB-void   (11983 ms)
    ✓ #BB-return (5804 ms)
    ✓ #BB-refund (2404 ms)   ← 구 it.failing → 반전 · 현 PASS
    ✓ #BB-stale  (2016 ms)   ← 구 it.failing → 반전 · 현 PASS
    ✓ #BB-query_open (2850 ms)
Tests: 5 passed, 5 total
```

### 수정 위치 (참고)

- `cancel-if-unshipped.ts:17` — `cancelIfUnshippedStep` 진입
- `cancel-if-unshipped.ts:35` — `orderModule.cancel(order_id)`
- `cancel-if-unshipped.ts:44-59` — `inventoryModule.deleteReservationItems(resIds)`
- `refund/route.ts:410-415` — `hasShippedFulfillment` 판정 → workflow input 으로 전달

---

## R052 — 배달 주문 courier 없는 fulfill/hand_over 400

**판정: 해소** (PR #209 · M0-1105-AG · merged 2026-11-11T08:28Z)

### 근거

| 항목 | 내용 |
|------|------|
| 수정 커밋 | `033cc771` (squash: `7a8f4ce3`) on branch `fix/m0-1105-ag-delivery-courier-guard` |
| 머지 PR | #209 · `merged_at: 2026-11-11T08:28:45Z` |
| 수정 파일 | `apps/commerce-core/src/api/admin/pos/orders/[id]/fulfill/route.ts` lines 112-121 |
| 메커니즘 | `order_type === "delivery"` 이고 `body.courier` 가 없거나 공백이면 `400 { message: "Courier is required for delivery orders." }` 반환. stage 무관 (hand_over 포함). |

> **의미**: R052 원래 버그 = "delivery 주문이 courier 없이 fulfill 돼버림 (서버 가드 없음)".  
> M0-1105-AG 가 가드를 추가해 **400 이 올바른 거절 응답**이 된 것.  
> "courier 없는 fulfill → 400" 은 **수정 목표였고 현재 의도된 동작**이다.

### 실측 실행 결과 (2026-12-03 10:17 로컬 Postgres)

```
PASS integration-tests/pos/tenders.spec.ts (testNamePattern: M0-1105-AG)
  M0-1105-AG · POS fulfill · delivery courier 가드
    ✓ #61 delivery · courier 생략 → 400 · 재고/예약 불변 (5826 ms)
    ✓ #62 delivery · courier 공백 → 400 (4394 ms)
    ✓ #63 delivery · stage=hand_over · courier 생략 → 400 (stage 무관) (781 ms)
    ✓ #64 delivery · courier 있음 · hand_over → 200 (1830 ms)
    ✓ #65 takeaway · hand_over → 200 (회귀 가드 영향 없음) (2524 ms)
Tests: 5 passed, 5 total (94 skipped)
```

---

## 요약

| 버그 | 판정 | 머지 PR | 머지 일시 |
|------|------|---------|-----------|
| R049 — refund ghost reservation | **해소** | #234 (M0-1105-BI) | 2026-11-12 |
| R052 — delivery courier 없는 fulfill 400 | **해소** | #209 (M0-1105-AG) | 2026-11-11 |

두 버그 모두 11월 중 수정·머지 완료.  
현재 `main` 에서 재현 없음 — 수정 라운드 불필요.

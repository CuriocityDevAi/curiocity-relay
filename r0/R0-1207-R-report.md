R0-1207-R · fork #350 · REQUEST_CHANGES · 설계심 Cancel→Cash 성공 ✗ · 이중 결제 0 ✓ · 취소 실패 처리 ✓ · 테스트 36/36

## 개요

PR #350 (`fix/qris-cancel-then-cash`, CuriocityDevAi/agilo-medusa-pos-fork) 리뷰.
프론트엔드 수정은 올바르지만, **백엔드(storeport) 연동 미완성**으로 설계심 실측에서 Cash 결제가 여전히 409로 실패한다.

---

## 테스트 결과

| 항목 | 결과 |
|---|---|
| 신규 테스트 10건 (`m2-1207-i-qris-cancel-then-cash.test.ts`) | ✅ 10/10 |
| 회귀 테스트 26건 (`m3-1207-d-qris-failure.test.ts`) | ✅ 26/26 |
| **총계** | **36/36** |

---

## 코드 분석

### [REQ 1] Cancel 버튼 → qris-cancel API 호출

**수정 전** (`app/checkout/tender-qris/[draftOrderId].tsx:684`):
```tsx
onPress={() => router.back()}
```

**수정 후** (line 684-688):
```tsx
onPress={onPayAnotherWay} isPending={qrisCancel.isPending}
```

`onPayAnotherWay` (lines 374-395):
```tsx
const onPayAnotherWay = async () => {
  const id = orderId ?? draftOrderId;
  try {
    const res = await qrisCancel.mutateAsync(id);
    if (res.status === 'paid') {
      navigateToSuccess(null, null);  // 경합: webhook이 이미 paid면 성공 화면으로
      return;
    }
  } catch {
    // non-fatal - qris-cancel 실패해도 checkout 복귀
  }
  // isFromOrders ? dismissAll+navigate : router.back()
};
```

✅ **[REQ 2]** 경합(Cancel 순간 webhook paid): `res.status === 'paid'` → `navigateToSuccess` → 이중 결제 없음.
✅ **[REQ 4]** qris-cancel 네트워크 실패: catch 블록이 흡수 → `router.back()` → 조용히 Checkout 복귀 (동일 실패 반복 가능성은 있으나 freeze 없음).
✅ **[REQ 5]** Orders 탭 [Continue payment] (`app/(tabs)/orders.tsx:80-99`) + F1~F4 [Pay another way] 모두 동일 `onPayAnotherWay` 함수 사용.

---

## 설계심 실측 결과

**환경**: storeport port 8089 · sim-serve port 8195 · fork branch `fix/qris-cancel-then-cash`

### 네트워크 로그 (신규 주문 테스트)

```
[REQ] POST /admin/pos/orders/{id}/tenders              → QRIS 세션 생성
[RES] 200  /admin/pos/orders/{id}/tenders              → {pending:true, method:"qris"}
[REQ] POST /admin/pos/orders/{id}/qris-cancel          → Cancel 클릭
[REQ] GET  /admin/pos/orders/{id}/qris-status?…        → 폴링
[RES] 200  /admin/pos/orders/{id}/qris-cancel          → {status:"expired", canceled:[{session_id,xendit_status:"CANCELED"}]}
[RES] 404  /admin/pos/orders/{id}/qris-status?…        → 세션 삭제 확인
(5초 대기 테스트도 동일)
[REQ] POST /admin/pos/orders/{id}/tenders              → Cash 결제 시도
[RES] 409  /admin/pos/orders/{id}/tenders              → qris_pending_cannot_split_next ❌
```

**Payment successful: ✗ | Payment failed 메시지: 표시됨**

### 원인 분석

`storeport/tenders/route.ts` (line 400-411)의 QRIS 가드:
```typescript
const activeTenders = mdTenders.filter(isActiveTender);
// isActiveTender: status === "captured" || status === "pending"
const lastActive = activeTenders[activeTenders.length - 1];
if (lastActive && lastActive.method === "qris") {
  if (activeTenderStatus(lastActive) !== "captured") {
    res.status(409).json({ code: "qris_pending_cannot_split_next" });
  }
}
```

이 가드는 `order.metadata.tenders[].status`를 읽는다.

`storeport/qris-cancel/route.ts`는:
- ✅ Medusa `payment_session` 취소 (`paymentModule.cancelPaymentSession`)
- ❌ **`order.metadata.tenders[].status` 미업데이트**

`metadata.tenders[].status`는 오직 Xendit 웹훅 핸들러(`/api/hooks/payment/xendit/route.ts:309`)에서만 "failed"/"expired"로 패치된다:
```typescript
await patchMetadataTenderStatus(container, collectionId, paymentRequestId, "expired");
```

**시뮬레이션에서 Xendit 웹훅이 발송되지 않으므로 `metadata.tenders[].status = "pending"`이 그대로 남아 Cash 409 발생.**

**프로덕션에서도 경쟁 조건 존재**: qris-cancel 완료 → 사용자가 Cash 클릭 사이에 Xendit CANCELED 웹훅이 도착하지 않으면 동일 409 발생.

### 필요한 storeport 수정

`qris-cancel/route.ts`에서 세션 취소 후 `metadata.tenders[].status`를 동기적으로 업데이트:

```typescript
// qris-cancel/route.ts (line ~190 직후)
// 각 canceled entry 에 대해:
for (const ps of canceled) {
  if (!ps.error) {
    await patchMetadataTenderStatus(container, ps.pc_id, ps.payment_request_id, "expired");
  }
}
```

또는 `patchMetadataTenderStatus`를 xendit webhook route에서 `qris-cancel`이 접근 가능한 공유 모듈로 추출.

---

## 스크린샷

| 단계 | 파일 |
|---|---|
| QR 화면 | `/tmp/r0-1207-r-screenshots/s-05-05-qris-screen.png` |
| Cancel 후 (2초 대기) | `/tmp/r0-1207-r-screenshots/s-06-06-after-cancel.png` |
| Cash 화면 | `/tmp/r0-1207-r-screenshots/s-07-07-cash.png` |
| 최종 (Payment failed) | `/tmp/r0-1207-r-screenshots/s-08-08-final.png` |
| Cancel 후 5초 대기도 동일 실패 | `/tmp/r0-1207-r-screenshots/timing-204-04-final.png` |

---

## 체크리스트 요약

| 항목 | 판정 |
|---|---|
| Cancel 버튼 → qris-cancel API 1회 호출 | ✅ |
| 설계심 Payment successful | ❌ (409 `qris_pending_cannot_split_next`) |
| 이중 결제 (tenders 2회 호출) | ✅ 없음 |
| 경합(paid webhook 중 Cancel) → success 화면 | ✅ (코드 경로 확인) |
| qris-cancel 실패 → non-fatal, checkout 복귀 | ✅ |
| Orders 탭 + F1~F4 같은 함수 | ✅ |
| 테스트 | ✅ 36/36 |

---

## 판정

**REQUEST_CHANGES**

프론트엔드 수정(`onPayAnotherWay`)은 올바르나, storeport `qris-cancel/route.ts`가 `order.metadata.tenders[].status`를 업데이트하지 않아 Cash 결제 가드를 통과하지 못한다. 설계심 실측에서 Cash 결제가 항상 409로 실패하는 것으로 확인됨.

필요한 추가 작업:
1. storeport `qris-cancel/route.ts`: 세션 취소 후 `metadata.tenders[].status`를 "expired"로 동기 업데이트
2. 수정 후 설계심 실측 재확인

---

*작성: 2026-12-07 · 모델: claude-sonnet-4-6*

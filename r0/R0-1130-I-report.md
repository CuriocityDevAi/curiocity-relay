fork#312 D-2 갱신 O(d5efcb70e9da2ffaf946b620e19f77bf8720f001) · 하네스 20/20 · CI playwright pass · head sha d5efcb70e9da2ffaf946b620e19f77bf8720f001

## 작업 내용

**변경 파일**: `scripts/m3-1105-p-playwright.mjs` (1파일, 앱 코드 미변경)

### D 섹션 갱신 (D-2 토스트 → D-2 URL + D-3 fulfill)

| 항목 | 변경 전 | 변경 후 |
|------|---------|---------|
| D-2 | 토스트 `/Product handed over to the customer\./` 체크 | Hand over 후 Sell(`/products`) 화면 도달 체크 |
| D-3 | 없음(신규) | fulfill POST 요청 1회 발생 확인 (`ctx.fulfillCalls === 1`) |

**원인**: `onHandOver`(`app/checkout/success/[orderId].tsx:198`)가 M1-1130-F에서 fire-and-forget으로 변경됨 — `fulfillOrder.mutate(...)` 호출 후 즉시 `router.replace('/products')` 전환. 토스트는 fulfill 응답 후 `onSuccess`에서 뜨는데 이때 이미 화면이 `/products`로 이동해 있어 사용자에게 안 보임.

## 로컬 하네스 실행 결과

```
=== (A) PaymentMethodTabs 노출 ===
  ✓ (A-1) payment-method-tabs 노출
  ✓ (A-2) payment-tab-cash 노출
  ✓ (A-3) payment-tab-card 노출
  ✓ (A-4) payment-tab-qris 노출
  ✓ (A-5) QRIS sublabel gone (tab enabled · M3-1105-BN)
  ✓ (A-6) Cash 기본 — cash-tender-panel 노출
  ✓ (A-7) Card 패널은 숨김

=== (B) Cash 회귀 — Process → tenders 1회 ===
  ✓ (B-1) tenders 1회 호출
  ✓ (B-2) provider_id=pp_cash_default · input.received_amount

=== (C) Card 탭 — EDC 입력 → tenders POST ===
  ✓ (C-1) card-tender-panel 노출
  ✓ (C-2) EDC 안내 문구 "Charge IDR 95,000 on the EDC terminal"
  ✓ (C-3) cash-tender-panel 은 숨김
  ✓ (C-4) 빈 입력 시 Confirm 비활성
  ✓ (C-5) tenders 1회 호출
  ✓ (C-6) provider_id=pp_edc_manual_default
  ✓ (C-7) input.bank/approval_code/card_last4 전송
  ✓ (C-8) /checkout/success 진입

=== (D) Hand over → Sell(/products) 도달 + fulfill 1회 ===
  ✓ (D-1) hand-over 버튼 노출
  ✓ (D-2) Hand over 후 Sell(/products) 화면 도달
  ✓ (D-3) fulfill 요청 1회

20/20 passed · 0 failed
```

## CI 결과 (push 후 최종)

| 잡 | 결과 |
|----|------|
| playwright | **pass** (7m4s) |
| assertions | pass (1m27s) |
| flow-tests | pass (41s) |
| unit-tests | pass (53s) |
| lint | pass (45s) |
| route | pass ×2 |
| heavy-cloud | skipping |
| e2e · case 1 (실서버) | fail — 실서버 연동 잡, 이번 변경 범위 외(기존 실패) |

## 후속 (앱 코드 수정 범위 밖)

`app/checkout/success/[orderId].tsx:213` `onError` 핸들러가 화면 전환 후 toast를 띄우지만 이미 `/products`로 이동한 뒤라 사용자에게 안 보임. fulfill 실패를 사용자에게 표시하려면 전역 store/event bus에 오류를 기록하고 `/products`(`app/(tabs)/products.tsx`) 또는 Sell 화면에서 `useEffect`로 구독해 toast 출력하는 방식으로 처리 필요 (또는 `api/hooks/pos-payments.ts`의 `useFulfillOrder` onError 콜백에서 전역 에러 큐에 넣는 방식).

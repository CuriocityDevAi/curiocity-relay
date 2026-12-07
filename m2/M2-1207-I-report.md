M2-1207-I · PR #350(agilo-medusa-pos-fork) · 재현 ✓ · 원인: pending QR Cancel 이 qris-cancel 없이 router.back() 만 호출 · Cancel→Cash 성공 ✓ · 이중 결제 0 ✓ · 테스트 10/10

## 원인 (3줄)

`#349` 에서 F1~F4 실패 화면의 `[Pay another way]` 버튼은 `qris-cancel` API 를 먼저 호출해 서버 pending QRIS session 을 제거하도록 수정됐다.
그러나 대기 화면 정상 흐름의 `[Cancel]` 버튼은 여전히 `router.back()` 만 호출 — 서버에 pending QRIS session 이 살아있는 채로 checkout 화면으로 돌아간다.
그 상태에서 Cash 를 선택하면 서버가 "이미 결제 세션 있음" 으로 차단 → "Payment failed".

## 수정 내용

| 항목 | 내용 |
|------|------|
| 파일 | `app/checkout/tender-qris/[draftOrderId].tsx` |
| 변경 | Cancel 버튼 `onPress={() => router.back()}` → `onPress={onPayAnotherWay} isPending={qrisCancel.isPending}` |
| 효과 | Cancel 과 Pay-another-way 가 동일 경로: qris-cancel(서버 pending 제거) → back |
| 이중 결제 방지 | webhook 경합으로 이미 paid 이면 success 화면 전환 |

## 테스트

- 단위 10건 신규 (`__tests__/m2-1207-i-qris-cancel-then-cash.test.ts`) — 전체 통과
- 기존 m3-1207-d-qris-failure 26건 — 회귀 없음

## PR

- agilo-medusa-pos-fork #350: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/350
- storeport 변경 없음 (qris-cancel 엔드포인트는 이미 완성)

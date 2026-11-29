# M1-1129-H 진행 계획

브랜치: `feat/M1-1129-H-cd-occupancy-pos` (origin/master 기준)

## 단계별 계획

| # | 항목 | 상태 |
|---|---|---|
| 1 | 코드 탐색: success, tender, sell, CustomerPhoneStatus, cart chip, api hooks | 진행 중 |
| 2 | fork#307 에서 가져올 코드 확인 (Next customer 삭제·버튼 배치·reset-latch) | 대기 |
| 3 | REQ1: Hand over = fulfillOrder + request-cd-release. Next customer 삭제. Done도 동일. | 대기 |
| 4 | REQ2: Sell 복귀 latch (customer-display-reset-latch.ts 재활용 → release-latch) | 대기 |
| 5 | REQ3: Payment 잠금 UI (payment_locked · cd_occupant 필드 활용) | 대기 |
| 6 | REQ4: 초기화 아이콘 (release-cd 엔드포인트 · 칩 왼쪽 + 잠금 줄 옆) | 대기 |
| 7 | REQ5: 번호 칩에 점유 주문 번호 (#N ·) | 대기 |
| 8 | REQ6: Hand over 대기 칩 (회색 #N · Hand over) | 대기 |
| 9 | 테스트: 기대값 변경 케이스 · 신규 케이스 | 대기 |
| 10 | npm run check:pr 초록 | 대기 |
| 11 | PR 오픈 (supersedes #307) | 대기 |

## 주요 파일 목록
- `app/checkout/success/[orderId].tsx` — Hand over, Next customer 삭제, Done
- `app/checkout/[draftOrderId].tsx` — Payment 잠금 (payment_locked)
- `app/checkout/tender-cash/[draftOrderId].tsx` — Payment 잠금
- `app/checkout/tender-qris/[draftOrderId].tsx` — Payment 잠금
- `app/(tabs)/sell.tsx` / `products.tsx` — useFocusEffect 래치
- `components/loyalty/CustomerPhoneStatus.tsx` — 번호 칩 (점유 주문 번호)
- `api/hooks/customer-flow.ts` — release-cd / request-cd-release API
- `lib/customer-display-reset-latch.ts` → release-latch 재활용
- `e2e/cd-pos/` — 테스트

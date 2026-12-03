R050 있음 · R051 있음 · iPad 반영 = Metro(dev-client) · 명령 1줄 · 진단 PR ledger/diag-m3-1203-h.md (relay main 6f421cc6b)

## 진단 결과

### R050 — 반품 품목 선택 화면
**있음** · `components/orders/ReturnItemsPicker.tsx` (M3-1105-AI)
- `VoidRefundSheet.tsx:666` 에서 partial return 모드 시 표시
- 수량 스테퍼 · max_returnable · estimated refund · 미출고 품목 표시 모두 구현
- Kyu 원문 요구 대비 차이 없음 → 원장 정리만 필요

### R051 — Fulfill 시트
**있음** · `components/orders/FulfillSheet.tsx` (M3-1105-X)
- `app/orders/[orderId].tsx:998` 에서 `showFulfillSheet` 조건 충족 시 표시
- Pickup/Delivery 탭 · Courier 필수 · Driver/Contact/Tracking/Note 선택 모두 구현
- Kyu 원문 요구 대비 차이 없음 → 원장 정리만 필요

### iPad 반영 경로 (R046/R047 · PR #337 · #339)

**빌드 종류**: `development` dev-client (`eas.json:9 developmentClient: true` · `docs/eas-build-plan.md §1-4`)

**오늘 변경 JS 여부**:
- PR #337 (M3-1203-F): `pos-refunds.ts` · `VoidRefundSheet.tsx` · `refund-rules.ts` · 테스트 — JS만
- PR #339 (M3-1203-G): `VoidRefundSheet.tsx` · `refund-rules.ts` · 테스트 — JS만
- 새 EAS 빌드 불필요

**OTA 가능 여부**: 불가 — dev-client 빌드는 `eas update` OTA 미지원, Metro 접속만 가능

**반영 명령 (1줄)**:
```bash
npx expo start --dev-client   # Mac pos-m3 루트 · iPad 같은 Wi-Fi
```

**Storeport #534 배포 확인**: Railway 대시보드 → storeport 최신 deploy 커밋 SHA 확인, 또는 `curl -s https://<dev-url>/health | jq .` 로 버전 엔드포인트 체크

### Kyu 실기 절차 초안

1. Mac `npx expo start --dev-client` → iPad Meros POS 앱 → Metro 연결
2. **현금+QRIS 나눠 결제**: Sell → 품목 담기 → Checkout → Split → Cash 금액 + QRIS QR 스캔 → 완료
3. **품목 1개 환불**: Orders → 주문 → Refund → "Select items" → 품목 수량 1 → Method QRIS → PIN 4자리 → 성공 토스트 확인
4. **분배 표 확인**: 토스트 "Refunded IDR N (QRIS) · 1 item" + 주문 상태 변화 확인
5. **QRIS 실패 시 두 버튼**: QRIS 환불 거부 메시지 뜨면 "Refund in cash" 버튼 → Cash PIN → 완료

## 작업 로그

- 코드 수정: 없음 (읽기 전용 진단)
- relay 커밋: `6f421cc6b` → `ledger/diag-m3-1203-h.md` push to curiocity-relay main

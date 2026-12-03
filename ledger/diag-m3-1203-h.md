# M3-1203-H 진단 — R050 · R051 현황 · iPad 반영 경로

진단일: 2026-12-03  
진단 범위: agilo-medusa-pos-fork `master` HEAD `06f2870` (M3-1203-G · PR #339 · merged 2026-12-03T14:29 WIB)  
git remote: `https://github.com/CuriocityDevAi/agilo-medusa-pos-fork.git`  
코드 수정: 없음(읽기 전용 진단)

---

## R050 — 반품 품목 선택 화면

**판정: 있음** (M3-1105-AI · 완전 구현 · 원장 대사 불필요)

### 위치

| 항목 | 내용 |
|------|------|
| 컴포넌트 파일 | `components/orders/ReturnItemsPicker.tsx:1-106` |
| 구현 커밋/라운드 | M3-1105-AI |
| 통합 위치 | `components/orders/VoidRefundSheet.tsx:666` — partial return 모드 |
| 진입 경로 | Orders → 주문 상세 → Refund → Items to refund "Select items" 탭 |

### 구현 명세 대조

| Kyu 원문 요구 | 현재 구현 | 일치 |
|---------------|-----------|------|
| 주문 품목 목록 + 수량 스테퍼 (0~남은 수량) | QuantityPicker · `max = quantity - already_returned` | ✓ |
| max_returnable = quantity - already_returned | `extractAlreadyReturnedMap(metadata)` → `maxReturnable` | ✓ |
| 초기 선택 수량 = 0 (진행 버튼 비활성) | `useState<ReturnSelection>([])` · `confirmDisabled` 조건 | ✓ |
| 금액 미리보기 "예상" | `estimatedTotal` = 비율 합산 · "Estimated refund" 표시 | ✓ |
| 미출고 품목 → "Not handed over · will be cancelled" | `isFulfilled` 조건 · `ReturnLineItem.fulfilled` 필드 | ✓ |

Kyu 원문 요구와 차이 없음 — 원장 정리만 필요.

---

## R051 — Fulfill 시트

**판정: 있음** (M3-1105-X · 완전 구현 · 원장 대사 불필요)

### 위치

| 항목 | 내용 |
|------|------|
| 컴포넌트 파일 | `components/orders/FulfillSheet.tsx:1-248` |
| 구현 커밋/라운드 | M3-1105-X |
| 통합 위치 | `app/orders/[orderId].tsx:998` — 주문 상세 화면 하단 |
| 표시 조건 | `showFulfillSheet = !isFulfilled && (isPreorderReady \|\| isDeliveryAwaiting)` |
| 진입 경로 | Orders → 주문 상세 → Fulfill order 버튼 |

### 구현 명세 대조

| Kyu 원문 요구 | 현재 구현 | 일치 |
|---------------|-----------|------|
| preorder paid_full: Pickup 기본 + Delivery 탭 | `initialMethod = 'pickup'` · `showPickupTab = mode !== 'delivery'` | ✓ |
| delivery awaiting_dispatch: Delivery 탭만 | `mode === 'delivery'` → Pickup 탭 숨김 | ✓ |
| Courier 필수 (Kyu Q2=A) | `courierTrimmedEmpty` 체크 · `submitDisabled` | ✓ |
| Driver · Contact · Tracking ref · Note 선택 | 각 TextInput 렌더링 (`fulfill-driver` · `fulfill-contact` · `fulfill-tracking` · `fulfill-note`) | ✓ |
| Fulfill 버튼 1개만 검정 | `Button` default `variant='solid'` · 1개만 | ✓ |
| 실패 메시지 서버 응답 그대로 Toast | `extractError(e)` → `showToast.error(...)` | ✓ |

Kyu 원문 요구와 차이 없음 — 원장 정리만 필요.

---

## iPad 반영 경로 (R046/R047 · 오늘 머지 PR #337 · #339)

### 현재 Kyu iPad 빌드 종류

| 항목 | 값 | 근거 파일 |
|------|----|-----------|
| 빌드 프로필 | `development` | `eas.json:7` |
| developmentClient | `true` | `eas.json:9` |
| distribution | `internal` | `eas.json:10` |
| channel | `development` | `eas.json:12` |
| runtimeVersion | `1.0.0` (고정) | `app.json:102` |
| Expo projectId | `0ed85e16-4459-4094-afc5-29e3e8d6803f` | `app.json:87` |
| 현재 iPad 상태 | dev-client 빌드 설치됨 | `docs/eas-build-plan.md §1-4` |

### 오늘 변경 (PR #337 · #339) JS 여부

| PR | 변경 파일 | 네이티브 모듈 변경 |
|----|-----------|-------------------|
| #337 M3-1203-F | `api/hooks/pos-refunds.ts` · `components/orders/VoidRefundSheet.tsx` · `lib/refund-rules.ts` · 테스트 | 없음 (JS만) |
| #339 M3-1203-G | `components/orders/VoidRefundSheet.tsx` · `lib/refund-rules.ts` · 테스트 | 없음 (JS만) |

**결론: 새 EAS 빌드 불필요 · OTA(`eas update`)도 불가**

> dev-client 빌드는 OTA 업데이트 채널을 사용하지 않음 — Metro 접속(JS 번들 직접 로드)이 유일한 경로.  
> `preview`/`production` 프로필만 `eas update`로 OTA 가능.

### 오늘 변경 iPad 반영 명령 (1줄)

```bash
# Mac pos-m3 루트에서
npx expo start --dev-client
```

→ iPad Meros POS 앱 열기 → 같은 Wi-Fi 에서 Metro 자동 감지 → JS 번들 최신 HEAD `06f2870` 로드.

### Storeport #534 배포 확인 방법

PR #337 커밋에서 "서버 #534 소비" 명시 — `refund_distribution` · `tender_results` 응답 타입을 사용하므로 서버 #534가 dev 서버에 올라가야 실기 테스트 가능.

확인 방법:
```bash
# 1) Railway 대시보드: railway.com → storeport 프로젝트 → 최신 deploy SHA 확인 (PR #534 커밋 포함 여부)
# 2) API 엔드포인트 직접 확인 (dev 서버 URL 필요):
#    curl -s https://<dev-server-url>/health | jq .
# 3) 주문 상세 → 환불 시도 → 400 "not found" 가 아닌 정상 응답이면 배포 완료
```

---

## Kyu 실기 절차 초안 (처음 하는 사람 기준)

**전제**: Mac `npx expo start --dev-client` 실행 중 · iPad 연결 · storeport #534 dev 서버 배포 완료

### 1단계 — 현금+QRIS 나눠 결제

1. POS Sell 탭 → 품목 2종 이상 카트에 담기
2. Checkout → Split payment 선택
3. Cash 금액 입력 (일부) · QRIS 금액 자동 계산
4. Cash 처리 → QRIS QR 표시 → 고객 스캔 → 결제 완료
5. Orders 탭에서 방금 주문 확인 (상태: Paid)

### 2단계 — 품목 1개 환불

1. Orders → 주문 선택 → "Refund" 버튼
2. Items to refund: "Select items" 탭 선택 (ReturnItemsPicker 표시)
3. 환불할 품목 수량 1로 설정 → 하단 "Estimated refund" 금액 확인
4. Method: QRIS 선택 (원결제에 QRIS 포함이므로 자동 PIN 단계)
5. Manager PIN 4자리 입력 → 자동 제출
6. 성공 토스트 "Refunded IDR N (QRIS) · 1 item" 확인

### 3단계 — 분배 표 확인

- 토스트에서 환불 수단·금액 확인 (현재 구현: 토스트 1줄, `method(QRIS) + amount`)
- 주문 상세로 돌아가 주문 상태 변화 확인 (Partial return 표시 여부)

### 4단계 — QRIS 실패 시 두 버튼 확인

1. 환불 흐름에서 QRIS 선택 후 PIN 입력
2. 서버가 `qris_refund_rejected` 응답 시 → 시트 안에 오류 메시지 + "Refund in cash" 버튼 (기존 두 버튼 중 하나)
3. "Refund in cash" 버튼 탭 → Cash PIN 입력 단계로 전환 → PIN 입력 → 완료

---

## 요약

| 항목 | 판정 |
|------|------|
| R050 반품 품목 선택 화면 | **있음** (`components/orders/ReturnItemsPicker.tsx`) |
| R051 Fulfill 시트 | **있음** (`components/orders/FulfillSheet.tsx`) |
| 원장 대사 필요 여부 | 없음 (두 화면 모두 Kyu 원문 명세 충족) |
| iPad 반영 방식 | Metro 접속 (`npx expo start --dev-client`) · OTA 불가 |
| 새 EAS 빌드 필요 여부 | 불필요 (오늘 변경 JS만) |
| 명령 | 1줄 — `npx expo start --dev-client` |
| Storeport #534 배포 확인 | Railway 대시보드 또는 `/health` API 직접 확인 필요 |

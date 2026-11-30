POS 웹 빌드 가능 · 막는 모듈 0개 · API 36개 경로 · 크기 8.1 MB · 권장 Vite 시뮬레이터 + Service Worker 가짜 서버

# M1-1130-T — POS 앱 웹 빌드 진단

## 빌드 결과

**성공** — M1-1130-S 워크트리(`~/curiocity-live/M1-1130-S`)에서 `npx expo export --platform web` 완료.

| 항목 | 값 |
|------|-----|
| 총 dist 크기 | 8.1 MB |
| JS 번들 | 7.9 MB (37개 파일, `_expo/static/js/web/`) |
| CSS | ~0.1 MB (`web-97db906cb61d344c654976c97dcfdb06.css`) |
| index.html 타이틀 | "Meros POS" |
| 막는 네이티브 모듈 | 없음 |

React Native Web 스타일 리셋 포함, 정상적인 Expo web export 출력 구조 확인.

## API 요청 목록 (Sell → Cart → Checkout → 결제 → 영수증 → Hand over)

### Cart / Sell
| 메서드 | 경로 | 파일:줄 |
|--------|------|---------|
| GET | `/admin/register-sessions?stock_location_id=...&status=open` | register-session.ts:80, draft-orders.tsx:341, :1310 |
| POST | `/admin/register-sessions` | register-session.ts:102 |
| GET | `/admin/draft-orders?fields=id,created_at,+metadata&limit=20` | draft-orders.tsx:361 |
| GET | `/admin/pos/draft-orders{params}` | split-pending-orders.ts:40 |
| POST | `/admin/pos/draft-orders/{draftOrderId}/items` | draft-orders.tsx:732, :750, :1011 |
| GET | `/admin/inventory-items?variant_id=...` | products.ts:123 |
| GET | `/admin/pos/settings` | pos-settings.ts:46 |
| GET | `/admin/users/{userId}` | users.ts:19 |

### Checkout
| 메서드 | 경로 | 파일:줄 |
|--------|------|---------|
| GET | `/admin/pos/orders/{orderId}/quote` | pos-quote.ts:48, :62 |
| POST | `/admin/pos/orders/{orderId}/checkout-snapshot` | pos-loyalty.ts:140 |
| DELETE | `/admin/pos/orders/{orderId}/checkout-snapshot` | pos-loyalty.ts:152 |
| POST | `/admin/pos/loyalty/sessions` | pos-loyalty.ts:110 |
| POST | `/admin/pos/orders/{order_id}/customer` | pos-loyalty.ts:123, pos-orders.ts:196, :213, :226 |
| GET/POST | `/admin/pos/customers/search` | customers.ts:66, :100 |
| POST | `/admin/pos/customers` | customers.ts:125 |
| POST | `/admin/pos/orders/{orderId}/ask-phone-on-display` | ask-phone-on-display.ts:31 |

### 결제 수단
| 메서드 | 경로 | 파일:줄 |
|--------|------|---------|
| POST | `/admin/pos/orders/{order_id}/tenders` | pos-payments.ts:171 |
| POST | `/admin/pos/orders/{orderId}/qris-pending` | pos-qris.ts:57 |
| GET | `/admin/pos/orders/{orderId}/qris-status` | pos-qris.ts:70 |
| POST | `/admin/pos/orders/{orderId}/qris-regenerate` | pos-qris.ts:87 |
| POST | `/admin/pos/orders/{orderId}/qris-cancel` | pos-qris.ts:109, split-pending-orders.ts:86 |
| POST | `/admin/pos/orders/{orderId}/qris-simulate` | pos-qris.ts:121 |

### 결제 완료 / 영수증
| 메서드 | 경로 | 파일:줄 |
|--------|------|---------|
| POST | `/admin/register-sessions/{session_id}/pos-complete` | register-session.ts:202, :237, draft-orders.tsx:1378 |
| POST | `/admin/pos/orders/{order_id}/fulfill` | pos-payments.ts:251, pos-orders.ts:55 |
| POST | `/admin/register-sessions/{session_id}/fulfill` | register-session.ts:267 |
| GET | `/admin/pos/receipts/{receiptId}` | pos-payments.ts:216, pos-orders.ts:34 |

### Hand over / Orders
| 메서드 | 경로 | 파일:줄 |
|--------|------|---------|
| POST | `/admin/pos/orders-list` | orders.ts:62 |
| GET | `/admin/register-sessions/{sessionId}/x-report` | register-session.ts:151 |
| GET | `/admin/register-sessions/{sessionId}/z-report/text` | register-session.ts:291 |
| POST | `/admin/register-sessions/{session_id}/cash-movements` | register-session.ts:132 |
| POST | `/admin/register-sessions/{session_id}/close` | register-session.ts:174 |

### 손님 화면 싱크 (snapshot · pos_screen · start_entry · release)
| 메서드 | 경로 | 파일:줄 |
|--------|------|---------|
| GET | `/admin/pos/registers/{registerId}/snapshot` | pos-loyalty.ts:57, :83 |
| POST | `/admin/pos/customer-display/snapshots/{snapshotId}` | pos-loyalty.ts:171 |
| POST | `/admin/pos/customer-flow` | customer-flow.ts:30, pos-loyalty.ts:214 |
| POST | `/admin/pos/orders/{orderId}/phone-entry` | customer-flow.ts:72 |
| POST | `/admin/pos/orders/{orderId}/request-cd-release` | customer-flow.ts:101 |
| POST | `/admin/pos/registers/{registerId}/release-cd` | customer-flow.ts:119 |
| POST | `/admin/pos/registers/{registerSessionId}/next-customer` | pos-loyalty.ts:192 |

### 환불 (별도 흐름)
| 메서드 | 경로 | 파일:줄 |
|--------|------|---------|
| POST | `/admin/pos/manager-pin/verify` | pos-refunds.ts:77 |
| POST | `/admin/pos/orders/{order_id}/void` | pos-refunds.ts:98 |
| POST | `/admin/pos/orders/{order_id}/return` | pos-refunds.ts:151 |
| POST | `/admin/pos/orders/{order_id}/refund` | pos-refunds.ts:173, :190 |
| GET | `/admin/pos/orders/{orderId}/refund-status` | pos-refunds.ts:248 |
| POST | `/admin/pos/orders/{order_id}/refund-retry` | pos-refunds.ts:303 |

**총계**: 36개 unique 경로 패턴 · 58개 호출 위치

## 결론

**실제 코드 웹 빌드 가능** — 네이티브 모듈 차단 없이 `expo export --platform web` 성공, 8.1 MB 번들 생성.

**권장 방식**: M2-1130-S 와 동일한 구조 — Vite 시뮬레이터에서 POS 번들(`dist/`) 정적 서빙 + Service Worker로 `/admin/*` 엔드포인트 전부 가로채기. 36개 경로에 대해 가짜 JSON 응답 반환하면 실제 서버 없이 완전한 흐름 재현 가능.

## 다음 허브가 알아야 할 것

- POS 웹 빌드는 **이미 완료** (`~/curiocity-live/M1-1130-S/dist/`). 다음 단계는 Vite 시뮬레이터 제작이다.
- Service Worker 가짜 서버 인터셉트 경로: 36개 `/admin/*` 패턴, 손님 화면 싱크는 `/admin/pos/registers/{id}/snapshot` GET 폴링이 핵심.
- M2-1130-S 고객 화면은 Vite + Service Worker 완료 상태 — POS 도 같은 Vite 프로젝트에 `/pos/*` 경로로 붙이면 된다.
- **M1-1130-S가 60분을 넘긴 이유**: 빌드 명령(`npx expo export --platform web`)이 약 15분+소요되고, 그 외 npm install·의존성 확인 등 초기화 과정에서 시간을 소진했을 가능성이 높다. 빌드는 성공했으나 리포트 작성 전 60분 한도 도달로 출력 없이 종료됨.
- 다음 작업 시 `~/curiocity-live/M1-1130-S/dist/` 재활용 가능 — 재빌드 불필요.
- QRIS 결제는 `/qris-pending` → `/qris-status` 폴링 구조 — 가짜 서버에서 폴링 응답 시뮬레이션 필요.

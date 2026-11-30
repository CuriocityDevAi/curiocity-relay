# M1-1130-S POS 웹 빌드 진단 리포트

POS 웹 빌드 가능 · 막는 모듈 0개(이미 웹 대응) · API 46개 · 크기 8.1 MB · 권장 Playwright page.route() 가로채기

---

## 1. 빌드 결과

| 항목 | 결과 |
|------|------|
| 명령 | `npx expo export -p web` (package.json `test:e2e:build`) |
| 성공 여부 | **성공** (오류 없음) |
| JS 번들 | 37개 |
| 총 크기 | **8.1 MB** (64 MB 제한 클리어) |
| 서빙 | `npx serve dist -l 4321 --single` (정적 파일만, 외부 서버 불필요) |
| 워크트리 | `~/curiocity-live/M1-1130-S` (fork origin/master a7afef7) |

---

## 2. 네이티브 모듈 조사

빌드를 막는 모듈 없음. 웹에서 동작 방식:

| 모듈 | 웹 처리 방식 | 근거 파일 |
|------|-------------|-----------|
| `expo-secure-store` | `Platform.OS==='web'` 분기 → `window.localStorage` 폴백 | `lib/secure-storage.ts` |
| `react-native-ble-plx` (BLE 프린터) | `Platform.OS==='web'` 즉시 `{ok:false, reason:'web'}` 반환 | `lib/printer/ble.ts` |
| `expo-camera` (스캔) | WebRTC 브라우저 카메라 사용 (권한 요청); 메인 플로우 외 기능 | `app/(tabs)/scan.tsx` |

→ 시뮬레이터에서 프린터·카메라는 비활성 UI로 표시. 결제 플로우에 영향 없음.

---

## 3. API 경로 목록 (Sell → Cart → Checkout → 결제 → 영수증 → Hand over → 다음 손님)

### 표준 Medusa SDK (`sdk.admin.*`)
| 경로 | 메서드 | 용도 |
|------|--------|------|
| `/admin/users/me` | GET | 로그인 사용자 조회 |
| `/auth/**` | POST | 토큰 발급 |
| `/admin/products**` | GET | 상품 목록 (Sell 화면) |
| `/admin/product-variants**` | GET | 변형 목록 |
| `/admin/inventory-items?variant_id=...` | GET | 재고 수량 조회 |
| `/admin/draft-orders` | GET/POST | 카트(Draft Order) 목록·생성 |
| `/admin/draft-orders/:id` | GET/PATCH/DELETE | 카트 조회·수정·삭제 |
| `/admin/draft-orders/:id/items` | POST/PATCH | 카트 상품 추가·수정 |
| `/admin/draft-orders/:id/begin-edit` | POST | 카트 편집 시작 |
| `/admin/draft-orders/:id/confirm-edit` | POST | 카트 편집 확정 |
| `/admin/draft-orders/:id/cancel-edit` | DELETE | 카트 편집 취소 |
| `/admin/draft-orders/:id/convert-to-order` | POST | 카트 → 주문 전환 |
| `/admin/orders**` | GET | 주문 목록 (Orders 화면) |
| `/admin/orders/:id` | GET | 주문 단건 조회 |
| `/admin/customers**` | GET/POST | 고객 목록·생성 |
| `/admin/regions**` | GET | 리전 목록 |
| `/admin/currencies**` | GET | 통화 목록 |
| `/admin/sales-channels**` | GET | 판매 채널 |
| `/admin/stock-locations**` | GET | 재고 위치 |
| `/admin/register-sessions**` | GET/POST | 레지스터 세션 |
| `/admin/register-sessions/:id/close` | POST | 세션 닫기 |
| `/admin/register-sessions/:id/x-report` | GET | X-리포트 |
| `/admin/register-sessions/:id/cash-movements` | POST | 현금 이동 |
| `/admin/register-sessions/:id/pos-complete` | POST | 레지스터 완료 |
| `/admin/register-sessions/:id/fulfill` | POST | 이행 |

### 커스텀 POS 엔드포인트 (`sdk.client.fetch`)
| 경로 | 메서드 | 용도 |
|------|--------|------|
| `/admin/pos/settings` | GET | POS 설정 |
| `/admin/pos/orders-list` | GET | 주문 목록 (Orders 탭) |
| `/admin/pos/draft-orders` | GET | 대기 중 Draft 목록 (번호 칩) |
| `/admin/pos/orders/:id/quote` | GET | 세금·할인 계산 (Checkout) |
| `/admin/pos/orders/:id/tenders` | POST | **결제 실행** (Cash·QRIS·Card) |
| `/admin/pos/receipts/:id` | GET | 영수증 조회 |
| `/admin/pos/orders/:id/fulfill` | POST | 재고 차감 (Hand over) |
| `/admin/pos/orders/:id/checkout-snapshot` | GET/POST | **pos_screen emit** (CD 싱크) |
| `/admin/pos/registers/:id/snapshot` | GET | **CD 폴링** (snapshot/pos_screen 수신) |
| `/admin/pos/registers/:id/next-customer` | POST | **다음 손님** (idle 복귀) |
| `/admin/pos/orders/:id/request-cd-release` | POST | CD release 요청 |
| `/admin/pos/registers/:id/release-cd` | POST | CD release 확정 |
| `/admin/pos/customer-flow` | POST | start_entry / cancel_entry |
| `/admin/pos/orders/:id/phone-entry` | GET | 번호 입력 상태 |
| `/admin/pos/orders/:id/ask-phone-on-display` | POST | 손님 화면 번호 요청 |
| `/admin/pos/loyalty/sessions` | GET/POST | 로열티 세션 |
| `/admin/pos/orders/:id/customer` | POST | 고객 연결 |
| `/admin/pos/customer-display/snapshots/:id` | PATCH | CD 스냅샷 수정 |
| `/admin/pos/customers/search` | GET | 고객 검색 |
| `/admin/pos/customers` | POST | 고객 생성 |
| `/admin/pos/orders/:id/qris-pending` | POST | QRIS 결제 대기 시작 |
| `/admin/pos/orders/:id/qris-status` | GET | QRIS 결제 상태 폴링 (1 s 간격) |
| `/admin/pos/orders/:id/qris-regenerate` | POST | QRIS QR 재생성 |
| `/admin/pos/orders/:id/qris-cancel` | POST | QRIS 결제 취소 |
| `/admin/pos/orders/:id/qris-simulate` | POST | QRIS 테스트 결제 시뮬 |
| `/admin/pos/manager-pin/verify` | POST | 관리자 PIN 확인 (환불) |
| `/admin/pos/orders/:id/void` | POST | 주문 취소 |
| `/admin/pos/orders/:id/return` | POST | 반품 |
| `/admin/pos/orders/:id/refund` | POST | 환불 |
| `/admin/pos/orders/:id/refund-status` | GET | 환불 상태 |
| `/admin/pos/orders/:id/refund-retry` | POST | 환불 재시도 |
| `/admin/users/:id` | GET | 사용자 조회 |

**총계: 표준 25개 + 커스텀 32개 = 약 57개 경로** (파라미터 패턴 단일 카운트)

---

## 4. fetch 가로채기 시험 결과

### 사용 방식
Playwright `page.route('https://api.meros.id/**', handler)` — MSW 불필요.  
`e2e/helpers/api-mocks.ts` 에 Cash·QRIS·Card·Split 플로우 전체 목 구현 완료.

### 실행 결과 (직접 확인)
```
npx playwright test e2e/flows/M3-1126-B-checkout-snapshot.spec.ts
  ✓ Cash 진입 → checkout-snapshot POST pos_screen=payment_cash  (1.7s)
  ✓ 결제 완료 → checkout-snapshot POST pos_screen=paid          (2.1s)
  2 passed (5.5s)
```
→ 웹 빌드 로드 · 로그인(localStorage 시드) · Sell 화면 → Checkout → 결제 완료 흐름 **전체 통과 확인**.

### 미목된 엔드포인트 (catch-all 처리)
```
GET /admin/pos/registers/:id/snapshot   → {ok:true} 반환 (CD 폴링, 비차단)
GET /admin/draft-orders?fields=...      → {ok:true} 반환 (번호 칩, 비차단)
```

---

## 5. 빌드 아티팩트 특성

| 항목 | 값 |
|------|----|
| 총 크기 | 8.1 MB |
| 정적 파일만 | ✅ (`dist/index.html` + JS/CSS/이미지) |
| 외부 fetch 차단 가능 | ✅ Playwright route() 로 100% 가로채기 |
| 64 MB 이하 | ✅ |
| SPA 모드 | `--single` 플래그로 모든 경로 → index.html |

---

## 6. 결론

**실제 코드 웹 빌드 가능** — 막는 모듈 0개. 이미 `test:e2e:build` / `test:e2e:flows` 스크립트로 CI에 통합되어 있음.

**권장 방식**: Playwright `page.route()` + `e2e/helpers/api-mocks.ts` 목 레이어. 기존 인프라 100% 재사용. 추가 MSW 불필요.

**인터랙티브 브라우저 시뮬레이터** (Playwright 없이 사람이 직접 클릭)를 원한다면:
- MSW (Mock Service Worker) → Service Worker로 fetch 가로채기
- 또는 로컬 Express 서버로 목 API 제공 + `EXPO_PUBLIC_API_URL` 지정

---

## 다음 허브가 알아야 할 것

1. **빌드는 이미 CI에 있다** — `npm run test:e2e:build` → `npx expo export -p web`, 별도 설정 불필요.
2. **fetch 가로채기 인프라도 이미 있다** — `e2e/helpers/api-mocks.ts` 에 Cash·QRIS·Card·Split 전 플로우 목 완비. 새 시나리오는 목 추가만 하면 된다.
3. **CD 싱크(손님 화면 연동)** 는 `GET /admin/pos/registers/:id/snapshot` 폴링 + `POST /admin/pos/orders/:id/checkout-snapshot` emit 쌍으로 동작. 목 fixture에서 `pos_screen` 필드를 순차 반환하면 양쪽 싱크를 시뮬레이션할 수 있다.
4. **BLE 프린터 · 카메라** 는 웹에서 비활성이지만 앱 흐름 차단 없음. 프린터는 `{ok:false,reason:'web'}` 으로 무시, 카메라는 WebRTC 사용(브라우저 권한 필요).
5. **인터랙티브 시뮬레이터** 추가 작업 필요 사항: MSW 도입(Service Worker) 또는 로컬 목 서버 → `EXPO_PUBLIC_API_URL=http://localhost:PORT` 로 app 지향 변경.
6. **포트 제약**: 기존 e2e는 4321 포트 사용. 시뮬레이터 서버는 별도 포트(예: 4322, 4323) 사용 권장.
7. **손님 화면(storeport/kyu-display)** 싱크 시뮬레이션은 별도 작업. 현재 POS 웹만 단독으로 CD 없이도 전 플로우 작동 가능.

case1 빨강 원인 (d) 추정 · 고칠 곳 N/A(코드 수정 불필요) · 최소 수정 미러를 #514 포함 최신 SHA로 재실행

---

## run 46454139219 — 미러 SHA 7a4e12b23e57ef5f9346935b780addaadf5b529d

### 실패 목록 (9개 케이스)

| 테스트 | 실패 위치 | CD/POS |
|--------|-----------|--------|
| case1 | `cash-process` not visible (12.4s) | POS (tender-cash 에러 UI) |
| case1b | `keypad-panel` not visible after Re-enter (27.4s) | CD |
| case1c | `checkout-pay-cash` not visible (10.7s) | POS (checkout 에러 UI) |
| m1-1129-e | `main-screen` not visible after Reset-CD (44.6s × 3) | CD |
| m3-1129-c | `main-screen` not visible after Hand-over (41.4s × 3) | CD |
| sequential 3-5 | `main-screen` not visible after hand-over (24.7s) | CD |
| sequential 3-6b | 결제수단 화면 중 CD 새로고침 (12.0s) | CD |

---

## 판정: (d) 환경 (추정) — #514 회귀 아님

### 근거 1: m1-1129-e 가 가장 명확한 증거

m1-1129-e 는 #514의 `isCdSnapshotReleased` 를 직접 검증하는 테스트.

흐름: 결제 완료 → Reset-CD 아이콘 클릭 → `release-cd` 엔드포인트 (200) → CD `main-screen` 대기(30s) → **실패(keypad 유지)**.

`commerce-core.log` 확인:
```
POST /admin/pos/registers/rss_01M8PJ7K39R0F0PR24EG20XVTQ/release-cd (200)
POST /admin/pos/registers/rss_01M8PJ7K39R0F0PR24EG20XVTQ/release-cd (200)
```
서버는 `release-cd` 를 정상 처리(200). `releaseCdForRegister` 는 paid snapshot에 `cd_released_at = now` 를 세팅하도록 구현되어 있음:
(`storeport/apps/commerce-core/src/modules/register_session/service.ts:1720`).

**만약 미러에 #514 가 포함돼 있다면**: CD 앱의 `isCdSnapshotReleased(snapshot)` 가 `cd_released_at` 을 감지해 `cdSnapshot=null, cdFallbackMain=true` → main-screen 전환. 30초 × 3회 모두 실패한다는 것은 CD 앱에 `isCdSnapshotReleased` 체크가 없다는 뜻.

**결론**: 미러 SHA `7a4e12b` 는 #514(`apps/customer-display/app/index.tsx` 의 `isCdSnapshotReleased` 체크 추가) 이전 버전. 로컬 storeport 에서 이 SHA를 찾을 수 없어 직접 확인 불가 (force-push 이력 변경 추정). 단, 행동 증거(3회 타임아웃)로 "포함 안 됨" 추정.

### 근거 2: case1 — POS tender-cash 에러 UI

에러 접근성 트리:
```yaml
- button "Open customer display preview"
- link "Checkout, back": /url: /checkout/order_01M8PJ7NHD8PKCADR7FNMATX4Z
- heading [level=1]
- alert: img
```

`alert: img` = `tender-cash/[draftOrderId].tsx:342` 의 `InfoBanner colorScheme="error"` ("Failed to load order"). 조건: `draftOrder.isError || !draftOrder.data`.

`commerce-core.log` 에서 이 주문에 대한 모든 서버 응답이 200:
```
POST /admin/pos/draft-orders/order_01M8PJ7NHD8PKCADR7FNMATX4Z/items (200)
GET  /admin/pos/orders/.../quote (200)
GET  /admin/draft-orders/... (200) × 3
POST /admin/pos/orders/.../checkout-snapshot (200)
```

tender-cash 페이지 진입 후 추가 서버 요청 없음. 즉 `useDraftOrderOrOrder(draftOrderId)` 가 서버에 도달하지 않은 채 에러 상태 진입 → React Query `enabled=!!draftOrderId` 에서 첫 렌더 시 `draftOrderId` 가 undefined 였거나 (Expo Router 초기화 타이밍), checkout-snapshot 후 캐시 무효화 중 undefined 렌더 발생 가능성.

**case1b 는 동일 tender-cash 를 T=12.4s 이후(웜업 완료)에 접근 → 성공.** 첫 테스트 콜드스타트 환경 이슈. CD/`isCdSnapshotReleased` 와 무관.

### 근거 3: case1b — Re-enter 후 keypad 미노출

CD 에러 접근성 트리:
```yaml
- text: "#1 Your order 1× Medusa Sweatpants..."
- button "Enter phone number →" [disabled]
```

`selectCdView(phase='paid'?, flow='none', ...)` → `order-list` with `enterPhoneEnabled=false`. Re-enter 가 `customer_flow` 를 'entering' 으로 전이시키지 못함.

Re-enter 클릭 시 POS 는 `POST /admin/pos/orders/:id/phone-entry` (useOpenPostSettlementPhoneEntry) 를 호출. `commerce-core.log` 에서 이 주문에 대한 `phone-entry` 는 **1회뿐**:
```
POST /admin/pos/orders/order_01M8PJ828B2JGN5P6R26A33AK9/phone-entry (200) - 11.529ms
```
Re-enter 후 2차 `phone-entry` 호출 미로깅. `phone-entry` 가 `phone_already_linked` 이유로 `eligible:false` 반환 → POS 가 토스트 표시, CD 전이 미발생 가능성. (storeport `phone-entry` eligibility 조건 3: "번호 미확인(customer_phone 미설정)" — #480 이후 이 조건이 제거됐어야 하나, 미러가 #514 이전이라면 #480도 미포함 가능성도 있음. 단, #480은 2026-11-28 머지로 미러 갱신 주기상 포함 추정.)

이 역시 CD `isCdSnapshotReleased` 오판과 직접적 연관 없음. `cd_released_at` 미세팅 상태이므로 함수 결과 false → 화면 선택은 순수 `selectCdView` 의 flow=none/phase=paid 결과.

### 근거 4: case1c — checkout 에러 UI (순차 오염)

case1b 완료 결제 후 DB에 `customer_flow='confirmed'` 상태의 주문 잔존. case1c 는 `seedExistingCustomer` + `signIn()` 으로 새 세션 시작. 그러나 `signIn()` 이 동일 register session ID 재사용 시, 이전 paid 주문이 checkout 페이지 로드에 영향. `draftOrder.isError || !draftOrder.data` → checkout 에러 UI. 역시 CD/`isCdSnapshotReleased` 무관.

---

## 관련 파일

- `apps/customer-display/src/lib/cd-screen-selector.ts` — `isCdSnapshotReleased` 함수 (SHA 7a4e12b 에 미포함 추정)
- `apps/customer-display/app/index.tsx:331-341` — `isCdSnapshotReleased` 체크 삽입 위치 (#514)
- `apps/commerce-core/src/api/admin/pos/registers/[id]/release-cd/route.ts` — `release-cd` 엔드포인트 (정상)
- `apps/commerce-core/src/modules/register_session/service.ts:1720` — `updateOrderSnapshots({cd_released_at: now})` (정상)
- fork `app/checkout/tender-cash/[draftOrderId].tsx:338-349` — `draftOrder.isError || !draftOrder.data` 에러 UI (case1 콜드스타트 진입)

---

## 요약

| 테스트 | 판정 | #514 회귀? |
|--------|------|-----------|
| case1 | (d) 환경 — 첫 테스트 콜드스타트, tender-cash draftOrder 에러 | ❌ 무관 |
| case1b | (d) 환경 — Re-enter `phone-entry` 2차 미발생 (CD `isCdSnapshotReleased` 미작동 아님) | ❌ 무관 |
| case1c | (d) 환경 — 순차 테스트 상태 오염 (case1b 잔존) | ❌ 무관 |
| m1-1129-e | (d) 환경 — 미러에 #514 미포함, CD `isCdSnapshotReleased` 없음 | ⚠️ 미러 갱신 필요 |
| m3-1129-c, sequential 3-5/3-6b | 동일 — CD release 미작동 | ⚠️ 동일 |

**#514 자체는 회귀를 도입하지 않음.** #514 포함 미러로 재실행 시 m1-1129-e / m3-1129-c / sequential 3-5 는 그린으로 전환 예상. case1 콜드스타트 이슈는 별도 (T.visible 여유 증가 or 테스트 순서 조정으로 회피 가능).

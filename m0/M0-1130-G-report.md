# M0-1130-G · F2(QRIS→Enter phone 활성) 실조합 + S08 pos_order_num 조사

F2 실조합: (가)제품 정상·스펙 문제 · 버튼 상태 활성(enabled) · S08 pos_order_num: 제품 문제 PR 발의 예정 · 운영에서 빌 수 있음 O.

## 판정 근거 (초안 — 작업 중)

**F2 (QRIS 선택 → Enter phone 버튼 활성)** — (가) 제품 정상

storeport 서버 `apps/commerce-core/src/modules/register_session/lifecycle.ts:527-553` `deriveTender()` 가 `snapshot.pos_screen === "payment_qris"` 를 받으면 `tender.method = "qris"` 로 직렬화. 손님 화면 `apps/customer-display/src/lib/cd-screen-selector.ts:107-117` `selectCdView()` 가 `flow === "none"` + `tender.method === "qris"` + `phase !== "failed"|"cancelled"` 조건에서 `{kind: "qris-full", enterPhoneEnabled: true}` 반환. `apps/customer-display/src/screens/QrisScreen.tsx:269-295` 가 `testID="qris-enter-phone-button"` 를 `disabled={!enterPhoneEnabled}` 로 렌더 → 활성 상태 버튼이 보임. **키패드(`keypad-panel`)는 버튼 누른 다음**에 `handleCdAction({type:"start_entry"})` → 서버가 `customer_flow.state="entering"` 으로 전이시킨 뒤에만 노출 (`selectCdView` phone-flow 분기).

리허설 S04 스펙 `04-qris-select-enables-keypad.spec.ts:20-23` 은 QRIS 탭 선택 직후 `keypad-panel` 을 기다림 — 버튼을 누르지 않음. 그래서 12s 미노출로 실패. 기존 storeport 테스트 `apps/customer-display/e2e/cd-pos-sync-v4-qris-none.spec.ts:132-140` 는 올바르게 `qris-enter-phone-button` 의 `toBeVisible` + `toBeEnabled` 를 어서션함 (M0-1126-H · V4-4 결정).

**S08 (pos_order_num 영수증 미노출)** — 제품 문제 · 운영에서도 빌 수 있음

`pos_order_num` 할당 지점:
- `apps/commerce-core/src/modules/register_session/service.ts:293` (`startSnapshotForRegister`)
- `apps/commerce-core/src/modules/register_session/service.ts:447` (`upsertSnapshotForRegister` 신규 멀티카트 분기)
- 둘 다 `allocatePosShortNumber(stock_location_id, register_session_id, pgConnection)` 호출. **`stock_location_id` 와 `pgConnection` 둘 다 truthy** 여야 함 (`service.ts:262-269`).

두 경로가 호출되는 곳:
- ✅ `apps/commerce-core/src/api/admin/pos/orders/[id]/checkout-snapshot/route.ts:145-161` — `stock_location_id` + `pgConnection` 둘 다 전달.
- ❌ `apps/commerce-core/src/api/admin/pos/orders/[id]/tenders/route.ts:1117-1125` (QRIS short-circuit fallback) — 둘 다 **미전달**.
- ❌ `apps/commerce-core/src/api/admin/pos/orders/[id]/tenders/route.ts:1249-1257` (cash/card fallback) — 둘 다 **미전달**.

**운영 영향**: 현재 설계상 POS 는 checkout 진입 시 `checkout-snapshot` 을 먼저 보낸 뒤 `tenders` 를 쳐야 함. 그러나 (a) POS 앱이 어떤 이유로 `checkout-snapshot` 을 건너뛰면 (레거시 POS · 네트워크 실패 · 레이스), (b) `tenders` 가 `upsertSnapshotForRegister` fallback 으로 들어가 신규 snapshot 을 만드는데 `stock_location_id`/`pgConnection` 미전달이므로 `pos_order_num = null`. fork#320 이 머지돼 `ReceiptCard.tsx` 가 `display_id` 폴백을 제거했으므로 그런 주문은 영수증 `#N` 줄이 통째로 빠짐.

(상세 수정 PR 링크 · 실기 스크린샷 · `gh pr checks` 표는 작업 완료 후 하단에 업데이트)

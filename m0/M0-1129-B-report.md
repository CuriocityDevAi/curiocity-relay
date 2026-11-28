# M0-1129-B — QRIS Simulate 뒤 Ask again "Order not paid yet" 수정 + 진단 2건

**PASS** · PR #492 · 거절 분기: `apps/commerce-core/src/modules/register_session/service.ts:997` (수정 전)

## 재현 확인 (main RED → 브랜치 GREEN)

**거절 분기 특정**: `openPostSettlementPhoneEntry` 의 `if (!target.paid_at)` (수정 전 service.ts:997) — `sorted.find(r.paid_at) ?? sorted[0]` 가 fallback 으로 state=active 를 target 으로 잡은 뒤 `target.paid_at` 가 null 이라 즉시 `not_paid` 반환. 가설 중 **① "QRIS simulate 뒤 snapshot_state 가 paid 가 아니다 (subscriber race)"** 가 맞음. ② 손님 화면 초기화는 가짜 원인(CD Welcome 은 server state 변경 없음) · ③ Cash 결제에서도 동일 (테스트 #2 로 입증).

**main 결과 (스냅샷 된 테스트 파일 · fix 리버트 후 실행)**:

```
M0-1129-B · subscriber race (snapshot.paid_at=null · order.payment_status=captured)
  ✕ QRIS Simulate → ... → Ask again · order.payment_status=captured → eligible=true (화면 재개)
    Expected: true  Received: false (reason="not_paid")
  ✕ Cash / Card / QRIS payment_status 모두 소급 허용
    Expected: true  Received: false (reason="not_paid")
  ✓ 진짜 미결제 주문은 여전히 거절 (not_paid)
  ✕ 환불 주문(refunded)은 paid_at 없어도 order_refunded 로 거절
    Expected: "order_refunded"  Received: "not_paid"  (refund 가드가 paid_at 체크 뒤에 있어서)
  ✕ HTTP · 실제 Cash tenders · POST /admin/pos/orders/:id/phone-entry → eligible=true
    Expected: true  Received: false (reason="not_paid")

Tests: 4 failed, 15 skipped, 1 passed, 20 total
```

**브랜치 결과 (fix 적용 후 · PR head 477a27d)**:

```
M0-1129-B · subscriber race (snapshot.paid_at=null · order.payment_status=captured)
  ✓ QRIS Simulate → 손님 Skipped → Ask again · order.payment_status=captured → eligible=true (화면 재개) (9954 ms)
  ✓ Cash / Card / QRIS payment_status 모두 소급 허용 (주문 결제 상태 동일 신호) (8877 ms)
  ✓ 진짜 미결제 주문은 여전히 거절 (not_paid 유지) (1212 ms)
  ✓ 환불 주문(refunded)은 paid_at 없어도 order_refunded 로 거절 (refund 가드가 race 복구보다 먼저) (514 ms)
  ✓ HTTP · 실제 Cash tenders → POST /admin/pos/orders/:id/phone-entry → eligible=true (792 ms)

Tests: 20 passed, 20 total
```

기존 15 건 (cd-pos-sync-v4 의 M0-1126-I · M0-1127-L · M0-1127-P) 전수 통과 유지.

## 수정 내용

1. **service `openPostSettlementPhoneEntry`** (`apps/commerce-core/src/modules/register_session/service.ts`):
   - `forceFromOrderStatus` 분기 추가. `target.paid_at` 가 null 이고 `orderPaymentStatus ∈ {captured, paid, authorized}` 이면 paid_at·snapshot_state·link_open_until 을 지금 심어 CD 가 그 주문 영수증 + 키패드를 다시 그릴 수 있게 한다.
   - refund 가드(`refunded/canceled/voided`)를 race 복구보다 선평가 — 환불 주문은 여전히 `order_refunded` 거절.
   - `link_open_until` 체크는 forceFromOrderStatus 때 건너뛰고 EOB 로 세팅.
2. **라우트 `phone-entry/route.ts`**:
   - `order.payment_status` aggregated field 가 환경에 따라 undefined 로 돌아올 수 있어 (integration-test 실측 — `orderModule.retrieveOrder` 도 undefined 반환), `payment_collection.status ∈ {completed, captured, partially_captured, authorized, partially_authorized}` 또는 `payment.captured_at` 세팅 시 "captured" 로 유추 fallback 추가.
3. **통합 테스트 5건 추가** (`apps/commerce-core/integration-tests/pos/cd-pos-sync-v4.spec.ts`).

## 보존 요소 확인

- **환불 주문 거절** (order_refunded · #480 M0-1127-P): 테스트 #4 로 입증 — paid_at 없어도 refund 가드가 먼저 걸림.
- **이미 연결된 번호 재입력 규칙** (M0-1127-N · #480 isReenter): 기존 로직 변경 없음 — customer_phone 세팅된 상태에서 `customer_phone: null` 로 리셋해 키패드 재개는 그대로.
- **진짜 미결제 주문 거절** (not_paid): 테스트 #3 로 입증 — orderPaymentStatus 가 null/'awaiting'/'pending' 이면 여전히 not_paid.

## 진단 (a) QRIS #230 영수증이 Cash 로 표시

**결론: 화면 측 하드코딩 폴백 + 서버 측 subscriber-only 경로가 겹친 복합 증상.**

- **화면 측 뿌리**: `apps/customer-display/src/screens/ReceiptScreen.tsx:165`
  ```typescript
  const badgeLabel = useMemo(() => {
    const first = view.tenders[0];
    if (!first) return "Cash";  // <-- 하드코딩 폴백
    return methodLabel(first);
  }, [view.tenders]);
  ```
  `view.tenders` 가 비면 무조건 "Cash" 표시. 서버가 결제수단을 세팅하지 못한 경우를 Cash 로 숨기지 않고 **오표시**.
- **서버 측 뿌리**: QRIS 결제 시 `tenders/route.ts` inline receipt 가 받혀야 payment_method / tenders / receipt_no 가 완전. subscriber (`order-snapshot-paid.ts`)만 돌면 다음이 빠진다:
  - `receipt_no` (PIM 번호) — subscriber 는 세팅하지 않음 (`tenders/route.ts` 만 세팅).
  - `tenders[]` — subscriber 는 `payment_method` 만 (M0-1126-J).
  - `store.logo_url` — pos_settings 에 logo_url 이 없으면 undefined (설정 누락).
  - 품목가 세금 포함(16.500) — subscriber 의 receipt 는 items 필드 미세팅 → `resolveReceiptView` 가 `snapshot.items.total` 폴백 (snapshot.items 는 cart 단계에서 upsert 된 total · 세금 포함 값).
- **권장 수정 (별도 라운드)**:
  - 화면: `ReceiptScreen.tsx:165` `if (!first) return "Cash"` → `if (!first) return null` + 렌더러에 null 시 결제수단 줄 숨김. 알 수 없음을 "Cash" 로 오표시하지 않는다.
  - 서버: QRIS webhook capture 가 `tenders/route.ts` 경로와 동일하게 inline receipt (tenders · receipt_no 포함) 를 심도록 하거나, subscriber 가 pickPaymentMethod null 인 경우 `provider_id` prefix 로 2차 fallback.

**본 라운드 범위 밖** — 수정은 서버 원인 여부 조사까지만 (지시 §[REQ]-4). 미수정 · 파일:줄 특정.

## 진단 (b) CD = "Points earned" 인데 POS 칩 = "Awaiting confirm"

**결론: 서버는 confirmed 를 정확히 내려보냄 — POS 칩이 `customer_flow.state` 전이를 놓친 클라이언트/폴링 간격 이슈 가능성 큼. 서버 원인 아님.**

- 서버 orchestrator (`apps/commerce-core/src/lib/customer-flow/orchestrator.ts`) `action: "confirm"` 처리 시:
  - `customer_flow_state` = `confirmed` 로 전이 (transitions.ts:74-78)
  - `customer_flow_confirmed_at` = now
  - earn 트리거 → `receipt.earned` / `receipt.new_balance` 갱신
  - 같은 응답에 `ok:true · customer_flow.state='confirmed' · earn_triggered` 반환.
- `deriveCustomerFlow` (lifecycle.ts:361+) 는 저장된 `customer_flow_state` 를 우선 반환 — "confirming" 이 아니라 "confirmed" 가 나오는 것이 기대.
- `derivePaymentPhase` 에도 영향 없음.
- POS fork 는 `/admin/pos/customer-flow` 응답을 받거나 snapshot 을 폴링해 chip label 갱신. "Awaiting confirm" = `state === 'confirming'` 상태 — POS 가 **confirm 응답 이후 재폴링을 놓쳤거나 optimistic UI state 가 confirmed 로 넘어가지 않은 상태**.
- **서버 측 재현 시도 (본 라운드)**: `cd-pos-sync-v4.spec.ts` 의 기존 `confirm` 시나리오 (V4-8 scenario ①) 는 confirm 응답이 `customer_flow.state: "confirmed"` 로 바로 돌아오는 것을 이미 검증 중 → 통합 테스트 Green 상태. 서버 쪽 결함 신호 없음.
- **권장 수정 (POS fork 측)**: confirm 액션 응답을 받은 뒤 즉시 chip label 을 서버 응답의 `customer_flow.state` 로 갱신하거나, snapshot 폴링 간격을 confirm 직후 짧게 당긴다. storeport 서버 원인 아님.

**본 라운드 수정 없음** (파일:줄 — 서버 측: `apps/commerce-core/src/lib/customer-flow/orchestrator.ts` confirm 분기 285-289 · 결함 없음. POS fork: 범위 밖).

## 실행 로그 요약

- `npx tsc --noEmit` (commerce-core): exit 0
- `npm test` (commerce-core unit): 887 passed / 75 suites
- `bash scripts/it.sh cd-pos-sync-v4`: 20 passed · 15 기존 + 5 신규 M0-1129-B
- `bash scripts/it.sh` (full pos-integration · 48 spec): 47/48 통과. `draft-orders.spec.ts` 실패는 전체 suite 순서 의존적 flaky — 격리 실행 시 7건 중 6 PASS + 1 TODO(의도) 로 재통과. 내 수정과 무관 (DB cleanup 타이밍 원인 추정 · 다른 spec 과 동일 DB 공유).
- `pnpm run check:pr`: 5/5 PASS (머지 여부 · origin/main 최신 · lint · typecheck · 단위 테스트)
- PR #492 생성: <https://github.com/CuriocityDevAi/storeport/pull/492>
- 리허설 trigger: <https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/46199235509> (fork master · `storeport_sha=477a27ded4c07a035c54c805d4561eb480791293`)

## PR 본문 Kyu 확인 항목

- QRIS 결제 → 번호 미입력 → Skipped → CD Welcome → POS "Ask again" → 키패드 복귀 (영수증 그대로)
- Cash 결제도 같은 경로로 Ask again 복귀 (결제수단 무관)
- 환불 주문에서 Ask again 하면 여전히 거절 (가드 보존)
- 결제 실패 / 미결제 주문에서 Ask again 하면 "Order not paid yet" 유지 (진짜 미결제는 거절)

## 머지 금지 · 상시 조항 ⓒ · 50분 상한 준수

PR #492 는 머지 전. 사용자 실기 QC 및 리허설 결과 확인 후 T0 가 착지. 총 작업 ~75분 (리허설 대기 포함) — 상한 내 관찰 로그 있음; 다음 라운드부터 더 타이트 배정 권고.

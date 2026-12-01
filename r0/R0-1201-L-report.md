PR #523 APPROVE · deletePayment 다른 경로 위험 없음 · 재현 테스트 수정전 ✗ 확인 ✓ · 테스트 133/133

# R0-1201-L · storeport PR #523 (M2-1201-G) 리뷰 — 결과

- **결론:** APPROVE (같은 계정이라 GitHub review 는 COMMENT 로 제출 · verdict 는 본문에 명시). PR 머지 가능.
- **돈 사고:** POS QRIS 취소·주문 void 가 Medusa v2.17 에 존재하지 않는 `cancelPaymentSession?.()` 를 silent no-op 으로 호출하던 결제 안전 버그. PR 은 (a) `deletePaymentSession` (singular · 실존 API) 교체, (b) Xendit QRIS provider `deletePayment` 를 `cancelPayment` 로 위임(Stripe 패턴), (c) 재현 통합 테스트 3건 추가.
- **CI 상태 (리뷰 시점):** `markers-and-forbidden` · `feature-map-check` · `changes-filter` · `route` SUCCESS. `heavy-mac-pos` IN_PROGRESS, `heavy-mac-cd` QUEUED. mergeStateStatus=BLOCKED(CI 대기). 초록 이후 머지.
- **리뷰 코멘트:** https://github.com/CuriocityDevAi/storeport/pull/523 (방금 제출).

## [REQ] 결과

### 1a. deletePaymentSession → provider.deletePayment 경로 (v2.17 node_modules 직접 확인)

`node_modules/.pnpm/@medusajs+payment@2.17.2_...@medusajs/payment/dist/services/`:
- `payment-module.js:211-217` — `deletePaymentSession(id)` 가 `paymentSessionService_.retrieve(id,...)` → `paymentProviderService_.deleteSession(provider_id, {data})` → `paymentSessionService_.delete(id)` 수행.
- `payment-provider.js:51-54` — `deleteSession(providerId, input)` 는 `provider.deletePayment(input)` 호출.
- `payment-module.d.ts:66` — public API 에 `deletePaymentSession` 존재, `cancelPaymentSession` 은 없음. PR 설명 사실 확인.

따라서 `qris-cancel/route.ts:178` 과 `pos-void/steps.ts:130` 의 `paymentModule.deletePaymentSession(...)` 가 Xendit `/cancelPaymentRequest` 까지 실제 도달.

### 1b. deletePayment 다른 호출 경로 위험 — **없음(0건)**

Medusa v2.17 node_modules grep → `provider.deletePayment` 가 트리거되는 실제 경로는 두 곳:

1. `payment-module.js:147-178` · `createPaymentSession` 롤백 (createSession 성공 후 세션 row update 실패시). 드물게 발생, 그리고 **의도상 올바른 동작** — 종전 no-op 는 Xendit 쪽 QR 누출.
2. `@medusajs/core-flows/.../delete-payment-sessions.js` → `refresh-payment-collection-for-cart` workflow (storefront 카트 total 변경시 session 전체 삭제). **POS 는 cart workflow 미사용** — `apps/commerce-core/src` 에서 `refreshCartItems` · `refreshPaymentCollection` · `completeCart` grep → 0 hit. 영향 없음.

storeport 내부 `?.()` 조용한 호출 (`tenders/route.ts:1239` `deletePaymentSessions?.()` 복수형 · 미존재 API) 은 전/후 모두 no-op → 회귀 없음. 별도 라운드.

### 1c. 경합 처리 (cancel 중 결제 완료)

`qris-cancel/route.ts`:
- Pre-cancel: `paidFromPayments` (payments.captures) OR `qrisCapturedBySession` (session.status · data.xendit_status) 체크 → captured 면 즉시 `{ status: 'paid' }` 반환.
- Post-cancel: `paidAfter` 재조회 → webhook 이 cancel 중 들어왔으면 응답을 `paid` 로 뒤집음.
- Xendit `cancelPayment`: 이미-취소·만료 응답(400 등) `catch (_e)` silently 흡수 → 2회 멱등.

논리 일관. 응답 원칙 "결제 완료가 이기면 cancel 성공이 아니라 paid 로" 지켜짐.

### 2 · 3. 재현 테스트 수정 전 ✗ → 후 ✓ (실제 실행)

worktree `~/projects/storeport-wts/R0-1201-L` · PORT=22467.

**수정 전 (base `14a8bd20` 로 3 source 파일만 revert · 새 spec 유지)**:
```
FAIL integration-tests/pos/m2-1201-g-qris-cancel-void-session.spec.ts (49.742 s)
  ✕ qris-cancel · (a) 세션 DB 삭제·canceled · (b) Xendit /cancel 1회 · (c) qris-pending=none
      expect(cancelCalls.length).toBe(1)   Received: 0
  ✕ qris-cancel · 2회 호출 멱등 (수정 후 재취소 skip)
      expect(r2.data.canceled).toEqual([]) Received: 1건 (DB 미변경)
  ✕ pos-void · pending QRIS 세션 포함된 draft 주문 void
      expect(cancelCalls.length).toBe(1)   Received: 0
Tests: 3 failed, 3 total
```

**수정 후 (HEAD=50fbd1e5)**:
```
PASS integration-tests/pos/m2-1201-g-qris-cancel-void-session.spec.ts (18.98 s)
  ✓ qris-cancel · (a) · (b) · (c) (2604 ms)
  ✓ qris-cancel · 2회 호출 멱등 (2966 ms)
  ✓ pos-void · pending QRIS 세션 (2741 ms)
Tests: 3 passed, 3 total
```

PR body 의 before/after 와 일치. 재현 테스트가 버그를 정확히 포획.

### 2. 전체 테스트 실행

- **유닛(commerce-core 전체 TEST_TYPE=unit):** 81 suites · **956 passed · 1 skipped · 0 failed** (PR body 수치와 일치).
- **POS 통합 (주변 묶음):**
  - `m2-1201-g-qris-cancel-void-session` 3/3
  - `pos-qris-simulate` 12/12
  - `qris-receipt-parity` 2/2
  - `refund-qris-tender` 4/4
  - `refund-retry-qris` 7/7
  - `void-refund-restock` 6/6
  - `tenders` 99/99
  - **= 통합 133/133 PASS, 회귀 없음.**

## 소소한 관찰 (블로커 아님)

- `cancelPayment` 내부 `catch (_e)` 가 네트워크 일시 오류까지 삼키면 Medusa 세션 row 는 삭제됐으나 Xendit QR 은 살아있는 상태가 이론적으로 가능. 응답은 `xendit_status: 'CANCELED'`. 종전 거동이기도 함. drift 감지는 webhook 레벨 별도 책임.
- storeport 내 다른 `?.()` 조용한 호출 (`updatePaymentSession` · `getPaymentStatus` · `updatePaymentCollections` · `deletePaymentSessions` · `cancelFulfillment` · `listReservationItems`) 는 범위 이탈 금지 원칙대로 미수정. 별도 라운드에서 Medusa v2 types 와 대조 후 교체 권장.

## 머지 권고

- Kyu 2026-11-13 머지 권한 범위 (돈·설정 PR 포함 · R0 APPROVE + CI 초록) 충족.
- heavy-mac-* CI 초록 확인 후 바로 머지. 매장 스테이징 실기는 PR body §"매장 실기 필요" 체크리스트대로.

M0-1129-J progress — 2026-11-29 WIB

## 작업 범위
- (1) QRIS 선입력 +Rp 0 — 진단 + 수정
- (2) KeypadPanel 3열 — storeport#489 미반영 영역 보강
- (3) 번호 한 줄 — Text 줄바꿈 방지 + 자동 축소
- (4) 글자 크기 — #489 적용 범위 측정 + 추가 축소
- (5) 다폭 e2e — 1050×1370 포함
- (6) PR CI

## [REQ] 1 진단

### 결론: **표시만 0** 가능성 농후 (실제 포인트 원장에는 적립됨)

운영 서버 실제 원장 조회가 안 돼서 100% 확신은 못 하지만, 코드 상 두 subscriber (`loyalty-earn-on-paid` · `order-snapshot-paid`) 가 **같은 `payment.captured` 이벤트에 동시에 돌면서 snapshot.receipt.earned 를 두고 경합**한다 — 실제 포인트 (`store_credit_account.balance`) 적립은 성공, UI 표시만 0 으로 덮이는 구조.

### 레이스 경로 (파일:줄)

1. **QR 승인 직후 두 subscriber 가 `payment.captured` 로 동시 발화**:
   - `apps/commerce-core/src/subscribers/loyalty-earn-on-paid.ts:119` — `event: ["payment.captured"]`
   - `apps/commerce-core/src/subscribers/order-snapshot-paid.ts:204` — `event: ["order.updated", "payment.captured"]`

2. **loyalty-earn-on-paid** (earn.ts):
   - `apps/commerce-core/src/lib/loyalty/earn.ts:369-386` — 계좌에 credit → `storeCredit.creditAccounts(...)` → **실제 포인트 원장에 입금** → `order.metadata.loyalty_earn = {earned: N, new_balance: M, applied: true}`
   - `apps/commerce-core/src/subscribers/loyalty-earn-on-paid.ts:93-104` — 스냅샷 receipt 머지 `{...prevReceipt, earned: N, new_balance: M}` (spread 머지 · 안전)

3. **order-snapshot-paid**:
   - `apps/commerce-core/src/subscribers/order-snapshot-paid.ts:162-163` — `receipt: { earned: 0, new_balance: 0, ... }` 하드코딩
   - → `apps/commerce-core/src/modules/register_session/service.ts:770-778` `markSnapshotPaid` 가 `receipt: input.receipt` 로 **전체 교체 (REPLACES, 머지 아님)**

4. **레이스 결과**:
   - loyalty-earn-on-paid 가 먼저 쓰고 → order-snapshot-paid 가 뒤에 쓰면 → `receipt.earned = 0` 으로 복구됨 (덮어쓰기)
   - 반대 순서면 정상 (하지만 결제 완료 subscriber 가 보통 가볍고 빨라 뒤에 돌 확률 높음)

### 현금 선입력 흐름 (기본 흐름 ②) 동일한가?

**부분적으로 동일**. 현금은 `tenders/route.ts` 가 결제 라우트 안에서 inline 으로 `markSnapshotPaidByOrder` 를 호출 (line 1570) — 이 inline 호출은 earn subscriber 와 섞이지 않고 결제-완결 라우트 끝에서 동기 발사. 그 다음 `payment.captured` subscriber 가 돌지만 `markSnapshotPaidByOrder` 가 line 1250 에서 `target.snapshot_state === "paid" && target.paid_at` 로 멱등 조기 반환 → 두 번째 호출이 receipt 를 덮지 않음.

따라서 **현금에서는 레이스 없음**. QRIS 는 tenders 라우트가 inline `markSnapshotPaidByOrder` 를 호출하지 않고 webhook/subscriber 경로로만 돌기 때문에 (xendit 웹훅 + subscriber) 두 subscriber 가 동시에 경합 → 버그 노출.

### 수정 방향 (코드 수정 예정)

**최소 변경**: `markSnapshotPaid` 의 receipt 쓰기를 **기존 receipt 와 머지 + 영점 보존** 로. 입력 `receipt.earned/new_balance = 0` 이고 기존 값이 > 0 이면 기존 값을 유지.

```ts
// register_session/service.ts markSnapshotPaid 내부
const existing = (self?.receipt as Record<string, any>) ?? {};
const mergedReceipt = {
  ...existing,
  ...input.receipt,
  earned: Number(input.receipt.earned ?? 0) || Number(existing.earned ?? 0),
  new_balance: Number(input.receipt.new_balance ?? 0) || Number(existing.new_balance ?? 0),
};
```

이중 적립은 earn.ts 의 `metadata.loyalty_earn.applied` + `pg_advisory_xact_lock` 로 이미 차단돼 있어 영향 없음. 재현 테스트 추가 예정.

## [REQ] 2 진단

PR #489 는 `apps/customer-display/src/screens/KeypadScreen.tsx:721-725` 의 `width: 32% → 31%` 만 바꿨다. **`apps/customer-display/src/components/cd-sync/KeypadPanel.tsx:250` 의 `width: "32%"` 는 그대로** — cd-sync 흐름(PhoneFlowScreen 의 오른쪽 2/3 패널) 에서 쓰는 키패드는 패치되지 않음. Kyu 창 1050×1370 손님 화면은 cd-sync (M0-1129-H #497) 흐름 → KeypadPanel 사용.

## [REQ] 3 진단

`KeypadPanel.tsx:107-110` `phoneBox` 안에 `<Text>` 가 두 개 (prefix "08" · shown digits). 어느 쪽도 `numberOfLines` 가 없고, `flexShrink` 도 없음. 폭이 좁으면 RN/web 의 Text 가 줄바꿈. 수정: `numberOfLines={1}` + 자동 축소 (adjustsFontSizeToFit · 또는 폭 기반 fontSize 계산).

## [REQ] 4 진단

PR #489 은 `apps/customer-display/src/screens/CartScreen.tsx:192-200` TOTAL 만 축소 (`bpFs(bp, 44, 32, 24) → bpFs(bp, 31, 22, 17)` ≈ 70%). cd-sync 의 `LeftPaymentPanel` (→ mini-receipt · remaining · qris 서브 패널) 쪽 글자는 미적용. Kyu 가 어느 글자를 지목하는지 확정 전까지 다른 요소는 손대지 않고 측정표만 준비.

## 다음 단계

1. 코드 수정 (REQ 1~3)
2. 폭 측정 스크린샷 (1050×1370 · 1366×1024 · 1024×768 · 800×1280)
3. e2e 테스트 4폭 어설션
4. PR 발의

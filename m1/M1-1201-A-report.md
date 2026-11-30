case1 (b) · case1c (d) · sequential3-5 (c) · fork#327 안 됨

## 실행 환경

- run: 46480059922 · fork HEAD fc6082be (#331 CI self-sync) · 미러 storeport SHA 5baefeb
- e2e spec 소스: fork origin/master (#330) — fork#327(OPEN)는 미머지 → test.fixme 미적용

---

## 건1 · case1.spec.ts:170 — earned-amount not visible

**판정: (b) 테스트 낡음**

### 근거

```
// storeport/apps/commerce-core/src/modules/register_session/lifecycle.ts:613-618
// v1.1 · 실제 적립이 일어났을 때만 값. paid + confirmed + receipt.earned > 0 조건.
//   0 이나 null 이면 그대로 null (0 금지).
let pointsEarned: number | null = null;
if (state === "confirmed" && snapshot.snapshot_state === "paid") {
  const earnedRaw = Number(receipt.earned ?? 0);
  if (Number.isFinite(earnedRaw) && earnedRaw > 0) {
    pointsEarned = earnedRaw;
  }
}
```

test DB = earn_rate 0 → receipt.earned = 0 → `pointsEarned = null` (v1.1 "0 금지" 설계).

```
// storeport/apps/customer-display/src/components/cd-sync/EarnedPanel.tsx:30-37
{points_earned != null && (
  <Text testID="earned-amount">
    +{formatRp(points_earned)}
  </Text>
)}
```

`points_earned=null` → `earned-amount` testid 미출력. `earned-panel` 자체는 나타나지만 (`rightPanel="earned"` 조건은 `customer_flow=confirmed && payment_phase=paid`로 충족), 금액 Text 미노출.

테스트 주석 "earn_rate 는 Admin 설정값 (test DB = 0 → earned=0 가 정상)" 은 v1.1 "0 금지" 규칙 이전 가정. 테스트가 낡음.

### 최소 수정안 (테스트 쪽)

case1.spec.ts:169-174 를 조건부로 변경:
```ts
// earned-amount 는 points_earned > 0 일 때만 렌더 (lifecycle.ts v1.1 "0 금지").
// test DB earn_rate=0 → earned=0 → 미노출. 블록 전체 조건부로 처리.
const hasEarnedAmount = await earnedAmount.isVisible().catch(() => false);
if (hasEarnedAmount) {
  await expect(earnedAmount).toContainText(/\+Rp\s*[\d,.]+/, { timeout: T.visible });
}
```
또는 test DB에 earn_rate > 0 세팅.

---

## 건3 · case1c-existing-customer.spec.ts:83 — locator.click Timeout 5000ms

**판정: (d) 타이밍**

### 근거

origin/master 기준 line 83 = `checkout-pay-cash.click({ timeout: T.action=5000ms })`.

`checkout-pay-cash` 버튼: `app/checkout/[draftOrderId].tsx:343`
```ts
const payDisabled = !isDraftOrder || !items.length || preorderMissingPickup
  || quote.isLoading || paymentLocked; // ← line 343
// ...
<Button disabled={payDisabled} testID="checkout-pay-cash" ...>Cash</Button>
```

`paymentLocked` 계산: `app/checkout/[draftOrderId].tsx:134-140`
```ts
const paymentLocked = React.useMemo(() => {
  const occupant = cdOccupancy?.cdOccupant;
  if (!occupant) return false;
  if (occupant.state !== 'in_progress') return false;
  if (occupant.order_id === draftOrderId) return false; // 자기 주문은 허용
  return true;
}, [cdOccupancy, draftOrderId]);
```

**case1b 종료 상태**: case1b.spec.ts 말미에서 `reenterBtn.click()` → `customer_flow = "entering"` 전이. lifecycle.ts:211:
```ts
if (flow === "entering" || flow === "first_visit" || flow === "confirming") {
  return { state: "in_progress" };  // 시간 제한 없음 (서버 타이머 20s skip)
}
```
"entering" 상태는 20s 서버 타이머 전까지 `in_progress` 무제한 유지.

**실행 순서**: `e2e/cd-pos/playwright.config.ts:16-17` → `workers: 1, fullyParallel: false` → 알파벳 순 순차 실행 (case1b → case1c). `signIn()` pos-auth.ts:69-74에서 기존 open register_session 재사용 → 같은 register_session 공유.

case1c 체크아웃 로딩 시 `useCdOccupancyData(registerId)` → case1b 주문 `in_progress`(entering) + case1c 주문과 다른 order_id → `paymentLocked=true` → `checkout-pay-cash disabled` → T.action=5000ms 초과.

### 최소 수정안 (테스트 쪽)

case1b.spec.ts 종료 전 CD occupancy release API 호출:
```ts
await fetch(`${MEDUSA_URL()}/admin/pos/registers/${session.register_session_id}/request-cd-release`, {
  method: "POST", headers: { authorization: `Bearer ${session.token}` }
});
```
또는 sequential.spec.ts 패턴처럼 beforeEach에서 register_session 초기화.

---

## 건4 · sequential.spec.ts:109 — main-screen not visible

**판정: (c) 아직 승인 안 된 새 규칙 기대 (fixme 대상)**

### 근거

origin/master의 sequential.spec.ts:84:
```ts
test("3-5 연속: Order A hand-over → CD 대기 화면 → ...", async ({...}) => {
```
`test.fixme` 없음 → 실제 실행됨.

PR#327(fork#327=OPEN)이 `test.fixme`를 추가하려 했으나 미머지:
```ts
// current branch (PR#327): line 85
// Kyu 17:18 규칙 설계심 승인 대기 · ledger/decision-kyu-cd-handover-phone-20261130-1718.md
test.fixme("3-5 연속: Order A hand-over → CD 대기 화면 → ...", ...)
```

hand-over 후 CD가 `main-screen`으로 전환되는 규칙(Kyu 17:18)은 설계심 승인 대기 상태. 현재 앱(origin/master)에서 hand-over 클릭 시 POS는 sell 화면으로 전환하지만, CD는 이전 주문의 phone-flow 화면에 머뭄 → `main-screen` timeout(T.settle=15000ms).

### fork#327 왜 안 됐는가

`gh pr list` 결과: PR#327 상태 = **OPEN** (branch: test/M1-1130-AC-e2e-spec-fixes). 미머지로 CI는 origin/master(#330 기반) 스펙 사용 → `test.fixme` 없는 버전으로 실행됨.

### 최소 수정안

fork#327 머지 (Kyu 17:18 승인 후) → `test.fixme` 적용됨. 또는 sequential.spec.ts:84에 즉시 `test.fixme` 추가 (별도 PR).

---

## 요약

| 건 | 판정 | 핵심 파일:줄 |
|----|------|-------------|
| case1 earned-amount not visible | (b) 테스트 낡음 | lifecycle.ts:613-618 "0 금지" v1.1 · EarnedPanel.tsx:30 |
| case1c checkout-pay-cash click timeout | (d) 타이밍 | case1b re-enter 잔류 · checkout/[id].tsx:343 paymentLocked · lifecycle.ts:211 entering=in_progress 무제한 |
| sequential R4-3-5 main-screen timeout | (c) 미승인 규칙 기대 | Kyu 17:18 hand-over→main-screen 미승인 · fork#327 OPEN |
| fork#327 | 안 됨 (OPEN) | test/M1-1130-AC-e2e-spec-fixes |

새 CI 없음 · 코드 수정 없음.

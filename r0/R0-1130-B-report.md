storeport#506 REQUEST_CHANGES · 선-확정 재현 main=0 / PR=실제값 O · migration 없음

# R0-1130-B — storeport#506 리뷰 리포트

날짜: 2026-11-30  
PR: https://github.com/CuriocityDevAi/storeport/pull/506  
브랜치: feat/M0-1130-A-cd-earn-preconfirm → main  
기준 커밋(PR): 131dd38f (branch update 후)  
기준 커밋(main): 6706d16d  

---

## 1. 뿌리 확인

**파일**: `apps/commerce-core/src/subscribers/loyalty-earn-on-paid.ts`

```typescript
// main 브랜치 (버그)
const order = await orderModule.retrieveOrder(orderId).catch(() => null);
const status = String(order?.payment_status ?? "").toLowerCase();
if (status !== "captured" && status !== "paid") return;  // ← 항상 조기 종료
```

`orderModule.retrieveOrder()` 는 Medusa v2 raw 컬럼만 반환. `payment_status` 는 계산 필드이므로 항상 `undefined`. 조기 return → 적립 함수 미호출.

**영향 범위**: 결제 방식(Cash/QRIS/EDC) 무관, **선-확정(결제 전 Yes) 시 모두** `earned=0`. QRIS 전용 버그가 아님.

---

## 2. 통합 재현 결과

환경: 로컬 Postgres + 실제 Medusa 컨테이너 (`medusaIntegrationTestRunner`) + 실제 이벤트/구독 경로

| 순서 | 시나리오 | main (6706d16) | PR (131dd38f) |
|------|----------|----------------|---------------|
| ROOT | `retrieveOrder.payment_status` | `undefined` | `undefined` (동일) |
| ① | 선-확정 → 결제 승인 (Cash 50,000 IDR) | `earned=0` **BUG** | `earned=500` **PASS** |
| ② | 결제 후 confirming 상태 | `earned=0` | `earned=0` |
| ③ | skipped 상태 | `earned=0` | `earned=0` |

### Main 브랜치 실행 로그

```
[R0-1130-B ROOT] retrieveOrder.payment_status = undefined
[R0-1130-B ROOT] query.graph.payment_status = undefined
[R0-1130-B ROOT] query.graph.pc.status = "completed"
[R0-1130-B ROOT] query.graph.payment.captured_at = "2026-11-30T..."
[R0-1130-B ①] balanceBefore=0 balanceAfter=0 earned=0
[R0-1130-B ①] snapshot.receipt.earned=0 new_balance=0
[R0-1130-B ②] earned=0 (기대값: 0 · confirming 상태)
[R0-1130-B ③] earned=0 (기대값: 0 · skipped 상태)
FAIL integration-tests/loyalty/r0-1130b-preconfirm.temp.spec.ts (19.835 s)
  ✓ ROOT (3094ms)
  ✕ ① 선-확정 → earned=0 (BUG)
  ✓ ② confirming → earned=0
  ✓ ③ skip → earned=0
Tests: 1 failed, 3 passed, 4 total
```

### PR 브랜치 실행 로그

```
[R0-1130-B ROOT] retrieveOrder.payment_status = undefined
[R0-1130-B ROOT] query.graph.payment_status = undefined
[R0-1130-B ROOT] query.graph.pc.status = "completed"
[R0-1130-B ROOT] query.graph.payment.captured_at = "2026-11-30T..."
[R0-1130-B ①] balanceBefore=0 balanceAfter=500 earned=500
[R0-1130-B ①] snapshot.receipt.earned=500 new_balance=500
[R0-1130-B ①] CD API /snapshots/active earned=500 new_balance=500
[R0-1130-B ②] earned=0 (기대값: 0 · confirming 상태)
[R0-1130-B ③] earned=0 (기대값: 0 · skipped 상태)
PASS integration-tests/loyalty/r0-1130b-preconfirm.temp.spec.ts (16.748 s)
  ✓ ROOT (814ms)
  ✓ ① 선-확정 → earned=500 (FIX)
  ✓ ② confirming → earned=0
  ✓ ③ skip → earned=0
Tests: 4 passed, 4 total
```

PR의 `resolveCapturedState()`: `query.graph` 의 `payment_collections.status="completed"` 를 fallback으로 사용 → 올바르게 captured 판단.

증거 파일: `~/projects/curiocity-relay/r0/evidence/R0-1130-B/`

---

## 3. 이중 적립

- `pg_advisory_xact_lock('loyalty-earn:' + orderId)` + `metadata.loyalty_earn.applied` 플래그로 1회 보장
- orchestrator confirm 경로에서 `isCompleted=true` 시 earn 경로와 subscriber earn 경로의 충돌 가능성은 미검증 — 명시 요청

---

## 4. DB 마이그레이션

없음 (`gh pr diff 506 --name-only | grep migration` 결과 없음).

---

## 5. CI 상태 (기준 131dd38f)

| 잡 | 상태 |
|----|------|
| check | pass |
| changes-filter | pass |
| markers-and-forbidden | pass |
| route | pass |
| fork e2e-cd-pos 트리거 | pass |
| heavy-cloud | skipping |
| heavy-mac-pos | pending |
| heavy-mac-cd | pending |

Branch update: `gh pr update-branch --rebase` 완료 (기준 6706d16d 이상 확인).

---

## 판정: REQUEST_CHANGES

수정 로직 자체는 정확. main=0 / PR=500 직접 실행으로 증명.

**요청 사항:**
1. `integration-tests/loyalty/` 에 통합 테스트 추가 (현재 `*.unit.spec.ts` 만 있음). ① 선-확정 → 결제 → `earned>0` 케이스 최소 1건.
2. orchestrator + subscriber 이중 적립 방지 경로 명시 (코드 또는 테스트).

---

## 메모

- 임시 테스트 파일 (`r0-1130b-preconfirm.temp.spec.ts`) 커밋 없음 — 증거 폴더에만 보관
- 60분 상한 준수 · 30분 중간 리포트 푸시 완료

# M2-1129-B

PARTIAL — 리허설 RED (race condition storeport main 현존 확인) · M0 버그 리포트 완료 · PR #302 본문 갱신

---

## 리허설 결과

| run | fork commit | storeport SHA | 결과 | 실패 위치 |
|-----|-------------|---------------|------|-----------|
| **46197520146** | d62c20a (injection 제거) | 2c6b08e5 (main) | **FAIL** | `case1c-existing-customer.spec.ts:134` earned-panel (15s timeout) |

Run URL: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/46197520146

PR: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/302

---

## (a) storeport main 에서 race 아직 발생하는가?

**YES.** run 46197520146 (injection 없음 · storeport SHA `2c6b08e5`) → `earned-panel` not found (15s timeout). `confirm` 이 wrong snapshot 에 적용되어 `invalid_transition` → CD → keypad → earned-panel 미등장.

이전 injection 추가 run(46195717288)이 confirm-panel에서 실패한 것은 `cdPage.route` 인터셉터가 추가한 비동기 지연이 `submit_phone` 응답 타이밍을 틀어 snapshot poll 응답이 먼저 도착한 부작용으로 추정. injection은 버그를 가리지 못했고 오히려 별도 실패 지점을 유발.

---

## (b) 제품 버그 위치 (파일:줄 · pickBestSnapshot이 paid 대신 active를 고르는 조건)

**경쟁 메커니즘**:

1. `submit_phone` 처리 (`orchestrator.ts:206-214`) → 스냅샷에 `customer_phone = e164` 세팅
2. 이후 `isPhoneEntryOpen` 호출 시 (`lifecycle.ts:135`):
   ```
   if (snapshot.customer_phone) return false;   ← customer_phone 세팅되면 즉시 false
   ```
   → paid 스냅샷 rank 1(phone_entry_open) → **rank 3(paid)** 하락
3. POS 자동 생성 active 스냅샷은 rank 2 유지
4. `confirm` without snapshot_id → `customer-flow/route.ts:100`:
   ```
   snapshot = await (svc as any).getActiveSnapshotByStockLocation(...)
   ```
   → `service.ts:1511` → `service.ts:637` → `pickBestSnapshot(alive, now)` (`lifecycle.ts:168`)
5. `pickBestSnapshot` rank 비교 (`lifecycle.ts:174-176`):
   ```
   if (isPhoneEntryOpen(s, now)) return 1;   // paid+customer_phone 세팅 → false
   if (s.snapshot_state === "active") return 2;  // active 스냅샷
   if (s.snapshot_state === "paid") return 3;    // paid 스냅샷 (customer_phone 세팅 후)
   ```
   → **active(rank 2) > paid(rank 3)** → active 선택
6. `confirm` → active 스냅샷 → `invalid_transition` (state=none) → CD → keypad → earned-panel 미등장

**핵심 버그 위치**:
- `apps/commerce-core/src/modules/register_session/lifecycle.ts:135`
  — `isPhoneEntryOpen`이 `customer_flow_state=confirming` 중에도 `customer_phone` 세팅 시 false 반환
- `apps/commerce-core/src/modules/register_session/lifecycle.ts:174-176`
  — `pickBestSnapshot` rank: active=2, paid(customer_phone 세팅 후)=3 → active 우선

**수정 방향 (M0 소관)**:
- `lifecycle.ts:131-137`의 `isPhoneEntryOpen`에서 `customer_flow_state ∈ {entering, first_visit, confirming}` 이면 customer_phone 세팅에도 불구하고 `true` 반환 유지
- 또는 `pickBestSnapshot`에 paid+confirming 전용 중간 rank(1.5) 추가

---

## 작업 내역

- commit `d62c20a`: M2-1129-A의 snapshot_id injection 제거 (원래 흐름 복원)
- fork branch `test/M2-1128-F-existing-customer-green` push → run 46197520146 트리거
- PR #302 본문 갱신 (race 메커니즘 · 버그 위치 · 리허설 이력)
- 테스트 자체는 M0의 `lifecycle.ts:135` 수정 완료 후 재리허설 시 GREEN 예상

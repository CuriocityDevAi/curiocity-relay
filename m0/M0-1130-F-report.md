sp#506 회귀 X · 증상(테스트 가정 오류 — 운영 화면 정상) · 운영 영향 경로(없음 · 세 경로 ①②③ 중 어느 것도 회귀 없음) · PR 없음

# M0-1130-F · sp#506 머지 뒤 earned-amount 미노출 — 회귀 아님 판정

작성: 2026-11-30 · 담당: M0 · 참조 ledger: m3/M3-1130-G-report.md · m2/M2-1130-B-report.md · ledger/night-changes-20261130-add.md · ledger/decision-kyu-cd-test-20261130-0016.md

---

## 판정 — **회귀 아님 (X)**. sp#506 의 UI 변경은 **원장 기대 동작 그대로**. 코드 수정 없음. PR 없음.

### 근거 한 문단

sp#506 (9ad7ac17) 의 `apps/customer-display/src/screens/PhoneFlowScreen.tsx:129-150` 은 "두 출처 모두 > 0" 이 아니라 **OR 분기** — `flowEarned > 0 ? flowEarned : (receiptEarned > 0 ? receiptEarned : null)` — 로 한쪽만 > 0 이어도 숫자 줄을 그린다. 큐 프롬프트의 의심("둘 모두 > 0 일 때만")은 코드와 일치하지 않는다. fork `e2e/cd-pos/case1.spec.ts:170` 이 운영 환경과 다른 **test DB 의 `earn_rate = 0` 조건**(테스트 자체 주석 line 171: *"test DB=0 → earned=0 정상"*)에서 "`+Rp 0` 가 보여야 한다"는 **기존 버그의 가시성**을 어설션하고 있었고, sp#506 가 그 "+Rp 0" 자체를 재진단 대상으로 숨긴 것이 테스트 실패의 원인이다. 운영 환경에서는 `earn_rate > 0` → `receipt.earned > 0` → `flow.points_earned = receipt.earned` (서버 `apps/commerce-core/src/modules/register_session/lifecycle.ts:648-654` 에서 earned>0 일 때만 세팅) → OR 분기의 **양쪽** 모두 > 0 → 숫자 줄 정상 표시. 즉 Kyu 11-30 00:16 "+Rp 0" 재현 버그는 수정됐고, 테스트 통과에만 쓰이던 "+Rp 0" 가시성은 사라졌으며, 운영의 적립 숫자 표시는 보존된다.

---

## 1. 두 run 비교 (fork `e2e/cd-pos/case1.spec.ts`)

| 항목 | run 46298514690 (storeport 659c140, pre-sp#506) | run 46306126848 (storeport 9ad7ac17, post-sp#506) |
|---|---|---|
| 결과 | ✅ pass (12.7s) — M2-1130-B-report.md:114 | ❌ fail at line 170 — "element(s) not found" for `getByTestId('earned-amount')` |
| 실패 지점 | — | `await expect(earnedAmount).toBeVisible();` (5s 타임아웃 뒤 실패) |
| 실패 전 통과한 어설션 | — | `earned-panel` visible ✅ (line 168) — **패널은 떴고 "Points earned!" 헤딩·체크 원은 보임, 숫자 줄만 미노출** |
| 그때의 snapshot (추정) | `receipt.earned = 0`, `points_earned = 0 or null` (test DB `earn_rate = 0`) | 동일 (test DB 가 운영 DB 와 분리되어 있고 earn_rate 는 테스트 리셋 때마다 0) |
| fork_sha | 1b5fafb (M1-1127-F) | fdb9e7c (M3-1130-D-rehearsal) |
| rehearsal 입력 | `rehearsal` 미사용 — case1 은 rehearsal 범위 밖, 항상 돌음 | 1차 run 에서 `rehearsal=true` 누락은 **S01 등 리허설 스펙**에만 영향; case1 은 별도 잡(`e2e · case 1 (실서버)`) 이며 양쪽 run 에서 모두 실행됨. case1 결과엔 rehearsal 입력 영향 **없음**. |

### 그 순간 손님 화면이 보여준 것

- `earned-panel` 루트 View ✅ 렌더됨 (체크 원 ✓, "Points earned!" 36pt 헤딩, "Thank you for your loyalty!" 푸터)
- `earned-amount` <Text> ❌ 렌더 안 됨 (sp#506 의 `earnedValue = null` 분기로 JSX `{points_earned != null && ...}` 가 false)
- `new_balance` <Text> ❌ 렌더 안 됨 (동일 분기 — `balanceValue = null`)
- 즉 **패널은 떴는데 숫자 2줄만 없음**. "적립 자체가 0" 이어서 UI 가 숫자 줄을 의도적으로 숨긴 상태.

### fork_sha · rehearsal 입력 변수 배제

M3 가 적은 "rehearsal=true 누락" 은 리허설 전용 잡 (`e2e-rehearsal`) 에만 적용된다. case1 은 `e2e · case 1 (실서버)` 라는 별도 잡으로 매번 실행 (fork 워크플로 `cd-pos-e2e.yml` 의 `case1` 글롭). 두 run 로그에서 모두 `cd-pos-chromium › e2e/cd-pos/case1.spec.ts` 가 실행됐고 결과만 달라졌다 → **case1 의 변수는 storeport_sha 뿐**. 따라서 earned-amount 미노출의 유일한 변수는 **sp#506 머지**.

---

## 2. 로컬 재현 — 세 경로 × EarnedPanel 출력

storeport worktree `fix/M0-1130-F-cd-earned-regression` (9ad7ac17 체크아웃) 에서 코드 경로 정적 분석으로 확인 (dev 서버 기동·DB 접근 금지 준수).

| 경로 | 서버 `flow.points_earned` 세팅 지점 | 서버 `receipt.earned` 세팅 지점 | 운영 earn_rate > 0 일 때 earnedValue (sp#506 분기) | test DB earn_rate = 0 일 때 earnedValue |
|---|---|---|---|---|
| ① 번호 확정 → 결제 (pre-confirm, "Yes" 를 결제 전에 누름) | `lifecycle.ts:617-654` deriveCustomerFlow — snapshot_state=paid + state=confirmed + receipt.earned>0 일 때만 세팅. **결제 captured 시 earn-on-paid subscriber (`loyalty-earn-on-paid.ts`) 가 receipt.earned 를 먼저 채움 → 다음 polling cycle 에 flow.points_earned 도 세팅됨.** | subscriber `loyalty-earn-on-paid.ts:xx` 에서 earnForOrder 호출 → updateOrderSnapshots 로 receipt.earned 기입 (`m0-1130-a-loyalty-scenarios.unit.spec.ts` ① 케이스 cov) | > 0 → OR 분기 상위에서 `flowEarned` 반환 → 숫자 줄 표시 ✅ | 양쪽 0 → `earnedValue = null` → 숨김 (하지만 운영 아님) |
| ② 결제 → 번호 확정 (case1 의 경로 · post-confirm, 결제 뒤 "Yes" 를 누름) | 동일. orchestrator `customer-flow/orchestrator.ts` 의 confirm 분기가 paid 스냅샷에 대해 `linkCustomerToOrder` 직접 호출 → earn 돌음 → 다음 derive 때 receipt.earned>0 → flow.points_earned 세팅 (`m0-1130-a-loyalty-scenarios.unit.spec.ts` ② 케이스 cov). | 동일 (이 경로는 subscriber 대신 orchestrator 가 직접 earn). | > 0 → 숫자 줄 표시 ✅ | 양쪽 0 → 숨김 (= fork case1 실패 지점) |
| ③ Skip | state=`skipped` → cd-screen-selector 가 `skipped-panel` 선택 (earned 패널 자체가 안 뜸). receipt.earned 도 subscriber 가 earn 안 돌림 (`m0-1130-a-loyalty-scenarios.unit.spec.ts` ③ 케이스 cov — skipped 가드). | — | EarnedPanel 자체 비노출 ✅ (해당 사항 없음) | 동일 |

### 핵심 발견

- **②의 "금액 줄이 사라졌을 가능성" 검증**: 코드 분석 결과 운영 earn_rate > 0 일 때 ②에서 `receipt.earned` 와 `flow.points_earned` 는 **같은 양수 값**을 가진다 (deriveCustomerFlow 는 receipt.earned 를 그대로 복사). OR 분기 상위에서 flowEarned 가 > 0 이면 바로 flowEarned 가 반환됨. **양쪽이 분리되어 한쪽만 채워지는 상태는 운영에서 발생하지 않는다** — 양쪽 모두 같은 snapshot.receipt.earned 를 소스로 함.
- **잠깐의 과도 상태**: earn 처리 전 (snapshot_state=paid 가 됐지만 아직 subscriber 가 돌기 전 몇 초) 에는 receipt.earned=0, flow.points_earned=null 둘 다. 이때 sp#506 전에는 "+Rp 0" 가 깜빡였고, sp#506 후에는 숫자 줄이 비어 있다가 earn 완료되는 다음 polling 에 숫자가 채워진다. **이게 Kyu 11-30 00:16 실기에서 Order #244 "+Rp 0 · New balance Rp 0" 로 보인 뿌리 → sp#506 가 바로 그걸 수정**.

### storeport 내부 어설션 커버리지

- `apps/customer-display/e2e/cd-sync-flow.spec.ts:191-212` (test "earned panel — paid, confirmed") — mock `points_earned: "6325"` 로 운영-유사 earn_rate > 0 조건에서 `earned-amount` visible 어설션. **sp#506 이후에도 그대로 통과 예상** (양쪽 > 0 조건 만족). 이 테스트가 sp#506 머지 PR CI(필수 5) 에서 초록 유지된 것이 **운영 경로 비회귀의 간접 증거**. (PR#506 머지 조건: 필수 5 초록. ledger/night-changes-20261130-add.md 10번 확인.)

---

## 3. S01 `confirm-panel` 미노출 (한 문단)

같은 변경 탓 **아님**. sp#506 diff 는 `apps/customer-display/src/screens/PhoneFlowScreen.tsx` 의 **`case "earned":` 분기만** 수정 (화면 선택 로직 `cd-screen-selector.ts` 와 first-visit/confirm 분기 미변경 — 마지막 수정 sp#497). S01 실패는 M3-1130-G 가 새로 심은 `01-cash-basic.spec.ts` 의 **대기 로직 결함**: `cdPage.getByTestId("first-visit-panel").isVisible().catch(() => false)` 를 어떤 선행 `expect(...).toBeVisible()` 도 없이 **즉시** 호출한다. 화면이 아직 선택되지 않은 상태에서 isVisible 이 false 로 떨어지면 `continue-button` 클릭이 스킵되고, first-visit 가 계속 떠 있어 confirm-panel 은 영원히 안 뜬다. case1 은 line 129-132 에서 `anyVerify = locator('[data-testid="confirm-panel"], [data-testid="first-visit-panel"]').first(); await expect(anyVerify).toBeVisible({ timeout: 8000 })` 로 **먼저 패널이 뜨길 기다린 다음** isVisible 을 묻기 때문에 통과했다. **이는 스펙 결함 — M3 트랙 이 S01 테스트의 대기 로직을 case1 식으로 수정해야 한다** (자료: M3-1130-G-report.md §3 S01 분류 ② 로 이미 M3 가 인지. 이 리포트에서 다시 확인).

---

## 4. 판정 및 조치

- **회귀 아님 (X)** — sp#506 의 UI 변경은 원장 기대 동작과 일치 ("적립액이 정말 0 일 때만 숨김"). 큐 프롬프트의 바람직한 동작 서술 ("적립액이 있으면(두 출처 중 하나라도 > 0) 금액 줄을 그리고, 적립액이 정말 0 일 때만 '+Rp 0' 줄을 숨김") 은 **sp#506 코드가 이미 그대로 구현** 하고 있음.
- **운영 영향 경로**: **없음**. 세 경로 ①②③ 모두 earn_rate > 0 환경에서 정상 표시. Kyu 11-30 00:16 "+Rp 0" 재현만 수정.
- **조치**:
  - storeport 코드 변경 **없음**.
  - PR **없음**.
  - 실제 보존 요소(sp#506 서버 수정 `resolveCapturedState` · 통합 테스트 9건 · sp#508 이어쓰기 · sp#509 자동 Skip 삭제) — 전부 무영향.
  - **M3 트랙에 전달**: fork `e2e/cd-pos/case1.spec.ts:170` · `case1c-existing-customer.spec.ts:136` 의 `earned-amount` 가시성 어설션은 test DB `earn_rate = 0` 과 모순 → fork 트랙이 (a) `.toBeVisible()` 어설션 제거하고 `earnedPanel` 만 체크하거나 (b) test seed 에서 earn_rate > 0 세팅 후 earned > 0 어설션으로 조이는 두 길 중 하나 선택해야 함. **본 리포트 범위 밖** (fork 리포 수정 금지).
  - **M3 트랙에 전달 2**: S01 `01-cash-basic.spec.ts` 의 first-visit 대기 로직을 case1 식 `anyVerify` 패턴으로 수정해야 함. sp#506 와 **무관**.

---

## 5. 보존 요소 준수

- fork 리포 수정 없음 (`~/projects/agilo-medusa-pos-fork` 읽기만).
- storeport worktree `~/projects/storeport-wts/M0-1130-F` 사용 → 분석 완료 뒤 제거 (`git worktree remove` + 브랜치 삭제). Kyu 폴더 `~/projects/storeport` 는 **읽기만** (검증용 git show/log).
- `~/projects/agilo-fork-test` 미접근.
- migration 추가 없음 · 운영 환경 변수·DB 미접근 · 포인트 보정 없음.
- 러너 재시작 없음.
- 커밋·PR·push 없음.

---

## 6. 확인 항목

- fork run 46306126848 log: `earned-amount` locator "element(s) not found" — `gh run view 46306126848 --repo CuriocityDevAi/agilo-medusa-pos-fork --log-failed` 로 확인 (리포트 작성 시 09:xx 조회). 라인 170 (case1), 136 (case1c).
- fork run 46298514690 log: case1.spec.ts ✅ 12.7s — M2-1130-B-report.md:114 에서 확인.
- storeport `apps/customer-display/src/screens/PhoneFlowScreen.tsx:138-147` (9ad7ac17 상태) — OR 분기 코드 직접 확인.
- storeport `apps/commerce-core/src/modules/register_session/lifecycle.ts:617-654` (deriveCustomerFlow, v1.1 "earned > 0 일 때만 세팅") — 직접 확인.
- storeport `apps/commerce-core/src/subscribers/__tests__/m0-1130-a-loyalty-scenarios.unit.spec.ts` ①②③ cov — 직접 확인.
- fork `e2e/cd-pos/case1.spec.ts:166-168` 테스트 주석 "earn_rate 는 Admin 설정값 (test DB = 0 → earned=0 가 정상)" — 직접 확인.
- storeport `apps/customer-display/e2e/cd-sync-flow.spec.ts:191-212` "earned panel — paid, confirmed" with `points_earned: "6325"` — 운영-유사 조건 커버.

---

## 7. 60분 상한 준수

- 수신 → 코드 분석 → 로그 수거 → 판정 → 리포트 작성 = 단일 세션 내 완료. CI 대기 없음 (코드 변경·PR 없음).

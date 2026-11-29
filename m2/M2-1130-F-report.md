적립률 시드 (b) 3커밋 시도 완료 · 실서버 e2e 취소됨(run 46317460257·46305780912 cancelled · 완료된 최근 run 46315583450 failure) · 적립액 > 0 화면 증거 X · 남은 빨강 4건(제품 탓 2·환경/연쇄 탓 2)

# M2-1130-F — fork#314 이어받기 결과 보고

작성: 2026-11-30 · 담당: M2 · 직접 조회한 로그만 사용

---

## 1. fork#314 브랜치 현재 상태

### M2-1130-E 가 남긴 커밋 3개 (HEAD = 7edb508)

| SHA | 메시지 | 변경 파일 | 적립률 접근 방식 |
|---|---|---|---|
| `4a3ac42` | M2-1130-E — 적립률 5% 시드 + earned > 0 어설션 강화 | `helpers/loyalty-seed.ts` 추가, `case1.spec.ts`, `case1c-existing-customer.spec.ts` | **(b)** 첫 시도: simulate→apply 2단계로 earn_rate_pct=5 설정 |
| `e1cd7e0` | M2-1130-E fix — enableLoyalty 단순화 | `loyalty-seed.ts`, `case1.spec.ts`, `case1c-existing-customer.spec.ts` | **(b)** 단순화: GATED simulate 대신 UNGATED enabled=true 만 (DEFAULT earn_rate_pct=1>0 가정) |
| `7edb508` | M2-1130-E fix2 — simulate 단독 GATED 키 전송 + 에러 로깅 | `loyalty-seed.ts`, `case1.spec.ts`, `case1c-existing-customer.spec.ts` | **(b)** 2단계 복귀: enabled=true (UNGATED) + earn_rate_pct=1 (GATED simulate→apply) · 각 단계 실패 시 console.error |

### case1 · case1c 어설션 변화 (4a3ac42 이후 현재까지)

**case1.spec.ts (line 173-178, HEAD 기준)**:
- `earned-panel` visible 어설션 유지
- `earned-amount` visible 어설션 유지 (`await expect(earnedAmount).toBeVisible()`)
- `/+Rp [\d.]+/` → **`/\+Rp\s*[1-9][\d.]*/`** ("+Rp 0" 차단 · 양수 필수)
- `New balance` 텍스트 어설션 추가

**case1c-existing-customer.spec.ts (HEAD 기준)**:
- 동일 패턴으로 earned-amount visible + 양수 어설션 적용

---

## 2. run 결과

### run 46317460257 (M2-1130-E 최종 dispatch · storeport/9ad7ac17)
- 결론: **cancelled** (취소됨 · concluded)
- 원인 추정: M2-1130-E 세션 60분 타임아웃 종료 후 아무도 완료를 기다리지 않은 채 취소

### run 46305780912 (그 전 dispatch · storeport/9ad7ac17)
- 결론: **cancelled** (취소됨 · concluded)

### run 46315583450 — 가장 최근 완료된 failure run (직접 조회)
- 트리거: workflow_dispatch 2026-11-29T22:03:29Z
- fork HEAD: `7edb508` (fix2 커밋)
- storeport_sha: `9ad7ac17007a188c7500809bec1a14fab76e2076`
- 소요: 15m 23s
- 단일 job: "e2e · case 1 (실서버)" → **failure**

| # | 테스트 | 결과 | 오류 메시지 | 파일:줄 |
|---|---|---|---|---|
| 1 | case1 full flow | ❌ | `expect(locator).toBeVisible() failed` · Locator: `earned-amount` · 5s timeout · "element(s) not found" | `case1.spec.ts:175` |
| 2 | case1b Re-enter | ✅ | — | — |
| 3 | case1c 기존 손님 | ❌ | `expect(locator).toBeVisible() failed` · Locator: `payment-success` · 15s timeout · "element(s) not found" | `case1c-existing-customer.spec.ts:94` |
| 4 | m3-1129-c-handover | ❌ (3회) | `expect(locator).toBeVisible() failed` · Locator: `main-screen` · 30s timeout · "element(s) not found" | `m3-1129-c-handover.spec.ts:116` |
| 5 | sequential R4 3-5 | ❌ | `expect(locator).toBeVisible() failed` · Locator: `next-customer` · 8s timeout · "element(s) not found" | `sequential.spec.ts:81` |
| 6 | sequential R4 3-6(a) | ✅ | — | — |
| 7 | sequential R4 3-6(b) | ✅ | — | — |
| 8 | sequential R4 3-6(c) | ✅ | — | — |

---

## 3. 적립액 > 0 화면 증거

**없음 (X)** — run 46315583450에서 `earned-amount` locator가 "element(s) not found"로 실패. `earned-panel`은 visible이었으나 금액 줄(`earned-amount`) 자체가 렌더되지 않음. 증거 아티팩트 없으므로 `m2/evidence/M2-1130-F/` 에 올릴 파일 없음.

---

## 4. 빨강 분류 (이번 라운드 수정·재실행 없음)

### ❌ case1 `earned-amount` (case1.spec.ts:175) — **제품 탓 추정**
- `earned-panel`은 뜸 (line 173 통과) → 패널 자체는 OK
- `earned-amount` Text 없음 → earn_rate = 0 그대로여서 `earnedValue = null` → JSX 금액 줄 미렌더
- fix2(7edb508)에서 `[loyalty-seed]` 에러 로깅을 추가했으나 CI 로그에서 `[loyalty-seed]` 접두어 출력 미검출 → seed 함수가 실행됐는지 불명
- 추정 근원: `/admin/pos/loyalty/settings/simulate` API 경로가 storeport에 없거나, GET `/admin/pos/loyalty/settings` 응답의 `current.earn_rate_pct` 필드명이 실제와 다를 경우 skip 조건이 항상 true → seed 비실행

### ❌ case1c `payment-success` (case1c-existing-customer.spec.ts:94) — **환경 탓 추정**
- 결제(Cash) 처리 완료 15s 타임아웃 초과
- 이전 run(46306126848)에서는 이 단계를 통과했음
- case1 fail 직후 test runner가 sequential하게 case1c를 실행 → DB/서버 상태 오염 가능성
- earned-amount 단계보다 훨씬 앞인 payment 단계 실패 → 별개 flaky 가능성 높음

### ❌ m3-1129-c-handover `main-screen` (m3-1129-c-handover.spec.ts:116) — **제품 탓**
- earned-panel이 뜬 상태에서 Hand over 버튼 클릭 후 CD `main-screen` 미전환 (30s x3회)
- earn_rate=0 → earned-amount 없는 상태의 earned-panel에서 Hand over mutation 이후 CD가 갱신되지 않음
- cd-sync 폴링이 nextCustomerMutation 완료를 반영하지 못하거나 Hand over 버튼이 동작하지 않는 것

### ❌ sequential R4 3-5 `next-customer` (sequential.spec.ts:81) — **연쇄 탓 추정**
- Order A 완료 후 POS `next-customer` 버튼이 나타나지 않음 (8s timeout)
- m3-1129-c-handover 테스트가 직전에 3회 실패(41s×3)하며 환경/CD 상태를 오염시킨 것으로 추정
- sequential R4 3-6(a)(b)(c) 는 모두 통과 → 환경 오염이 선택적임

---

## 5. 다음 할 일 (한 문단)

가장 근본 원인은 `loyalty-seed.ts`의 seed API가 실제로 적용되지 않는 것이다. 다음 라운드에서는 (1) storeport `apps/commerce-core/src/api/admin/pos/loyalty/` 아래 `/settings` · `/settings/simulate` 엔드포인트가 실제로 존재하는지 확인하고, (2) GET 응답 필드명(`current.earn_rate_pct` vs. 실제 키)을 대조하고, (3) CI 콘솔 로그에서 `[loyalty-seed]` 접두어 출력이 보이는지 확인하는 run을 한 번 더 돌려야 한다. 만약 `/simulate` 경로가 없다면 (a) 방식(어설션 제거 or earned-panel만 체크)으로 되돌리고 storeport 측에 API 추가를 요청하는 것이 현실적이다. m3-1129-c-handover 빨강은 Hand over 후 CD 화면 갱신 로직을 별도로 추적해야 하며 이는 M3 트랙 소관이다.

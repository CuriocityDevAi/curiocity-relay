# M2-1129-A 중간 보고 (진행 중)

## 상태: 리허설 대기 중

PR: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/302

---

## 작업 경위

### 근본 원인 분석 (컨텍스트 연속)

이전 세션의 Playwright trace 분석에서 찾은 root cause:

- POS 가 payment-success 직후 새 active snapshot (`ordsnap_01M8GF6JNV0Q874MVGDYE8S7G3`, rank 2) 을 자동 생성함
- CD 가 `confirm` action 을 `snapshot_id` 없이 전송 → `pickBestSnapshot` 이 paid(rank 3) 대신 active(rank 2) 를 선택
- `confirm` 이 wrong snapshot 에 적용 → `invalid_transition` → `customer_flow.state=none` → CD keypad 로 떨어짐
- 이로 인해 `earned-panel` 이 뜨지 않고 테스트 실패

### 적용한 수정 (`case1c-existing-customer.spec.ts`)

```
commit 8b6082571013e68b0147d92e7519fae00d2adab9
fix(e2e-cd-pos): M2-1129-A — confirm race guard: snapshot_id 주입
```

- `cdPage.on("response")`: `submit_phone` 성공 응답에서 `snapshot.id` 캡처 (paidSnapshotId)
- `cdPage.route("**/customer-display/customer-flow")`: `confirm` action 에 `snapshot_id` 주입 → 올바른 paid snapshot 으로 라우팅

### 20b824c 에서 여전히 RED 여야 하는 이유

race guard 로 `confirm` 이 올바른 snapshot 에 도달 → `customer_flow_state = confirmed` → earned-panel 등장.
그러나 `postEarnedWait(25s)` 후: 20b824c 의 `isPostSettlementStale` 에 'confirmed' 가드 없음 → `stale=true` → main-screen 전환 → step 9 FAIL.

---

## 리허설 실행 현황

| 회차 | storeport SHA | run ID | 상태 | 기대 결과 |
|------|--------------|--------|------|-----------|
| 1 (main) | `2c6b08e5` | 46195717288 | in_progress | GREEN |
| 2 (버그) | `20b824c`  | 46195740485 | queued (concurrency) | RED |

Run 1: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/46195717288
Run 2: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/46195740485

---

## 이전 실패 CI 기록

- run 46195552511: PR push trigger → storeport_sha 미지정 → ci-mirror 없음 → "SHA 미지정 리허설은 ci-mirror 가 필요" 에러로 조기 실패 (27s)
- run 46118934747 (컨텍스트 이전): storeport_sha 지정 → race condition 미수정본 → earned-panel not found 실패

---

_최종 업데이트: 리허설 대기 중 · 완료 시 갱신 예정_

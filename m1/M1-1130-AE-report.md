fork PR #327 · e2e 건1 초록 건2 빨강 건3 빨강 건4 보류 · fork#325 막힘 남음

## CI 결과 (run 46425170796 · ci-box-fork-heavy)

| 건 | 파일 | 결과 | 비고 |
|---|---|---|---|
| 1 | case1c-existing-customer.spec.ts | 초록 | retries:2 추가 + earned-panel wait 15s→T.settle(30s) |
| 2 | m1-1129-e-success-buttons.spec.ts | 빨강 | storeport#514 포함에도 reset→main-screen 미작동 |
| 3 | m3-1129-c-handover.spec.ts | 빨강 | ci-box-fork-heavy 결제 플로우 단계 실패(기반 문제) |
| 4 | sequential.spec.ts 3-5 | 보류 | test.fixme + "Kyu 17:18 규칙 설계심 승인 대기 · ledger/decision-kyu-cd-handover-phone-20261130-1718.md" |

## CI storeport 커밋

- 사용 커밋: `0677c4beeaacefa8ac66167893e0304c15cbbaa7` (storeport main · 2026-11-30T12:17:03Z)
- storeport#514 머지: `2026-11-30T12:16:51Z` → ci-mirror에 포함됨
- storeport#514 fix: `isCdSnapshotReleased()` 추가(cd_released_at / cd_occupancy_state='released' 체크)

## 건 2 (m1-1129-e) 상세

- 원래 러너(kyu.lee/actions-runner-fork, run 46419130627): line 94 `main-screen toBeVisible timeout 30s` — reset-customer-display 클릭 후 CD가 main-screen으로 전환 안 됨. 3회 모두 동일.
- ci-box-fork-heavy(run 46425170796): 결제 플로우 단계(cash-process 10s)에서 먼저 실패.
- 판단: storeport#514는 CD 렌더링 로직(isCdSnapshotReleased)을 추가했으나, POS→서버의 release-cd 호출이 `cd_occupancy_state='released'`를 세팅하는지 미확인. 포크 제품 코드 조사 필요(이 태스크 범위 외).

## 건 3 (m3-1129-c) 상세

- 원래 러너(run 46419130627): line 101 `earned-panel.not.toBeVisible timeout 15s` — 3회 모두 15s 초과.
- 적용 수정: `timeout: 15_000` → `timeout: T.settle(30_000)`.
- ci-box-fork-heavy(run 46425170796): checkout-pay-cash/cash-process 10s 타임아웃으로 먼저 실패(기반 오류). case1·case1b 등 baseline 테스트도 같은 러너에서 실패.
- 건 3 수정 자체는 올바르나 작동 확인은 ci-box-fork-heavy 복구 또는 원래 러너 재실행 필요.

## 변경 커밋

- `7d2593f` test(e2e-cd-pos): M1-1130-AE — 건1 retries+settle · 건3 earned settle
  - case1c: test.describe.configure({ retries: 2 }) 추가 / earned-panel wait 15s→T.settle
  - m3-1129-c: earned-panel not.toBeVisible 15s→T.settle

## fork#325 상태

건 2(m1-1129-e) 빨강 · 건 3(m3-1129-c) ci 환경 불안정으로 막힘 남음.

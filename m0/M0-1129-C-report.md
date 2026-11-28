# M0-1129-C

PASS — PR #493 · A 완료 (race + 완료 화면 유지) · B 미착수

---

## PR

- https://github.com/CuriocityDevAi/storeport/pull/493
- 브랜치 `fix/M0-1129-C-snapshot-race` · base `main` · head `dffa4d5ccf84e8a3701bf5f9b7f08f712d0f358e`

## A · 결과

### main 빨강 (원래 lifecycle.ts)

- 통합 `cd-pos-sync-m0-1129-c-race.spec.ts` 2건 둘 다 FAIL (lifecycle.ts 를 `git stash` 로 되돌린 상태 · storeport worktree 로컬).
  - race 1: `expect(cd!.id).toBe(paid1.id)` → 실제 반환 = 새로 생성된 active 스냅샷(다른 id).
  - 완료 화면 1: Points earned 유지 실패 · active 가 CD 를 가져감.
- fork `test/M2-1128-F-existing-customer-green` × storeport main `2c6b08e5` · run [46197520146](https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/46197520146) → `case1c-existing-customer.spec.ts:134` earned-panel 15s timeout (M2-1129-B 리허설 그대로 RED).
- 유닛 `order-snapshot.unit.spec.ts` M0-1129-C 블록 6건 중 5건 RED on main (jest -t "M0-1129-C" 캡처 확인).

### 브랜치 초록

- 유닛 `order-snapshot.unit.spec.ts`: 59/59 (기존 53 + 신규 6). commerce-core 전체 유닛: **893/893 · 0 FAIL** (75 suites).
- 통합 `cd-pos-sync-m0-1129-c-race.spec.ts`: 2/2 GREEN (13.1s).
- 통합 cd-* 11건 전수 (cd-parallel-pay · cd-pos-screen-sync · cd-pos-sync-v3 · cd-pos-sync-v4 · v4-next-customer · v4-pos-chip-skipped · cd-done-new-balance · cd-phone-partial · cd-snapshot-skip · cd-pos-sync-m0-1129-c-race): 11/11 GREEN (no regression).
- precheck `pnpm run check:pr` PASS=5/FAIL=0.

### fork 리허설 (case1c GREEN 증명)

- Run URL: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/46202293441
- 결과: SUCCESS · 7 tests passed in 1.6m.
  - **case1c-existing-customer.spec.ts:49 "기존 번호 · OK → Confirm → Correct → earned-panel 유지 (paid_age>30s · Welcome 아님)" ✓ (32.5s)** — M2-1129-B 가 main 에서 RED 로 잡았던 바로 그 테스트.
  - case1 ✓ · case1b ✓ · sequential 3-5 ✓ · 3-6(a)(b)(c) 새로고침 ✓.

### 채택한 수정 방향 (3줄)

1. `lifecycle.ts:isPhoneEntryOpen` — `customer_flow_state ∈ {entering, first_visit, confirming}` 이면 `customer_phone` 세팅에도 phone_entry_open 유지 → paid rank 1 보존 (M2-1129-B §b 제안안 1 채택).
2. `lifecycle.ts:pickBestSnapshot` — paid + `customer_flow_state='confirmed'` 는 rank 1.5 (phone_entry_open 과 active 사이) → Kyu `decision-success-buttons-20261129` "POS reset 전까지 Points earned 유지" 반영.
3. 2분 ghost abandonment 가드도 phone 흐름 중이면 "활동 중" 으로 본다 (`inPhoneFlow` 재사용).

대체안·불채택 이유는 PR 본문 3종 (snapshot_id client 주입 / subscriber 억제 / rank-만 변경).

## B · QRIS 영수증 서버 데이터 Cash 패리티

**미착수** · 시간 상한 (55분) 내 A 리허설까지 완료하는 쪽 우선. subscriber `order-snapshot-paid.ts` + `tenders/route.ts` 차이 비교는 다음 티켓 범위.

## 보존 요소 (PR 본문 Kyu 확인 항목)

- Case 1 (결제 후 번호) · Case 2 (결제 전 번호) · 연속 손님 3-5 · 새로고침 3-6 · Re-enter(#480) · #492 동작 · 신규 손님 흐름 — Kyu 실기 승인 대기. 통합/리허설은 모두 GREEN.

## processes

`commerce-core.customer-display-snapshot`

## 상시 조항 준수

- 머지 금지 — 러너가 Kyu 승인 뒤 수행. (ⓒ)
- 55분 상한 내 · /loop · 예약 깨우기 호출 없음.

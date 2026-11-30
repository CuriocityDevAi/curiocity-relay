fork#323 승인 · 코드 지적 0건(직접 고친 0건) · 테스트 67/67 · 분당 요청 수 6 → 24

# R0-1130-L — fork#323 리뷰 결과

## 판정

**승인** (자기 PR 제한으로 GitHub COMMENT 제출)

---

## REQ 1 · 조건 판정 (diff 직독)

`lib/cd-polling-interval.ts` `computeSnapshotPollingInterval` 로직 분석:

| 항목 | 판정 |
|------|------|
| 1초 간격이 결제·완료 화면 + 활성 주문으로 한정되는가 | ✅ `snapshot_state==='active'` AND `phone_entry_state !== done/skipped` AND pos_screen ∈ {checkout_review, payment_cash, payment_qris, payment_card, payment_split_1, payment_split_2, paid} — 3조건 AND. idle/cart_building 는 10s 유지. |
| 화면 이탈·앱 백그라운드에서 멈추는가 | ✅ TanStack Query `refetchIntervalInBackground` 기본값 `false` — 백그라운드 진입 시 interval 중단. 컴포넌트 unmount 시에도 중단. 코드 변경 없이 기존 보장. |
| 앞 요청이 안 끝났을 때 겹쳐 쏘지 않는가 | ✅ TanStack Query `refetchInterval`은 이전 queryFn settled 후 다음 타이머 시작 — 겹침 없음. 기존 보장. |
| 기존 700ms(입력 중) 경로가 그대로인가 | ✅ 첫 분기: `waiting` · `typing` · `phone_entry_open` · `loyalty_entry` → 700ms 모두 보존. |

---

## REQ 2 · 테스트 직접 실행 로그

```
$ cd /private/tmp/fork-M1-1130-I
$ npm run test -- --reporter=verbose \
    __tests__/m1-1130-i-snapshot-polling-interval.test.ts \
    __tests__/m1-1129-m-phone-chip-mask.test.ts \
    __tests__/m1-1124-b-phone-status.test.ts \
    __tests__/m3-1126-k-customer-phone-v4.test.ts

 ✓ m1-1129-m-phone-chip-mask.test.ts       12 tests
 ✓ m1-1130-i-snapshot-polling-interval.test.ts  15 tests
 ✓ m1-1124-b-phone-status.test.ts          12 tests
 ✓ m3-1126-k-customer-phone-v4.test.ts     28 tests

 Test Files  4 passed (4)
      Tests  67 passed (67)
   Duration  163ms
```

칩 정본 3항목:
- 가운데 4자리 `*` → `m1-1129-m` 12/12 ✅
- 움직이는 점 (typing 분류) → `m1-1124-b` classifyPhoneStatus typing 경로 ✅
- 3초 멈추면 사라짐 (waiting 분류) → `m1-1124-b` classifyPhoneStatus waiting 경로 ✅

---

## REQ 3 · 분당 요청 수 검산

```
결제 활성 20초/분 가정:
  수정 전: 60s / 10s = 6 req/min
  수정 후: (20s / 1s) + (40s / 10s) = 20 + 4 = 24 req/min  ✅  PR 주장 일치

idle 전용(결제 0초):
  수정 전·후: 60s / 10s = 6 req/min  ✅  PR 주장 "변화 없음" 일치
```

---

## REQ 4 · 직접 수정

코드 지적 0건, 직접 수정 0건. 명명·주석·정리 코드 모두 기존 패턴에 맞음.

---

## gh pr checks (리뷰 시점 1회)

| job | 결과 | 시간 |
|-----|------|------|
| assertions | pass | 1m 26s |
| flow-tests | pass | 42s |
| lint | pass | 59s |
| playwright | pass | 7m 8s |
| route | pass | 16s |
| route | pass | 29s |
| unit-tests | pass | 40s |
| heavy-cloud | skipping | — |

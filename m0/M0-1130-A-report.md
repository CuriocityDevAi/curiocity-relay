PR #506 · +Rp 0 뿌리 = `apps/commerce-core/src/subscribers/loyalty-earn-on-paid.ts §40` (retrieveOrder 가 raw column 만 돌려줘 computed `payment_status` 가 undefined → 조기 return → earn 미호출) · 수정 전 빨강 재현 O (unit test 로그 아래 첨부) · #244 실제 적립 O/X = 미검증 (운영 DB 접근 없음 — 리포트 §#244 실제 적립 참조 · Kyu 보정 결정 대기)

링크: https://github.com/CuriocityDevAi/storeport/pull/506
브랜치: feat/M0-1130-A-cd-earn-preconfirm · HEAD = c8031f5

---

## #244 vs #246 비교표 (코드 경로 추론 · 운영 DB 미조회)

| 축 | #244 (🔴 +Rp 0) | #246/#247 (정상 +Rp 180) |
|---|---|---|
| Kyu 실기 순서 | 번호 입력 → OK → **Yes(확정)** → QR 승인 | 번호 입력 → OK → (Yes 안 누름) → QR 승인 → Yes |
| 확정 시점 | 결제 **전** | 결제 **뒤** |
| 확정 직후 snapshot.customer_flow_state | `confirmed` | `confirming` (Yes 전) |
| 결제 직전 snapshot.snapshot_state | `active` | `active` |
| 확정 호출 경로 (orchestrator.ts §256-304) | **else-if 분기** (snapshot_state !== "paid") → linkCustomerToOrder(isCompleted=false) → earn 건너뜀, customer_id 만 세팅 | 해당 없음 (아직 확정 안 함) |
| payment.captured 시 적립 경로 | `loyalty-earn-on-paid` subscriber **단독** | subscriber 는 customer_flow_state='confirming' 때문에 earn 안 돌림 · 나중에 Yes 누를 때 orchestrator confirm 분기가 paid 스냅샷에 대해 linkCustomerToOrder(isCompleted=true) 직접 호출 → earn |
| subscriber 가 earn 호출? | **NO** (retrieveOrder.payment_status=undefined → 조기 return) | 상관 없음 (orchestrator 가 뒤에서 earn) |
| 결과 snapshot.receipt.earned | 0 (markSnapshotPaid 가 세팅한 그대로 · #499 보존 로직도 보존할 값이 없음) | 180 (confirm 뒤 linkCustomerToOrder 가 갱신) |
| CD 화면 표시 | "+Rp 0 · New balance Rp 0" | "+Rp 180 · New balance 11.160" |

**운영 DB 미조회 이유**: 러너 환경에 Railway / prod DB 접근 토큰 없음. 코드 경로 추론 + 재현 unit test 로 뿌리 확정. "#244 실제 적립 O/X" = 운영에서 `earnForOrder` 가 아예 호출되지 않았다고 판단되므로 포인트 원장 입금도 없었을 것으로 추정. 수정 후 운영 적용 시 Kyu 가 #244 를 다시 열어 (POS → Ask again 또는 서버 직접 호출) 재적립 가능할 것으로 보임 — 보정 결정은 Kyu 몫.

---

## REQ 별 체크표

| REQ | 내용 | 상태 | 비고 |
|---|---|---|---|
| 1 | 뿌리 재진단 · #244 vs #246 비교 · #499 가정이 왜 부족했는지 | **완료** | 위 표 + 아래 뿌리 섹션. #499 는 "markSnapshotPaid 가 earn 결과를 0 으로 덮어쓴다" 를 뿌리로 봤지만, 선-확정에서는 애초에 earn 이 안 돌아서 보존할 값이 없는 2차 분기를 놓침. |
| 2 | 수정 + 통합/단위 테스트 (①②③) · 수정 전 빨강 로그 | **완료** | 2 spec · 8 test · 아래 §RED 로그. 유닛 레벨이지만 subscriber 핵심 분기 정확 재현. Postgres 전체 e2e 는 CI 측 heavy-mac-cd 가 돌림. |
| 3 | B1 QRIS 선택 Enter phone 비활성 | **미수정 · 진단만** | `apps/customer-display/src/lib/cd-screen-selector.ts §107-117` — `tender?.method === 'qris'` 체크가 이미 들어있음. Kyu 실기 때 `pos_screen` 이 `payment_qris` 가 아니라 `payment_cash` 로 잡혀 `method='cash'` 가 돌아가 order-list 분기로 떨어진 것으로 추정 (M1-1129-B 명세 "method='qris' 만 본다" 와 POS 실제 pos_screen emit 간 불일치). 재현에는 POS 측 pos_screen emit 로그가 필요 — 이번 PR 범위 밖. 별도 M1 티켓 권장. |
| 4 | B5 CD 가 POS 보다 결제 완료 먼저 표시 | **진단 · M1 권장** | CD = `apps/customer-display/src/mocks/snapshot-source.ts §53` 1000ms 폴링 → `/customer-display/snapshots/active` 로 `snapshot_state='paid'` 를 거의 즉시 받음. POS = fork 리포 소관 (agilo-medusa-pos-fork) — QRIS 승인은 webhook 로 Server 에 도달하지만 POS 는 QRIS pending 엔드포인트 폴링 간격에 의존. 서버는 두 경로에 동일 시각에 paid 를 노출 — 손님 화면이 "먼저" 가 아니라 POS 가 "느린" 것. **고치지 말 것 → M1 fork 측 폴링 빈도·웹훅 fan-out 조정**. |
| 5 | 결제 전 Phone entry skipped 자동 타이머 위치 | **완료** | `apps/customer-display/src/components/cd-sync/KeypadPanel.tsx §22` → `SKIP_TIMEOUT_MS = 20_000` (20초). §94-96 에서 `setTimeout(onSkip, SKIP_TIMEOUT_MS)`. 결제 전 단계의 자동 스킵은 **클라(CD) 측 20s 비활성 타이머**가 유일한 트리거 (서버에는 결제 전 자동 스킵 없음 · lifecycle.ts §96-99 M0-1129-F addendum 규칙 12 로 서버 자동 2분 abandon 삭제됨). 이번 라운드 건드리지 않음 (Kyu 답 대기). |

---

## 뿌리 재진단 (#499 가 놓친 분기)

#499 요약: "markSnapshotPaid 가 `receipt: { earned: 0 }` 을 보내 earn 결과를 덮어쓴다" → 수정은 `markSnapshotPaid` 쪽에서 `incomingEarned=0 && existingEarned>0` 이면 기존을 보존 (`service.ts §779-804`).

실제 발생 분기 (선-확정 #244):

1. 손님이 결제 전 번호 입력 → OK → **Yes(confirm)** 를 누름.
2. `orchestrator.ts §256-304` "confirm" 액션: `snapshot.snapshot_state === 'paid'` 가 아직 FALSE 이므로 **else-if 분기** (§286-303) 로 떨어짐. `linkCustomerToOrder({isCompleted=false})` 호출 — `upsertCustomerAndAccount` + `order.customer_id` 세팅까지만, **earn 과 snapshot.receipt 갱신은 건너뜀** (`link-customer-order.ts §513` isCompleted 가드).
3. QR 승인 → `payment.captured` 이벤트.
4. 두 subscriber 동시 발화:
   - `order-snapshot-paid.ts`: `receipt: {earned:0, new_balance:0, ...}` 로 `markSnapshotPaid` 호출. 기존 receipt 는 비어 있어서 #499 보존 로직도 보존할 값이 없음 → earned=0 기록.
   - `loyalty-earn-on-paid.ts §40`: `orderModule.retrieveOrder(orderId)` — raw column 만 돌려줘 computed `payment_status`=undefined. `status !== 'captured' && status !== 'paid'` 조기 return → **earnForOrder 미호출**.
5. 결과: 포인트 원장 입금 없음, snapshot.receipt.earned=0 그대로 → CD "+Rp 0 · New balance Rp 0".

**왜 #499 의 가정이 부족했는가** (한 문단):
> #499 는 "두 subscriber 가 같은 snapshot.receipt 를 두고 경합" 만 뿌리로 보고 markSnapshotPaid 의 머지 로직을 보강했지만, 그 전제는 "earn 쪽 subscriber 가 어떤 식으로든 받은 값을 쓴다" 였다. 실제로는 Medusa v2 raw retrieveOrder 가 computed 필드를 공란으로 돌려주는 특성(이미 `lib/loyalty/earn.ts §71` M0-1116-A 가 `item_subtotal`/`subtotal` 에 대해 동일 함정을 기록) 때문에 earn subscriber 자체가 조기 return 돼 아예 쓸 값이 없는 경로가 존재했다. 선-확정 경로는 orchestrator confirm 분기가 isCompleted=false 로 earn 을 건너뛰기 때문에 subscriber 하나뿐이고, 여기가 비면 영원히 적립 없음. 후-확정(#246)은 orchestrator 가 confirm 시점에 earn 을 직접 호출해 subscriber 공란을 자연 커버해왔기 때문에 재현되지 않았고 — 그래서 #499 테스트가 선-확정 unit 1 건을 포함했음에도 subscriber 가 돌지 않는 실제 운영 분기와 다른 setup 으로 작성돼 그린을 유지했다.

---

## 수정 전 RED 로그 (unit test 재현)

```
$ cd apps/commerce-core && npx jest src/subscribers/__tests__/m0-1130-a-loyalty-earn-preconfirm.unit.spec.ts
FAIL src/subscribers/__tests__/m0-1130-a-loyalty-earn-preconfirm.unit.spec.ts
  loyalty-earn-on-paid · M0-1130-A · 선-확정 QRIS 재현
    ✕ retrieveOrder 가 payment_status=undefined · 선-확정 snapshot · query.graph 폴백 → earn 호출 (2 ms)
    ✓ query.graph 가 captured_at 없이 비면 earn 호출하지 않음 (안전 폴백) (1 ms)
    ✓ retrieveOrder 가 payment_status='captured' 이면 기존 경로 그대로 earn 호출 (회귀 가드)
    ✓ customer_flow_state='confirming' (선-확정 아님) → earn 호출 금지 (기존 가드) (1 ms)

  ● 선-확정 QRIS 재현 › retrieveOrder 가 payment_status=undefined · 선-확정 snapshot · query.graph 폴백 → earn 호출

    expect(jest.fn()).toHaveBeenCalledTimes(expected)

    Expected number of calls: 1
    Received number of calls: 0

    > 134 |     expect(earnForOrderMock).toHaveBeenCalledTimes(1);

Tests:       1 failed, 3 passed, 4 total
```

수정 후 전체 그린:
```
PASS src/subscribers/__tests__/m0-1130-a-loyalty-earn-preconfirm.unit.spec.ts
PASS src/subscribers/__tests__/m0-1130-a-loyalty-scenarios.unit.spec.ts
Tests: 8 passed, 8 total
```

commerce-core subscribers + register_session + lib/loyalty 유닛 전체: **204 pass / 16 suites** · `apps/customer-display` vitest pass · 두 app typecheck pass.

---

## gh pr checks 506 (push 직후 스냅샷)

| 잡 | 상태 |
|---|---|
| route | pending |
| markers-and-forbidden | pending |
| changes-filter | pending |
| check | pending |
| fork e2e-cd-pos 트리거 | pending |
| heavy-mac-pos | (아직 라우팅 전) |
| heavy-mac-cd | (아직 라우팅 전) |

리포트 발행 시점에는 전체 러닝 중. 새 `main-ci-green` ruleset 필수 검사 5건이 모두 돌아야 머지 가능 — 결과는 PR 페이지 (https://github.com/CuriocityDevAi/storeport/pull/506) 에서 확인.

---

## 변경 파일 (code · 4개)

```
 apps/commerce-core/src/subscribers/loyalty-earn-on-paid.ts                    | +109 -3
 apps/commerce-core/src/subscribers/__tests__/m0-1130-a-loyalty-earn-preconfirm.unit.spec.ts | +208 (new)
 apps/commerce-core/src/subscribers/__tests__/m0-1130-a-loyalty-scenarios.unit.spec.ts       | +189 (new)
 apps/customer-display/src/screens/PhoneFlowScreen.tsx                        | +19 -8
```

운영 DB 변경 · 환경 변수 변경 · fork 리포 수정 **없음**.

storeport#503 (payment_locked PR) 과 파일 겹침 **없음** — rebase 불필요.

---

## 운영 적용 뒤 Kyu 확인 체크

- [ ] #244 재현 경로(확정 → QR 승인) 실기 — "+Rp N · New balance" 표시 정상.
- [ ] #246/#247 재현 경로(QR 승인 → 확정) 회귀 가드 — 실기 정상.
- [ ] 캐셔 R3 POST /admin/pos/orders/:id/customer 경로(cash tender) 회귀 — 적립 멱등.
- [ ] 1050×1370 좁은 창 + 1366×1024 + 1024×768 에서 EarnedPanel/+Rp 표시 확인.

## 남은 Kyu 답 대기 (이 PR 범위 밖)
- B1: QRIS 선택 Enter phone 비활성 — POS pos_screen emit 실기 로그 확보 후 별도 PR.
- B4/REQ5: 결제 전 20s 자동 Skip (KeypadPanel.tsx §22) 유지/제거 — Kyu 답 대기.
- B5: CD 가 POS 보다 결제 완료 먼저 표시 — fork 소관 (M1).
- B6: 손님 화면 "Order #1" vs POS "Order #247" — 어느 쪽으로 통일할지 Kyu 답 대기.

## 운영 포인트 보정 안내 (Kyu 결정)
#244 는 store_credit 원장에 입금 흔적이 없을 가능성 큼. 이번 PR 머지·배포 뒤 Kyu 가 POS 에서 Ask again → 번호 재확정을 하면 orchestrator confirm 분기 (snapshot_state='paid' 경로) 가 `linkCustomerToOrder(isCompleted=true)` 로 소급 적립 가능. 소급 원치 않으면 그대로 두면 됨 — 서버·테스트는 변경 없음. 보정이 필요하면 Kyu 확인 뒤 별도 수동 처리.

---

## 상시 조항 ⓒ · 기술 선택지 · 채택 · 이유

선택지 A: `retrieveOrder` 호출에 relations 추가. 선택지 B: `query.graph` 2차 폴백 레이어. 선택지 C: subscriber 가 payment.captured 이벤트만 신뢰하고 status 체크 제거.

채택 = **B**. (A) 는 Medusa v2 에서 aggregated 필드가 relations 로 항상 채워진다는 문서상 보장이 없음. (C) 는 다른 서버 (예: 테스트 seed · webhook replay) 가 payment.captured 를 비정상 상태에서 던지면 오-적립 위험. (B) 는 phone-entry/route.ts M0-1129-B 가 이미 쓰는 동일 패턴 · 운영에서 입증 · 환불/void 가드 재사용 가능.

---
EOF끝.

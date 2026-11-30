relay#95 충돌 해소 예 · 계약 보강 3/3 · tasks 만 보고 풀어 초록 확인 3/3 · 증상 정정 3건

## 기술 선택지 · 채택 · 이유

| 항목 | 선택지 | 채택 | 이유 |
|---|---|---|---|
| rebase 충돌 해소 | main G-F 항목만 유지 vs G-S 항목만 유지 vs 병합 | G-F(main) + G-S(브랜치) 모두 보존 | 태스크 명세 "main POS 항목 그대로 두고 G-S1~3 추가" |
| pgConnection 키 | `"pgConnection"` 단독 | `"__pg_connection__"` → `"pgConnection"` 폴백 | G-S3 Cash 경로가 `"pgConnection"` 단독으로는 null 반환 — 기존 `earn.ts`·`recover.ts` 패턴 채택 |
| 계약 절 형식 | 자유 텍스트 | G-F001~003 형식 답습 (모듈경로·export·시그니처·서버필드) | 실험 채점 허브가 동일 형식을 기대 |

---

## REQ 1 — relay#95 rebase + manifest.json 충돌 해소

```
git rebase origin/main  →  CONFLICT ledger/method/golden/manifest.json
해소: G-F001-003 (contract_verified:true) + G-S1-3 병합
git rebase --continue  →  Successfully rebased
git push --force-with-lease origin M1-1130-J  →  forced update f5a4f5139
```

## REQ 2 — G-S 계약 보강 (3/3)

### G-S1 (derivePaymentLocked)

추가한 계약 항목:
- 모듈 경로: `src/modules/register_session/lifecycle`
- export: `derivePaymentLocked`, `findCdOccupant`, `type LifecycleCandidate`
- 시그니처: `derivePaymentLocked(occupant: {...}|null, snapshotOrderId: string|null): boolean`
- 판정 규칙: null→false, state!=="in_progress"→false, in_progress→true
- 서버 필드: `/admin/pos/registers/:id/snapshot` 응답 `payment_locked: boolean`

증상 정정: "가게에서 손님이 적립까지…" → "POS 화면에서 결제(Payment) 버튼이 계속 비활성 상태다. 앞 손님이 번호 입력과 적립까지 완료해 CD 점유가 'finished' 상태가 됐는데도 버튼이 풀리지 않는다."
범위 밖 추가: `cd-occupancy-server.spec.ts` 추가 — 채점 대상 아님

### G-S2 (loyalty-earn-on-paid)

추가한 계약 항목:
- 수정 파일: `src/subscribers/loyalty-earn-on-paid.ts` (default export)
- 의존: `src/lib/loyalty/earn` → `earnForOrder`, `src/lib/loyalty/resolve-order-id` → `resolveOrderIdFromPaymentId`
- 채점 조건: `payment.captured` + `customer_flow_state:"confirmed"` → `earnForOrder` 1회 호출
- 서버 필드: snapshot `receipt.earned`, `receipt.new_balance`

증상 정정: "번호를 먼저 넣고 OK 눌렀는데…" → "손님 번호를 먼저 입력(QRIS 선-확정)하고 결제한 뒤 POS 영수증 화면에서 'Points earned +Rp 0 · New balance Rp 0'으로 표시된다."
범위 밖 추가: `apps/customer-display/src/screens/PhoneFlowScreen.tsx` 변경 — 채점 대상 아님

### G-S3 (pos_order_num tenders fallback)

추가한 계약 항목:
- 수정 파일: `src/api/admin/pos/orders/[id]/tenders/route.ts`
- 채점 조건: checkout-snapshot 없이 tenders → `pos_order_num` 1~99 발급; checkout→tenders: 불변
- 서버 필드: `order_snapshots.pos_order_num: number` (1~99)
- pgConnection 해석: `container.resolve("__pg_connection__")` 먼저, 실패 시 `"pgConnection"`

증상 정정: "그냥 계산대에서 카드 갖다 댔는데…" → "계산대에서 직접 결제(checkout 화면 없이 POS tenders 직행)했을 때 인쇄된 영수증에 'Queue #N' 번호 줄이 없다."

---

## REQ 3 — tasks만 보고 풀어 초록 확인 (3/3)

### G-S1 — unit test

워크트리: `~/curiocity-live/G-S1-1130N` (commit e749aac8)
수정: `lifecycle.ts`에 `derivePaymentLocked` 추가 + `snapshot/route.ts`에서 사용

```
Tests: 15 passed, 15 total  Time: 0.306s
✓ occupant 없음 → payment_locked = false (기본)
✓ occupant = in_progress + 신 카트 주문번호 다름 → payment_locked = true
✓ occupant = in_progress + 신 카트 없음 → payment_locked = true
✓ [핵심 flip] occupant = finished + 신 카트 다름 → payment_locked = false
✓ occupant = finished + 신 카트 없음 → payment_locked = false
✓ occupant = in_progress + 같은 order → payment_locked = false
Test Suites: 1 passed, 1 total  Tests: 15 passed, 15 total
```

### G-S2 — unit test

워크트리: `~/curiocity-live/G-S2-1130N` (commit c0cbbd33)
수정: `loyalty-earn-on-paid.ts`에 `resolveCapturedState` 함수 추가 (query.graph 폴백)

```
PASS src/subscribers/__tests__/m0-1130-a-loyalty-earn-preconfirm.unit.spec.ts
PASS src/subscribers/__tests__/m0-1130-a-loyalty-scenarios.unit.spec.ts
Test Suites: 2 passed, 2 total  Tests: 8 passed, 8 total  Time: 2.063s
```

### G-S3 — integration test

워크트리: `~/curiocity-live/G-S3-1130N` (commit 9ad7ac17)
수정: `tenders/route.ts` QRIS·cash/card upsert에 `stock_location_id` + `pgConnection` 추가

초기 실패 (1차 시도): `"pgConnection"` 단독 → Cash 경로 null
수정 후 성공 (2차 시도): `"__pg_connection__"` 먼저 시도로 변경

```
PASS integration-tests/pos/m0-1130-h-pos-order-num-tenders-fallback.spec.ts (23.073s)
✓ ① Cash · checkout-snapshot 생략 → tenders 예비 경로가 pos_order_num 숫자로 발급 (4592ms)
✓ ② QRIS · checkout-snapshot 생략 → tenders QRIS 예비 경로가 pos_order_num 숫자로 발급 (4409ms)
✓ ③ checkout-snapshot → tenders 정상 경로의 #N 은 tenders 이후에도 불변 (831ms)
Test Suites: 1 passed, 1 total  Tests: 3 passed, 3 total  Time: 23.162s
pos-integration 결과: 통과 1 / 1
```

---

## REQ 4 — manifest.json contract_verified

G-S1·G-S2·G-S3 모두 `contract_verified: true` 설정 완료

## 최종 커밋

```
f5a4f5139 docs(golden): M1-1130-N — G-S1~3 인터페이스 계약 보강 · contract_verified
15066d32c feat(golden): M1-1130-J — storeport 기준 과제 3건 제작 (rebase 후)
```

PR #95 에 force push 완료. 머지 없음.

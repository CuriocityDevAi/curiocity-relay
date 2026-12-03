PR #537 · 재현 빨강→초록 ✓ · 출처 register_session.snapshot.pos_order_num 1순위 · order.metadata 2순위 · QRIS webhook 은 metadata 1순위 + register_session fallback · QRIS/환불 유지 ✓ · 로컬 빌드 ✓

# M0-1203-W · 결제 시 영수증 Queue #N 누락 race 해소

- PR: https://github.com/CuriocityDevAi/storeport/pull/537
- Branch: `fix/tender-pos-order-num-race`
- Worktree: `~/projects/storeport-wts/M0-1203-W`
- Base: `origin/main` @ `37608636` (#536)

## 뿌리 재확인

`ledger/diag-m0-1203-v.md` 결론:

- `tenders/route.ts:1564` 가 `order.metadata.pos_order_num` 를 읽는데 그 시점엔 null.
- register_session snapshot 에는 `pos_order_num=1` 존재 (M0-1130-H short-number 할당 확인).
- POS 가 M1-1124-B 에서 PATCH `/admin/pos/customer-display/snapshots/:id { pos_order_num }` 로 심지만 비동기이므로 cash tender 가 먼저 돌면 null 로 발행되고 **영수증에 영원히 Queue #N 없음**.

## 수정 요지

1. **tenders/route.ts (cash/card)** — `upsertSnapshotForRegister()` 반환값에서 `pos_order_num` 을 꺼내 `posOrderNumFromSnapshot` 보관. (query.graph 로) fresh `order.metadata` 가 null 일 때만 selfmirror (POS 가 이미 심은 값은 보존).
2. **tenders/route.ts (QRIS short-circuit)** — 같은 로직으로 `order.metadata.pos_order_num` 선기록. webhook 이 이 값을 바로 읽음.
3. **tenders/route.ts `buildPosReceiptSnapshot` 호출** — `posOrderNumFromSnapshot ?? (order.metadata as any)?.pos_order_num ?? null` (snapshot 1순위).
4. **xendit/route.ts webhook** — `md.pos_order_num` 이 null 이면 register_session snapshot 을 `order_id` 로 lookup 해 폴백 (legacy 주문 호환). 1순위는 여전히 metadata (tenders 경로 선기록).
5. **환불/반품/void** 는 이미 `order.metadata.pos_order_num` 읽음 — mirror 로 자동 호환, 수정 불필요.

## 실행 로그

### 테스트 (빨강 → 초록)

새 통합 테스트 `apps/commerce-core/integration-tests/pos/m0-1203-w-tender-pos-order-num-race.spec.ts` (2건):
- ① Cash · 신규 세션 · checkout-snapshot 생략 → receipt.snapshot.pos_order_num 숫자
- ② tender 후 order.metadata.pos_order_num 가 register_session 값과 일치

빨강 확인 (git stash → 테스트 실행):
```
Expected: 1   Received: null             (① receipt.snapshot.pos_order_num)
Expected: 1   Received: undefined        (② order.metadata.pos_order_num)
Test Suites: 1 failed, 1 total · Tests: 2 failed, 2 total (28.192s)
```

초록 확인 (stash pop → 재실행):
```
PASS integration-tests/pos/m0-1203-w-tender-pos-order-num-race.spec.ts (55.187s)
  ✓ ① Cash · 신규 세션 · checkout-snapshot 생략 → 영수증 pos_order_num 숫자 (5510 ms)
  ✓ ② Cash tender 후 order.metadata.pos_order_num 가 선기록 되어 있어야 한다 (15283 ms)
Test Suites: 1 passed, 1 total · Tests: 2 passed, 2 total
```

관련 기존 통합 테스트 회귀 확인:
```
PASS integration-tests/pos/m0-1130-h-pos-order-num-tenders-fallback.spec.ts (32.784s) · 3/3
PASS integration-tests/pos/qris-receipt-parity.spec.ts (34.77s) · 2/2
```

### Commerce-core 전체 빌드

```
> commerce-core@0.0.1 build
> medusa build
info:    Compiling backend source...
info:    Backend build completed successfully (12.33s)
info:    Frontend build completed successfully (43.38s)
```

### Typecheck

`pnpm --filter commerce-core typecheck` 성공 (tsc --noEmit, 에러 0).

## 설계심 iPad 실기

이 PR 은 서버 로직 fix (output = receipt row DB 필드). UI 실기는 상위 세션 (Kyu) 소관으로 유보. 미검증 항목:
- 설계심 8095 포트에서 재조립 후 실제 손님 화면에 "Queue #1" 노출.
- 영업 iPad (prod) 에서의 실측.

로컬 확인된 영역: **tender 응답 + DB** = snapshot.pos_order_num 숫자 (통합 테스트 커버).

## 권장안 (선택지)

- A) 이 PR 머지 → Kyu 설계심/iPad 재실기로 Queue #N 노출 확인.
- B) 머지 전 상위 세션이 설계심 실기로 선검증 후 머지.

Kyu 기준 "결제 순간에 확실히 있는 출처" (= register_session snapshot) 가 1순위이므로 A) 권장.

## 커밋

- `c93f5d3` fix(pos-tenders): M0-1203-W — 결제 시 영수증 Queue #N 누락 race 해소

## 파일 변경

- `apps/commerce-core/src/api/admin/pos/orders/[id]/tenders/route.ts` (+75 -3)
- `apps/commerce-core/src/api/hooks/payment/xendit/route.ts` (+22 -1)
- `apps/commerce-core/integration-tests/pos/m0-1203-w-tender-pos-order-num-race.spec.ts` (신규 +162)

processes: [commerce-core.pos-tenders-fulfill, commerce-core.payment-providers]

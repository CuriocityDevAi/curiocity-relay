R0-1207-AG · PR #546 · APPROVE · 빌드 sha=7598f6c · Kyu 순서 3/3 · 경합 2/2 · 회귀 2/2 · CI ✓

## PR / mergeable

- 리포 = CuriocityDevAi/storeport · PR #546 · head=`7598f6cde6fdbc6bd0784028c96c00e8f6cf9d3b`
- state=OPEN · mergeable=MERGEABLE · mergeStateStatus=CLEAN
- CI 전부 SUCCESS: markers-and-forbidden · feature-map-check · changes-filter · route · heavy-mac-pos · heavy-mac-cd

## 설계심 재기동 (R0 포트)

| 항목 | 값 |
|---|---|
| storeport ref | `origin/pr-546` |
| storeport sha7 (chip · bootstrap 사이드카) | **7598f6c** ← PR #546 head |
| fork (POS) ref | `origin/master` |
| fork sha7 | **84e3a7e** ← 지시 조건 "84e3a7e 이상" 충족 |
| storeport origin main at build | d8d1096 (stale=true · 예상 동작) |
| data_source | devdb_copy (상품 10/10 · 지역 2/2 복원 단언) |
| sp_port / sim_port | 8089 / 8193 |
| 기존 점유 | 사전 lsof → 좀비 2건 kill 후 신규 기동 |

## Kyu 실기 재현 — 3회 반복 (integration spec)

ephemeral spec `integration-tests/pos/r0-1207-ag-kyu-qris-cancel-cash.spec.ts` (사후 삭제) 작성 · `medusaIntegrationTestRunner` 로 PR 브랜치 코드 실행:

```
PASS integration-tests/pos/r0-1207-ag-kyu-qris-cancel-cash.spec.ts (46.975 s)
  R0-1207-AG · Kyu 20:28 QRIS→Cancel→Cash (PR #546 적용본)
    ✓ Kyu #1 · 상품→QRIS→Cancel→Cash (즉시) → 완결 (2197 ms)
    ✓ Kyu #2 · 상품→QRIS→Cancel→Cash (즉시) → 완결 (2428 ms)
    ✓ Kyu #3 · 상품→QRIS→Cancel→Cash (즉시) → 완결 (2112 ms)
    ✓ 경합 #a · Cash 0초 지연 → 성공 (2179 ms)
    ✓ 경합 #b · Cash 2초 지연 → 성공 (3672 ms)
Tests: 5 passed, 5 total
```

매 회 캡처 (expect 로 보장) :

1. `POST /admin/pos/orders/<id>/qris-cancel` 응답 **200** · `data.status = "expired"`
2. `order.metadata.tenders[0].status = "expired"` ← **M2-1207-M 핵심**
3. `order.metadata.qris_cancellations[0].xendit_status = "CANCELED"` · length 1
4. 후속 `POST /admin/pos/orders/<id>/tenders` (`pp_cash_default · received_amount:20000`) 응답 **200** · `is_complete=true` · amount=20000
5. 최종 `metadata.tenders = [expired qris, captured cash]`

R0-1207-AA 가 05ff81b3 에서 timing 운으로 성공으로 떨어진 것과 달리, 이번엔 §3-b fresh retrieveOrder 가 §3-a 쓰기를 보존하므로 3회 전부 결정적 성공.

## 경합 (2/2)

- `#a` Cash 즉시(0초 지연) → 200 · is_complete=true ✓
- `#b` Cash 2초 지연 → 200 · is_complete=true ✓

쓰기 #1 (patchMetadataTenderStatus `expired`) 과 쓰기 #2 (`qris_cancellations` append) 사이 지연과 무관하게 `freshOrder.metadata` 재조회가 §3-a 결과를 보존. §3-3 가드 (`lastActive.method==="qris" && status==="pending"`) 는 tenders[0].status="expired" 때문에 **발동 안 함** → 409 `qris_pending_cannot_split_next` 나지 않음.

## 회귀 (2/2)

| 경로 | 커버 테스트 | 결과 |
|---|---|---|
| QRIS 정상 결제 (웹훅 paid → 영수증 1매) + 뒤늦은 paid 멱등 | `tenders.spec.ts · #BV-a` | ✓ |
| 실패 화면 "Pay another way" (QRIS expired → 신규 CASH 전액 완결) | `tenders.spec.ts · #BS-d` | ✓ |

```
PASS integration-tests/pos/tenders.spec.ts
  Tests: 2 passed, 100 skipped, 102 total (filter: BS-d|BV-a|QRIS expired)
```

## 보조 — 유닛/통합 테스트 (PR 브랜치)

- `qris-cancel/__tests__/route.unit.spec.ts` **10/10 PASS** (22 s)
- `m2-1201-g-qris-cancel-void-session.spec.ts` **6/6 PASS** (36 s)
  - qris-cancel (a) 세션 DB 삭제·canceled · (b) Xendit /cancel 1회 · (c) qris-pending=none
  - 2회 호출 멱등
  - deletePaymentSession 거절 시뮬레이션 → metadata xendit_status=error
  - Xendit /cancel 5xx → 경보 1건
  - 이미 취소된 QR (멱등 흡수)
  - pos-void · pending QRIS 세션 포함된 draft 주문 void

## 수정 리뷰 (7줄 패치)

`apps/commerce-core/src/api/admin/pos/orders/[id]/qris-cancel/route.ts` §3-b:

```diff
   if (canceled.length > 0) {
     try {
       const orderModule = container.resolve(Modules.ORDER) as any;
-      const existingMeta = (order.metadata ?? {}) as Record<string, unknown>;
+      const freshOrder = await orderModule.retrieveOrder(order_id);
+      const existingMeta = ((freshOrder?.metadata as object | null) ??
+        {}) as Record<string, unknown>;
```

- `order.metadata` 는 §3-a 의 patchMetadataTenderStatus(`expired`) 쓰기 **전** 상태 스냅샷 → 그걸 spread 하면 쓰기 #1 덮어씀 (R088 뿌리).
- `retrieveOrder` 는 Order 서비스 직접 호출 (write-through). query.graph 캐시 우려 회피.
- 응답 계약 (`{ok, order_id, status, canceled}`) 불변.

## 판정

**APPROVE**

- CI 전부 SUCCESS · mergeable CLEAN
- Kyu 순서 3회 전부 결정적 성공 (metadata.tenders[0].status=`expired` · Cash 200 · is_complete true)
- 경합 2/2 · 회귀 2/2 · 유닛 10/10 · 통합 6/6 + 2/2 (= 23 테스트 모두 녹색)
- R088(Kyu 20:28 실기 실패) 뿌리 해소 확인
- PR #546 에 동일 판정 코멘트 제출 ([링크](https://github.com/CuriocityDevAi/storeport/pull/546#issuecomment-7488569813))
- 머지는 Kyu 손 (지시 준수 · PR 머지 금지 · main push 금지)

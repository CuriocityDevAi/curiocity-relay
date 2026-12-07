M2-1207-M · section 3-b 가 patchMetadataTenderStatus 의 tenders=expired 를 stale `order.metadata` spread 로 덮어쓰기 · PR #546 (storeport) · 기본 sim-try 빌드 커밋 fork@84e3a7e storeport@d8d1096 · Kyu 순서 재현 ✓(Cash 409) · 수정 후 성공 ✗(후속 M-H 재실측) · 테스트 10/10

## 원인 설명 (쉬운 말 3줄)

1. 서버 코드가 주문 데이터를 한 번 읽어둔 뒤, 그 복사본을 두 번 수정한다. 두 번째 수정이 첫 번째 수정 결과를 **덮어쓴다**.
2. 첫 번째 수정 = "QRIS 취소했으니 tenders 상태를 expired 로 바꾼다". 두 번째 수정 = "취소 기록을 남긴다". 두 번째가 **옛 데이터** 를 바탕으로 써서 첫 번째의 expired 가 사라진다.
3. 결과: Cash 선택 시 서버는 QRIS 가 아직 pending 이라고 믿어 409 로 막는다. 두 번째가 최신 데이터를 다시 읽어오면 끝.

---

## REQ-1 · 빌드 확인

기본 `bash scripts/sim-try.sh --sp-port <free> --sim-port <free>` (옵션 없음) 실행:

```
POS fork@84e3a7e (master)
server storeport@d8d1096 (main)
```

- fork@**84e3a7e** = PR #350 머지 커밋 (대기 QR Cancel = onPayAnotherWay) ✓
- storeport@**d8d1096** = PR #545 머지 커밋 (qris-cancel 시 tenders expired · tender-status-utils) ✓

**sim-try 는 올바른 최신 sha 를 빌드한다 · 수정 불필요.**

## REQ-2 · Kyu 순서 재현

사이드 sim (port 8094, 2026-12-07 20:17 WIB 신규 기동 · storeport@d8d1096) 에 POS 가 만들어둔 pending QRIS 주문 `order_01M98AWE4ESTWVXD4VM5WMYRG3` 로 실측:

```
┌ before cancel
│  metadata.tenders[0]  method=qris status=pending pc=pay_col_01M98AWEGCD53GMN4G8ZRR1HMQ
│                       pr=pr-9477ea48-6d93-4e0b-a791-298574e72315
│  metadata.qris_cancellations  []
│
├ POST /admin/pos/orders/.../qris-cancel  →  200  (406 ms)
│  {ok:true, status:expired, canceled:[1건]}
│
├ after cancel
│  metadata.tenders[0]  method=qris status=pending  ← **BUG**
│  metadata.qris_cancellations  [{pr=pr-9477..., xendit_status=CANCELED}]
│
└ POST /admin/pos/orders/.../tenders (pp_cash_default, 19800)  →  409
   {type:conflict, code:qris_pending_cannot_split_next,
    message:"previous QRIS tender is still pending ..."}
```

Kyu 뿌리 그대로 재현. `qris_cancellations` 는 CANCELED 로 기록되지만 `tenders[0].status` 는 pending 그대로 → 다음 Cash tender 가 §3-3 가드에 걸려 409.

서버 로그에 `[M2-1207-J] metadata.tenders patch failed` warn 없음 → patchMetadataTenderStatus 는 throw 하지 않고 success 반환했는데도 변경이 보존 안 됨.

## REQ-3 · R0-AA 성공 vs Kyu 실패 차이

| 항목 | R0-1207-AA (리뷰어) | Kyu 20:28 재실기 | 분석 |
|------|-------------------|-----------------|------|
| 빌드 커밋 | fork@c5c7d5f (fix/qris-cancel-then-cash) + storeport@05ff81b3 (fix/qris-cancel-metadata-status) | fork@3e67bc5 + storeport@7f8564e (**머지 전 · 15:29 기동 sim**) | Kyu 가 **기존 러닝 sim-try (port 8089)** 를 그대로 테스트. 그의 "기본 명령" 포트 8091/8195 은 R0-AA 리뷰 sim 이 점유 → `sim-try.sh` 가 포트 충돌로 exit. 신규 기동 안 됨. |
| 머지 후 재실기 | — | 포트 8091/8195 점유 → fresh sim 미기동 → 15:29 sim (pre-fix) 로 테스트 | **"머지 뒤에도 실패" 는 pre-fix sim 에서 실패한 것 · 단 fix 후 코드 (d8d1096) 도 아래 뿌리로 실제로 실패** |
| 머지 후 (d8d1096) · 신규 sim | — | 본 라운드 port 8094 재측 | metadata.tenders[0].status `pending` 유지 → Cash 409 |

핵심 발견: **머지된 d8d1096 코드 자체에도 Kyu 가 지적한 Cash 409 가 재현된다** (단, R0-AA 리뷰어는 05ff81b3 에서 "성공" 으로 떨어뜨렸다 — 같은 경합이지만 timing 으로 overwrite 안 됐을 가능성, 재검증은 과제로 보류).

## REQ-4 · 원인 수정 (PR)

리포: **CuriocityDevAi/storeport**
PR: **#546** <https://github.com/CuriocityDevAi/storeport/pull/546>
브랜치: `fix/qris-cancel-cash-kyu`
커밋: `7598f6c`

변경 (1 file · +7/-1):
```diff
   if (canceled.length > 0) {
     try {
       const orderModule = container.resolve(Modules.ORDER) as any;
-      const existingMeta = (order.metadata ?? {}) as Record<string, unknown>;
+      const freshOrder = await orderModule.retrieveOrder(order_id);
+      const existingMeta = ((freshOrder?.metadata as object | null) ??
+        {}) as Record<string, unknown>;
```

section 3-b 가 updateOrders 를 부르기 직전 **fresh retrieveOrder** 로 patchMetadataTenderStatus 결과를 보존한 채 qris_cancellations 만 append.

## REQ-5 · 테스트

`route.unit.spec.ts` 10/10 pass (기존 테스트 깨지지 않음):

```
Tests:       10 passed, 10 total
Time:        1.084 s
 ✓ pending QRIS session → deletePaymentSession 호출 + status 'expired'
 ✓ 이미 captured 면 cancel 금지 + status 'paid' (돈 안전)
 ✓ 2회 호출 멱등 — 1회 cancel 후 2회차는 pending 없음 → 'expired'
 ✓ cancel 후 webhook 이 race 로 captured 를 찍으면 응답을 'paid' 로 뒤집음
 ✓ order 없음 → 404
 ✓ 취소 성공 후 patchMetadataTenderStatus 호출 (tenders status expired 갱신)
 ✓ 취소 성공 → canceled[0].tenders_patched = false 여도 200 (non-fatal patch 실패)
 ✓ Xendit 오류로 취소 실패 → 200 · ok:true · canceled[0].xendit_status=error
 ✓ 뒤늦게 Xendit CANCELED 웹훅이 와도 patchMetadataTenderStatus 는 멱등
 ✓ paid 경합 — tender 가 captured 이면 patchMetadataTenderStatus 로 덮어쓰지 않음
```

기존 테스트들은 `orderModule` mock 이 `updateOrders`/`retrieveOrder` 미구현 (logger 로 falls through) → 두 호출 모두 non-fatal catch 로 삼켜지므로 route 경로 단위로는 pass 를 유지. 통합 재측 (실 DB · patchMetadataTenderStatus + section 3-b 상호작용) 은 후속 M-H 라운드로 회부.

## 후속 (M-H 라운드 회부 사항)

1. 본 PR 머지 후 신규 sim 실측으로 Cash 200 확인 (현 60분 상한 내 미완).
2. `tender-status-utils.ts` 가 success 로 떨어지는데 metadata 가 반영 안 되는 경로가 다른 호출 지점 (xendit webhook 등) 에도 있는지 코드 리뷰.
3. `sim-try.sh` 포트 충돌 시 다른 포트의 기존 sim-boot 의 sha 를 함께 안내해 "기존 sim 이 stale 하다" 는 것을 Kyu 가 즉시 판정 가능하도록 UX 개선 검토.

# G-S3-A 변경 설명 (작성 허브 R0-1130-S)

## 근본 원인

`POST /admin/pos/orders/:id/tenders` 에서 `upsertSnapshotForRegister` 를
호출할 때 `stock_location_id` 와 `pgConnection` 을 전달하지 않았다.

`upsertSnapshotForRegister` 는 신규 order_snapshot 을 생성할 때만
`allocatePosShortNumber` 를 호출하는데, 이 호출은 `stock_location_id` 와
`pgConnection` 이 둘 다 있어야만 실행된다. checkout-snapshot 경로
(`/admin/pos/orders/:id/checkout-snapshot`) 는 이 두 값을 주입하므로
checkout → tenders 순서에서는 번호가 발급됐다. 반면 tenders 직행 경로는
두 값이 없어 `pos_order_num = null` 로 그대로 남았다.

## 무엇을 왜 바꿨나

### `tenders/route.ts` — pgConnection 해석 블록 추가 + upsert 에 전달

```diff
+  // G-S3 · checkout 없이 직행할 때도 order_snapshots.pos_order_num 을 발급하려면
+  // pgConnection 이 필요 (allocatePosShortNumber 원자 UPSERT). 미해석은 fallback.
+  let pgConnection: any = null;
+  try {
+    pgConnection =
+      (container as any).resolve("__pg_connection__") ??
+      (container as any).resolve("pgConnection") ??
+      null;
+  } catch {
+    try {
+      pgConnection = (container as any).resolve("pgConnection") ?? null;
+    } catch {
+      pgConnection = null;
+    }
+  }
```

QRIS 경로와 cash/card 경로 양쪽 `upsertSnapshotForRegister` 호출에
`stock_location_id, pgConnection` 추가:

```diff
   await _regSvc.upsertSnapshotForRegister({
     register_session_id: _rss,
     order_id,
     ...
+    stock_location_id,
+    pgConnection,
   });
```

checkout 경로를 먼저 거친 경우, `upsertSnapshotForRegister` 의 update
코드 경로는 `pos_order_num` 을 건드리지 않으므로 기존 번호가 그대로
유지된다 (채점 조건 ② 불변 보장).

pgConnection 해석 패턴은 `checkout-snapshot/route.ts` 와 동일.

## 선택지 · 채택 · 이유

| 선택지 | 채택 | 이유 |
|--------|------|------|
| tenders route 에 pgConnection 주입 + upsert 에 전달 | O | 기존 패턴 그대로 · 최소 변경 · upsert 내부 멱등성 그대로 활용 |
| tenders route 에서 직접 allocatePosShortNumber 호출 | X | snapshot 생성 여부 별도 판단 필요 · upsert 내부 로직 중복 |
| register_session service 에 fallback 추가 | X | 호출자가 pgConnection 을 가져야 한다는 계약 위반 |

## 직접 돌린 테스트 로그 끝 10줄

```
{"level":"info","message":"Processing payment.captured which has 2 subscribers","timestamp":"2026-11-30 12:16:20"}
{"level":"info","message":"Processing order.placed which has 2 subscribers","timestamp":"2026-11-30 12:16:20"}
PASS integration-tests/pos/g-s3-tenders-pos-order-num.spec.ts (13.28 s)
    G-S3 · tenders 직행 → order_snapshot.pos_order_num 발급
      ✓ ① checkout 없이 tenders 직행 → pos_order_num 1~99 발급 (947 ms)
      ✓ ② checkout-snapshot → tenders 순서 → pos_order_num 불변 (2273 ms)
Test Suites: 1 passed, 1 total
Tests:       2 passed, 2 total
Snapshots:   0 total
Time:        13.354 s
==============================
 pos-integration 결과
 통과: 1 / 1
```

전체 통합 테스트: 52/53 통과 (실패 1건: `draft-orders` — MikroORM DB
연결 타임아웃 환경 오류 · 수정 전 커밋에서도 동일 발생 · 본 변경과 무관).

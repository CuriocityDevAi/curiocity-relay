M3-1213-U · blocker 닫음 · storeport #579 새 head `97f735e54456a13ce8e169a15f1bbc637f3a5fc9`

**머지 전에 풀 것**: 기존 시험 파일 3개(`link-earn` · `post-pay-link-balance` · `m1-1213-b`)가 CI 에서 빨강이 된다. 내 파일 범위 밖이라 고치지 않았다. **허브가 범위를 열어 주면** 맨 아래 patch 를 그대로 넣으면 된다(임시로 넣어 각 3번 통과).

## 쉬운 말 결론
- 결제 전에 주문을 닫힌 계산대나 다른 매장 앞으로 걸어 두어도, 이제 매니저 PIN 없이는 포인트가 안 쌓인다. 리뷰가 찾은 3개에 더해 같은 종류 7개를 찾아 함께 막았다.
- 보류했다 꺼낸 주문, 계산대를 닫았다 다시 연 뒤, 교대 직후 같은 정상 손님은 전처럼 PIN 없이 쌓인다.
- PIN 없이 쌓이는 길이 3개 남았다. 이 중 "화면 기록이 없는 주문"은 Kyu 결정 대기이고, 나머지 2개는 아래 "남은 길"에 있다.

## 무엇을 바꿨나
- 전에는 "떠났다는 표시"만 믿었다. 이제 표시가 없어도 **이 매장의 손님 화면에 지금 떠 있지 않으면 떠난 것**으로 본다.
- 결제 시각은 **첫 판매 영수증의 총액이 처음 채워진 때**로 고정했다. 나중에 들어온 결제가 시각을 미루지 못한다.
- 바꾼 파일: `lifecycle.ts` · `service.ts` · `link-customer-order.ts` · `m3-1213-q` 시험. DB 구조 변경 없음. main(#580)을 합쳤다.

## 전 / 후 (모두 PIN 없음 · 320 포인트 주문)

| 순서 | 전 `92917f0` | 지금 |
|---|---|---|
| 결제 직전 기록을 닫힌 세션에 (리뷰 1) | 200 | 403 · 0 |
| 결제 직전 기록을 다른 매장의 열린 세션에 (리뷰 2) | 200 | 403 · 0 |
| 결제 요청의 세션만 닫힌 세션 (리뷰 3) | 200 | 403 · 0 |
| 주문의 매장까지 다른 매장으로 바꿈 | 200 | 403 · 0 |
| 없는 매장의 계산대를 열어 거기서 판매 | 200 | 403 · 0 |
| 매장이 둘인데 주문에 매장이 없음 | 200 | 403 · 0 |
| 같은 매장에 열린 계산대를 하나 더 두고 거기에 | 200 | 403 · 0 |
| 떠난 뒤 1루피아를 더 결제해 "마지막 결제"를 미룸 | 200 | 403 · 0 |
| POS 영수증 없이 결제하고 주문의 총액 값을 바꿈 | 안 잼 (고치는 도중 코드에서 200) | 403 · 0 |
| 결제 요청의 세션이 없는 세션 | 안 잼 | 403 · 0 |

- 앞 8개는 고치기 전 코드에서 빨강을 봤다. 시험은 200 에서 먼저 멈춰 320 까지는 재지 않았다(리뷰 3개의 320 은 리뷰어 값).
- 빨강 커밋 `3d6d4af` 의 제목에는 "10개"라고 적혔지만 **진짜는 8개**다. 2개는 시험 준비 코드가 틀린 것이었다. 하나는 고쳤고(원래 막혀 있었다), 하나는 실제 상황과 달라 뺐다.

## 믿는 값 × 바꿀 수 있는 요청

| 믿는 값 | 캐셔 로그인으로 바꿀 수 있나 | 지금 |
|---|---|---|
| 기록의 세션 | 예 · `checkout-snapshot` · `tenders` (아무 글자나 받음) | 막힘 (닫힘 · 다른 매장 · 없음 · 화면이 안 보는 세션) |
| 세션의 열림 | 예 · 계산대 닫기 | 닫히면 떠남 → PIN |
| 세션의 매장 | 예 · 계산대 열 때 아무 매장 이름 | 막힘 |
| 한 매장의 열린 세션 수 | API 는 두 번째를 409 로 거절. 동시에 두 번 열면 생길 수 있음(코드로 봄) | 막힘 (시험은 DB 에 직접 만듦) |
| 기록을 만든 시각 | 값은 못 바꿈. 새 기록은 만들 수 있음 | 막힘 (M3-1213-R) |
| 주문의 매장 | 예 · `POST /admin/orders/:id` | 기록이 다른 매장에 하나라도 있으면 막힘. **처음부터 다른 매장이면 남음** |
| 결제 시각 | 예 · `mark-as-paid` 로 추가 결제 | 막힘 |
| 결제 완료 여부 | 예 · 주문의 `pos_totals` · `receipt_no` | 막힘 |
| 떠난 표시 (`cd_released_at` · `expired`) | 예 · `phone-entry`(Ask again) · `ask-phone-on-display` | 그대로 둠. 손님 화면에 키패드가 실제로 뜬다 |
| 서버 시계 | 아니오 · 시뮬레이션 모드에서만 (코드로 봄) | — |
| 화면 기록이 있는지 | 예 · 세션 없이 결제 | **남음** (Kyu 결정 대기) |

## 남은 길 (직접 잼 · PIN 없이 200 · 320)
1. **화면 기록이 없는 주문**: 계산대 세션 없이 결제. 앞 리뷰들의 nit 1 이고 Kyu 결정 대기.
2. **처음부터 실제 다른 매장의 주문으로 만들어 그 매장 계산대로 판매**: 서버는 주문이 어느 매장 것인지 요청을 믿는다. 매출도 그 매장에 잡힌다. 이 PR 의 파일로는 못 막는다.
3. **결제 전에 번호를 붙이고 닫힌 세션으로 결제**: "떠난 뒤 붙이는 번호"가 아니라 이 규칙 밖이다. 하지만 2.5초 뒤 손님 화면에 적립 표시도 알림도 없었다. Kyu 의 "적립된 화면은 보여야 해"에 걸리므로 다음 일감을 권한다.

참고: 관리자 API 에 포인트를 직접 넣는 주소(`store-credit-accounts/:id/credit`)가 있다. 캐셔 로그인으로 되는지는 시험하지 않았다.

## 정상 손님 (PIN 없이 320)

| 경우 | 결과 |
|---|---|
| 결제 전 보류 → 다시 꺼내 결제 | 통과 |
| 계산대를 닫았다 다시 연 뒤 보류 주문 | 통과 |
| 교대 직후 새 세션에서 결제 | 통과 |
| 나눠 내는 사이 보류 → 다시 꺼냄 | 통과 |
| 결제 전 번호 연결 → 보류 → 결제 | 통과 |
| 결제 전 `That's me` 뒤 보류 | `m1-1213-q` 28/28 은 통과. 이 순서 그대로는 따로 안 돌림 |
| 결제 뒤 `That's me` · 캐셔 대신 확인 | 통과 |
| 화면이 차 있을 때 결제 → Ask again → 손님 확인 | 통과 |
| 예약 잔금 뒤 화면에 떠 있는 동안 | 통과 |
| 매장이 둘이고 주문에 매장이 적힘 · 기록이 25건 쌓인 계산대 | 통과 |
| **계산대 2대가 번갈아 엶** | **조건부**: 손님 화면이 보는 계산대에서 결제하면 통과, 안 보는 계산대면 이제 PIN |

마지막 줄은 앞 리뷰에서 무조건 통과였다. "열린 계산대를 하나 더 두고 숨기기"와 서버가 구분할 수 없어, Kyu 의 "한대야"와 "손님 화면에 보여야 해"를 따랐다. 기존 시험도 그에 맞게 고쳤다.

## 구현 선택
- 선택지: A 세션이 열림 + 매장 같음만 확인(리뷰 제안) / B 거기에 "지금 화면에 떠 있는가"까지 확인.
- 채택: B. A 는 숨긴 두 번째 계산대와 결제 시각 미루기를 못 막는다.
- 주문에 매장이 없거나 없는 매장이 적혔을 때: 매장이 하나뿐이면 그 매장, 둘 이상이면 PIN. 어느 화면에 떠야 하는지 모르면 손님이 봤다고 할 수 없어서다.

## 예약 주문 (고치지 않음 · Kyu 결정 대기)
선금 뒤 다시 열어 잔금 전에 번호를 붙이면 PIN 이 필요하다. "대신 확인"은 거절되고 캐셔는 "Over 10 minutes. Manager PIN needed." 를 본다(POS 코드로 봄 · 돌려 보지 않음).

## 시험 결과

| 명령 | 결과 |
|---|---|
| `bash scripts/it.sh m3-1213-q` | exit 0 · 46/46 |
| 〃 `m1-1213-q` · `m1-1213-e` · `m2-1213-p` | exit 0 · 28/28 · 34/34 · 11/11 |
| 〃 `store-day-rehearsal` · `m2-1213-z` | exit 0 · 10/10 · 5/5 |
| `npm run check:pr` | exit 0 · PASS=5 FAIL=0 |
| 번호 연결 · 손님 화면 관련 다른 묶음 25개 (main 합치기 전) | 22개 exit 0 · **3개 exit 1** (아래) |

실패한 3개: `link-earn` 3/7 실패 · `post-pay-link-balance` 1/2 실패 · `m1-1213-b` 1/4 실패. 모두 403 이다. 앞 둘은 **없는 계산대 세션**에, 뒤는 **열린 세션 여러 개 중 화면이 안 보는 것**에 기록을 건다. 코드로 맞추면 막은 길이 다시 열린다.

로그(임시 폴더 · 지워질 수 있음): `/private/tmp/claude-501/s/538510780341/scratchpad/` 안의 `red.log` · `red2.log` · `f_*.log` · `r_*.log` · `p_*.log` · `probe.log` · `check.log`

## 미검증
- 새 head 의 CI (18:45 에 대기 중). 위 3개 때문에 `heavy-mac-pos` 빨강이 예상된다.
- 떠난 주문 시도는 현금으로만 했다. QRIS · 카드는 안 했다.
- `m2-1213-p` 가끔 실패(앞 리뷰 nit): 이번 3번은 모두 통과. 원인은 보지 않았다.
- 실제 아이패드 · 손님 화면 Playwright · 관련 없는 나머지 통합 시험.
- 기록이 다른 매장에 걸린 주문을 PIN 으로 붙이면 알림이 그 다른 매장 화면으로 갈 수 있다(코드로 봄).

이연 순증감: **+2** (새로 미룬 것 2: 기존 시험 3개 고치기 · 남은 길 3번 − 끝낸 미룬 것 0)

## 시험 3개를 고치는 patch (리포 루트에서 `git apply`)
```diff
diff --git a/apps/commerce-core/integration-tests/loyalty/link-earn.spec.ts b/apps/commerce-core/integration-tests/loyalty/link-earn.spec.ts
index 4b5a044..03da17f 100644
--- a/apps/commerce-core/integration-tests/loyalty/link-earn.spec.ts
+++ b/apps/commerce-core/integration-tests/loyalty/link-earn.spec.ts
@@ -81,6 +81,16 @@ medusaIntegrationTestRunner({
         link_open_until?: Date,
       ): Promise<string> {
         const svc = container.resolve("register_session") as any;
+        // 손님 화면에 떠 있으려면 이 매장의 열린 세션이어야 한다. 주문에 적힌 이름으로 연다.
+        const { stock_location_id } = await ensureBaseSeed(container);
+        await svc.createRegisterSessions({
+          id: session_id,
+          stock_location_id,
+          status: "open",
+          opening_float: 0,
+          opened_at: new Date(),
+          opened_by_user_id: "test-admin-link-earn",
+        });
         const snap = await svc.startSnapshotForRegister({
           register_session_id: session_id,
           order_id,
diff --git a/apps/commerce-core/integration-tests/loyalty/m1-1213-b-split-earn-once.spec.ts b/apps/commerce-core/integration-tests/loyalty/m1-1213-b-split-earn-once.spec.ts
index 6bda51b..00b5493 100644
--- a/apps/commerce-core/integration-tests/loyalty/m1-1213-b-split-earn-once.spec.ts
+++ b/apps/commerce-core/integration-tests/loyalty/m1-1213-b-split-earn-once.spec.ts
@@ -143,7 +143,11 @@ medusaIntegrationTestRunner({
             opened_by_user_id: `test-admin-m1-1213-b-${i}`,
           })),
         );
-        sessions = created.map((s: any) => s.id);
+        // 손님 화면은 열린 세션 하나만 본다 — 기본 계산대(0번)를 그 세션으로.
+        const shown = (await regSvc.findOpenSession(seed.stock_location_id)).id;
+        sessions = created
+          .map((s: any) => s.id)
+          .sort((x: string, y: string) => +(y === shown) - +(x === shown));
         await installAudit();
       });
 
diff --git a/apps/commerce-core/integration-tests/loyalty/post-pay-link-balance.spec.ts b/apps/commerce-core/integration-tests/loyalty/post-pay-link-balance.spec.ts
index 09827b1..fb90f7c 100644
--- a/apps/commerce-core/integration-tests/loyalty/post-pay-link-balance.spec.ts
+++ b/apps/commerce-core/integration-tests/loyalty/post-pay-link-balance.spec.ts
@@ -65,7 +65,17 @@ medusaIntegrationTestRunner({
         await enableLoyalty(container, { earn_rate_pct: 1 });
 
         const unit = 90_000;
-        const sessionId = `sess-k-postpay-${Date.now()}`;
+        const seed = await ensureBaseSeed(container);
+        const opened = await (
+          container.resolve("register_session") as any
+        ).createRegisterSessions({
+          stock_location_id: seed.stock_location_id,
+          status: "open",
+          opening_float: 0,
+          opened_at: new Date(),
+          opened_by_user_id: "test-admin-post-pay",
+        });
+        const sessionId = (Array.isArray(opened) ? opened[0] : opened).id;
         const order = await createTestOrder(container, {
           total: unit,
           items: [{ title: "Croissant 90k", quantity: 1, unit_price: unit }],
```

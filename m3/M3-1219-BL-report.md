M3-1219-BL · 원인 둘 · 고칠 자리 · 다음 일감 두 줄 — 둘 다 storeport main(a2661155)에서 이미 고쳐져 있음(#682 · #675), 재현으로 확인

## 쉬운 말 결론
1. **관리 화면 변경이 Wing 에 안 나온 까닭은 Wing 서버의 캐시였다**(판매 채널 · 지역 문제 아님 — 채널 1개 · 지역 1개 · 공개 키도 그 채널). 옛 코드가 상품 목록을 기한 없이 저장(`force-cache`)했다. #682(12-21 01:32)가 고쳤고, 오늘 main 으로 켠 가게에서 이름 · 값(두 번) · 사진을 바꾸자 Wing 목록과 상품 화면에 **바로** 나왔다.
2. **손님 요약 500 의 까닭은 Medusa 2.17.2 의 주문 읽기 규칙이었다**: 픽업 방법이 붙은 주문(Wing 주문)의 합계를 읽을 때 shipping_methods 칸을 안 적으면 "Shipping method version is required to load adjustments" 로 터진다. #675(12-20 23:18)가 칸 3개를 더해 고쳤고, 같은 DB 에서 옛 칸 목록은 터지고 새 칸 목록은 200 이었다.
3. BK(#401)는 두 고침이 들어가기 전 storeport 로 걸었으므로 "아직 안 됨" 으로 적힌 것이다. **고칠 코드는 없다** — 다음 일은 BK 의 not_yet ③ · ⑤ 를 진짜 걷기로 올리는 것(relay)과, Wing 에 남은 `force-cache` 9곳 점검(storeport).

## 첫머리에 밝힐 것
- 막힌 것 없음. 코드 · 리포 변경 0 (진단만). relay 워크트리 `~/projects/curiocity-relay-wts/M3-1219-BL` 는 띄우기 도구를 돌리려고만 만들었고 변경 0 · push 0.
- "30분 안 중간 push": **안 함** — PR 없는 진단이라 올릴 코드가 없고, 리포트는 마지막에 한 번만 쓰라는 러너 지시를 따랐다.
- `ds` 명령은 이 셸에 없다(`ds not found`). 같은 일을 하는 `sim/core/boot/run.mjs --recipe sim/apps/one-shop/boot.json` 을 다른 포트(8580–8583, own-stack)로 직접 돌렸다. 상시 서버 8094/8095 · 러너 relay 폴더 · 실채널 · Air 설치본에는 쓰지 않음. 진짜 LLM · WhatsApp · 결제 호출 0(가짜 Xendit · 지어낸 웹훅 값).

## 실제로 친 명령 · 종료 코드 · 합계
| 명령 | 결과 |
| --- | --- |
| `SIM_CHANNEL=off node sim/core/boot/run.mjs --recipe sim/apps/one-shop/boot.json --port commerce=8581 --port wing=8582 --port db=8583 --port front=8580` (1차) | exit 1 — Wing 굽기 중 `next/font` 가 Google 글꼴 받기 실패(일시적 · curl 로 다시 받으니 200). 아래 '덤' 참조 |
| 같은 명령 (2차) | **READY 8581 a266115** · 52초 |
| `node repro.mjs a` + `node a2.mjs` + `node a3.mjs` (재현 A) | 아래 표 · 모두 바로 반영 |
| `node b2.mjs` (재현 B · Wing 길 그대로: 픽업 고르기 → 결제 시작 → 가짜 은행 알림) | exit 0 · 주문 #1 · 픽업 방법 1개(Pickup · PIM 3) · **요약 200** (방문 1 · 합계 27500) |
| `medusa exec old-summary-query.js` (같은 DB · 같은 손님 · 칸 목록만 옛것 vs main) | exit 0 · **옛 칸: THROWS · main 칸: ok rows=1 total=27500** |
| SIGTERM 으로 끄기 | "치움 끝 (종료 코드 0)" · 8580–8583 LISTEN 0 · sidecar 지워짐 |

로그 · 스크립트: `~/.hub-runner/reports/m3/M3-1219-BL/` (a2.log · a3.log · b2.log · old-query.log · boot.log · boot2.log · *.mjs). 비밀값은 출력하지 않음(grep 확인 0).

### 재현 A — 관리 화면 변경 → Wing (main a2661155)
| 바꾼 것 (admin API = 관리 화면이 부르는 것) | 코어 `/store/products` | Wing `/id/store` | Wing `/id/products/croissant` |
| --- | --- | --- | --- |
| 전: Croissant Rp 32.000 | — | 32.000 보임 | — |
| 이름 Croissant→Croissant BL · 값 32000→35000 | Croissant BL · 35000 | **새 이름 · Rp 35.000** · 32.000 없음 | 새 이름 · Rp 35.000 |
| 값 다시 35000→36000 | — | **Rp 36.000** · 35.000 없음 | — |
| 사진 americano.jpg → croissant 사진 | — | — | **새 사진 · 옛 사진 없음** |
| 번역 있는 케이크의 원래 이름만 바꿈 | — | 새 이름 보임 · "Kue Cokelat (Utuh)" 없음 | — |

채널 · 지역 점검: 판매 채널 `Default Sales Channel` 1개 · 공개 키 → 그 채널 · 지역 Indonesia(idr · id) 1개 · Croissant 가격 idr 하나. → **다른 채널 · 다른 지역 가설 기각, 캐시가 원인.**

### 재현 B — 서버 로그 줄 (옛 칸 목록, 같은 DB)
```
BL OLD(pre-#675): THROWS Error: Shipping method version is required to load adjustments
  at @medusajs/order/src/utils/base-repository-find.ts:410:13 | at Array.map | at loadShippingAdjustments
BL MAIN(#675): ok rows=1 total=27500
```
길: `GET /admin/pos/customers/:id/summary` → `doGetCustomerSummary` → `query.graph({entity:"order", fields:[…"total"…]})` → Medusa order 모듈 `loadShippingAdjustments`. 이 길을 부르는 화면은 **commerce-core 관리 화면의 손님 위젯**(`src/admin/widgets/customer-loyalty-detail.tsx:91`) — POS 앱(pos-m3)은 이 경로를 부르지 않는다(grep 0).

## 고칠 자리 (이미 고쳐진 자리 포함)
| # | 원인 | 자리 (파일:줄) | 상태 | 크기 | 위험 |
| --- | --- | --- | --- | --- | --- |
| A | Wing 상품 목록을 기한 없이 저장 | 옛: `apps/wing/src/lib/data/products.ts:60,78` (`getCacheOptions("products")` + `cache:"force-cache"`) → 지금 `:96-103` `cache:"no-store"` + 액션 직후만 쓰는 lastRead | **#682 로 고쳐짐 · 실측 확인** | 0 | 낮음 — 매 요청 코어를 한 번 더 부름(상품 4+2개라 무시 가능) |
| A' | 같은 무늬가 남은 곳 | `apps/wing/src/lib/data/` 의 `force-cache` : regions.ts:16,30 · categories.ts:23,45 · collections.ts:17,39,56 · fulfillment.ts:26 · variants.ts:33 (+ cart · customer · orders · payment 는 손님별이라 별개) | **미검증** — 관리 화면에서 매장 픽업 방법 이름 · 분류 · 지역을 바꾸면 같은 증상일 가능성 | 작음(줄당 1) | 중간 — 체크아웃 픽업 방법(fulfillment)이 옛 이름을 보일 수 있음 |
| B | 픽업 방법 붙은 주문의 total 을 shipping_methods 칸 없이 읽음 | `apps/commerce-core/src/workflows/customer-identity/steps/get-customer-summary.ts:132-137` (칸 3개) | **#675 로 고쳐짐 · 실측 확인** | 0 | 낮음 |
| B' | 같은 무늬가 남을 수 있는 곳 | `query.graph({entity:"order"})` 로 total 을 읽는데 shipping_methods 칸이 없는 파일 18개 (예: `api/admin/pos/orders/[id]/refund/route.ts` · `void/route.ts` · `workflows/pos-void/steps.ts` · `lib/loyalty/earn.ts` · `register-sessions/_helpers.ts`) | `GET /admin/pos/orders/<Wing 주문>` 은 **200 확인** · 나머지(환불 · 취소 · Z 정산에 Wing 주문)는 **미검증** | 파일당 3줄 | 중간 — Wing 주문을 POS 에서 환불 · 취소할 때 같은 500 가능 |

## 다음 일감 두 줄 (그대로 쓰기)
- **relay** · one-shop `e2e/walks.json`(#401 머지 뒤): not_yet `3-admin-change-on-wing` · `5-guest-summary` 를 진짜 걷기로 올린다 — storeport main ≥ a2661155 에서 둘 다 초록 실측(M3-1219-BL). 요약은 POS 화면이 아니라 관리 화면 손님 위젯 길이므로 걷기 칸을 wing-admin 으로 옮긴다.
- **storeport** · Wing 에 남은 `force-cache` 9곳(regions · categories · collections · fulfillment · variants) 과 Wing 주문을 POS 에서 환불 · 취소 · 정산하는 길(shipping_methods 칸 없이 total 읽는 18개 파일)을 한 DB 가게에서 재현 → 터지는 곳만 고친다.

## 선택지
- A 옛 커밋(#675 직전)을 따로 구워 500 재현 / B 같은 DB · 같은 빌드에서 칸 목록만 옛것으로 `medusa exec` / C 코드 읽기만. **B 채택** — 3분 굽기 없이 같은 손님 · 같은 주문으로 옛 칸은 터지고 새 칸은 되는 것을 한 번에 보임.
- Wing 주문 만들기: 걷기 도구(POS 칸 필요 · BK 가 포트 임시 수정) 대신 Wing 이 부르는 store API 그대로(`/store/pickup/carts/:id` → `/payment` → 가짜 웹훅). 주문 · 픽업 방법 · 손님 연결이 Wing 주문과 같음을 확인.

## 덤 (관찰)
- 1차 켜기는 Wing 굽기의 `next/font` Google 글꼴 받기가 실패해 멈췄다(`loader.js:122` null). #679(12-21 00:22) 부터 Wing 이 빌드 때 Google 글꼴을 받으므로 **가게 켜기가 바깥 네트워크에 걸린다** — 다시 켜니 됨. 자주 나면 일감감.
- 원래 이름만 바꿔도 Wing(id) 에 새 이름이 보였다(번역 "Kue Cokelat (Utuh)" 가 사라짐) — BK 안내의 "번역도 같이 바꿔야 한다" 와 다름. 원인은 미검증.

## 이연 순증감
새로 미룸 2(A' force-cache 9곳 · B' 주문 읽기 18개 파일 — 둘 다 미검증으로 남김) − 끝낸 미룸 0(BK not_yet ③ · ⑤ 는 storeport 가 이미 고쳤음을 확인했을 뿐, 걷기로 올리는 일은 남음) = **+2**.

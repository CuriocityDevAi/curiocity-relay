M2-1219-BQ · storeport #697 · head c93abc5a · 상품에서 고르고 결제까지(코드·단위 ✅ · 실기 미검증) · 막힌 날(단위 ✅) · 두 상품 다른 날(장바구니 전체 옮김 + 미리 알림) · 폰(미검증) · 1280(미검증) · CI(미실행 — base 가 M2-1219-BO 라 CI 가 안 돈다 · 로컬 check:pr PASS 5/5)

쉬운 말 결론
1. 상품 화면에서 크기 → 케이크 글씨 → 매장·날·시간을 고르고 담으면, 장바구니와 결제 칸에 그 값이 그대로 들어가고 결제 칸에서 바꿀 수도 있다.
2. 고를 수 있는 날은 서버가 이미 정한 규칙(마감·쉬는 날·하루 수량·매장 시간) 그대로이고, 담은 뒤 그 날이 막히면 결제 칸에서 까닭을 말하고 다시 고르게 한다.
3. 시험 서버를 못 띄워 화면 사진과 브라우저 걷기는 아직 못 했다 — Kyu 실기 또는 다음 일감에서 확인이 필요하다.

## 못 고친 것 · 못 해 본 것 (먼저)
- 앞뒤 사진 · e2e 실행 미검증: 시험용 commerce-core(9329)가 꺼져 있었다. `apps/wing/e2e/product-pickup.spec.ts`(3개) 를 넣었지만 로컬에서 돌리지 못했다.
- CI 미실행: ci.yml 이 `pull_request: branches: [main]` 만 돈다. PR #697 base = `M2-1219-BO`(#696 W3, 미머지). #696 이 머지되면 base 가 main 으로 바뀌고 그때 CI 가 돈다.
- 장바구니 화면(FBag) 의 픽업 요약은 여전히 일반 안내(PickupGuide)다. 고른 날을 보이지 않는다 → 다음 일감.
- 두 탭: 서버에서는 나중에 적은 쪽이 이긴다(choosePickup). 상품 화면의 "장바구니 전체가 옮겨짐" 안내는 화면을 열 때 읽은 값이라 다른 탭이 그 사이에 바꾸면 늦을 수 있다. 결제 칸·QR 은 기존 checkoutMark 로 막힌다 → 다음 일감.

## 한 일 (PR https://github.com/CuriocityDevAi/storeport/pull/697)
- `apps/wing/src/wing/pickup/product.ts`(새 · 서버 액션): `openProductPickup`(매장 · 상품 달력 · 장바구니의 기존 픽업) · `addWithPickup`(줄 metadata 에 레터링 + 결제 칸과 같은 `choosePickup`).
- `pickup/server.ts`: `readProductCalendar` (`/store/pickup/availability?product_id=&quantity=1` — 서버에 이미 있던 주소).
- `pickup/product-picker.tsx`(새): 02 레터링 칸 · 03 매장/날/시간 칸(라디오 · 키보드 · 밑줄+굵기로 고른 표시) · 다른 날이면 "장바구니 전체 옮김" 안내.
- `pickup/rules.mjs`: `isOpenDay` · `readyPickup` · `blockedPickup`(서버 달력만 읽음). `pickup/form.tsx`: 장바구니의 날이 막혔으면 까닭 안내(전에는 조용히 비움).
- `modules/products/components/product-actions` · `templates`: 칸 연결. 레터링 안 받는 상품 = 02 없음. 픽업 칸을 못 열면 기존 안내로 돌아감.
- 글 모음 en/id 에 새 열쇠 11개. e2e `bag.spec.ts` 의 옛 안내 기대값을 새 칸으로 바꿈.

## 선택지 · 채택 · 이유
- 상품마다 다른 날: A 막기 / **B 장바구니 전체를 새 날로 옮기고 담기 전에 알림(채택)** / C 따로(서버 규칙 위반). 서버 규칙(주문 하나=픽업 하나)을 지키며 손님이 안 막힌다.
- 매장 목록: Store API 가 장바구니 없이는 매장을 안 준다 → **상품 화면이 열릴 때 장바구니가 없으면 만든다(채택)**. 대안(칸 숨김 · 백엔드 새 주소)은 첫 손님이 못 고르거나 범위 밖.

## 내기 전에 — 해 본 것
- 담은 뒤 마감으로 날이 막힘 → 결제 칸 까닭: `blockedPickup` 단위 시험(cutoff_passed · store_closed · sold_out · 지난 날 · 너무 먼 날 · 없는 시간) 통과. 실제 화면은 미검증.
- 레터링 끝 · 이모지 · 빈칸만: 기존 규칙 재사용(cleanLettering → 빈칸만은 "" 라 metadata 안 붙음 · 이모지 1개 = 1글자 · 끝 넘으면 화면과 서버 액션 둘 다 거절 `lettering_too_long`). 코드 확인만 · 브라우저 실측 미검증(e2e 에 이모지 글자 수 들어감).
- 두 탭 다른 날: 코드 읽기로 "나중에 적은 쪽이 이김" 확인 · 실측 미검증(위 못 고친 것).
- 서버에 보내는 값이 결제 칸과 같은지: 단위 시험 — 상품 화면 `readyPickup` 이 `{storeId,date,window}` 를 내고, 둘 다 `choosePickup` → `{stock_location_id,date,window}` 로 보냄을 소스 대조로 확인. 통과.
  - 결제 칸: `{storeId, date, window}` → choosePickup → POST /store/pickup/carts/:id `{stock_location_id, date, window}`
  - 상품 화면: `{storeId, date, window}` → choosePickup → 같은 주소 같은 몸
- 키보드만 · 색 말고도 보이는지: 진짜 라디오(화살표/스페이스) · 고른 날 = 밑줄+굵게 · 막힌 날 = 줄긋기 · 화면 읽기용 날짜+까닭. e2e 작성 · 실행 미검증.

## 실측 증거
- `pnpm --filter wing test` → exit 0 · tests 92 · pass 92 · fail 0 (새 `pickup/product.test.mjs` 5개)
- `npx tsc --noEmit -p apps/wing` → exit 0
- `next build` → exit 0 · "Compiled successfully" (백엔드 없이 정적 경로 fetch 실패 경고는 예상된 것)
- `pnpm run check:pr` → exit 0 · PASS=5 FAIL=0
- pre-push(워크스페이스 전체 유닛) 통과 후 push · remote head c93abc5a
- 스샷: 없음(미검증)

## 다음 일감으로
1. 시험 서버 띄워 `product-pickup.spec.ts` · `bag.spec.ts` 실행 + 폰 375/390 · 1280 앞뒤 사진.
2. 장바구니 화면(FBag/WBag) 에 고른 픽업 요약 보이기.
3. 두 탭에서 상품 화면의 "옮김" 안내가 늦는 문제(담기 직전에 장바구니 픽업을 다시 읽기).

## 이연 순증감
새로 미룬 것 3 − 끝낸 미룬 것 0 = **+3**

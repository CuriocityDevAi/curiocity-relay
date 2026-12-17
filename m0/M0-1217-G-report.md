M0-1217-G · storeport #597 APPROVE blocker 0 nit 5 · 본 head da508c29e3087a0e4b34ec2642f4185348236a10

- IDR 화면 소수: 사라졌다. IDR 12,345 −15% · 수량 3 의 장바구니가 단가 10,493 · 할인 1,852(×3 = 5,556) · 합계 31,479 · 현금 20,000 거스름돈 9,507 로 나온다. 실제 장바구니 store 를 돌려서 확인했다.
- 저장 금액: 화면과 같다. 주문에 저장되는 단가 × 수량도 31,479 이고, 서버 영수증과 결제 금액도 이 저장값을 쓴다.
- 예전 주문 · 다른 통화: 그대로다. USD 14.99 −10% 는 13.49, 통화 없는 240쌍도 같고, 옛 주문의 품목 할인은 1,851.75 를 그대로 보여 준다.

## 리뷰
- 리뷰 주소: https://github.com/CuriocityDevAi/storeport/pull/597#pullrequestreview-6382694354 (`storeport/pull/597` 확인 · review commit_id = da508c2…)
- 같은 계정이라 `gh pr review --approve` 가 거절됐다("Can not approve your own pull request", exit 1). 그래서 COMMENT 리뷰로 올렸고 본문 첫 줄이 `판정: APPROVE` 다(exit 0).
- 올리기 전에 리포 `CuriocityDevAi/storeport` · PR 597 · head 를 두 번 확인했다.

## [REQ] 별 결과
1. **호출처 대조**: `grep -rn "roundToMinorUnit\|soldDiscountPerUnit\|cashChange\|getSubtotal\|discountPerUnit\|applyDiscountToUnitPrice\|orderDiscountAmount" apps/anchor/src` 결과를 PR 표와 대조했다. 표에 없는 호출처는 `components/checkout/cart-items/index.tsx:35`(getSubtotal · 장바구니 소계 표시) 1곳이다(nit 3). 동작은 맞다. calculations.slice:99 의 `discountPerUnit` 은 지역 변수라 함수 호출이 아니다.
2. **화면 값**: vite `ssrLoadModule` 로 실제 store(items+metadata+calculations slice)를 실행했다. 결과는 currencyCode "idr" · 단가 10493 · 품목 할인 5556 · 소계 37035 · 합계 31479 · 저장되는 단가×수량 31479 · 40,000 거스름돈 8521 · (1개) 20,000 거스름돈 9507 · 정확한 금액 10493 이다. 상품을 담은 뒤 할인을 주는 경로(setItemMetadata)도 10493 이다. 서버 쪽은 코드로 확인했다. `mint-sale-receipt` 는 저장된 unit_price 를 쓰고, 결제 capture 금액은 `useOrderProcessing` 의 서버 total 이다. Playwright 와 실서버 주문 1건 대조는 **미검증**이다(실 POS · 개발 서버에 손대지 않음).
3. **통화 없음 · 2자리**: USD 14.99 −10% = 13.49(store 실행). 240쌍 시험이 초록이다.
4. **새로고침 복원 장바구니**: 화면과 저장이 어긋나지 않는다. 표시 단가 10,493.25 가 draft order 에 저장되는 단가 10,493.25 와 같고, 예전 동작 그대로다. 다만 결제 화면은 주문 통화(IDR)를 알아서 "정확한 금액"이 10,493 이 되고, 영수증의 받은 돈이 total 보다 0.25 작게 찍힌다. 거스름돈은 0 이고 결제는 끝나므로 nit 2 로 분류했다.
5. **시험 재실행 · 망가뜨리기**: 아래 명령 참조. 망가뜨린 5가지가 **전부 초록으로 살아남았다**. 새 시험이 인자 개수만 세기 때문이다(nit 1). 그중 ①이 요청 항목인 "장바구니 상태 currencyCode 빼기"다.
6. **CI**: markers-and-forbidden · check · changes-filter · route · heavy-mac-pos · heavy-mac-cd 는 SUCCESS, heavy-cloud 는 SKIPPED.

## 실제로 친 명령 · 종료 코드 · 합계
(검토용 워크트리 `~/curiocity-live/storeport-wts/M0-1217-G` · PR head detached · 끝난 뒤 git status 0줄을 확인하고 제거했다)
- `pnpm install --frozen-lockfile --prefer-offline` → exit 0
- `node --test apps/anchor/tests` → exit 0 · tests 28 · pass 28 · fail 0
- `pnpm -r --if-present test` → exit 0 · event-contracts 21 · receipt-view-model 15 · receipt-lines 50 · commerce-core 1136 pass + 1 skip · customer-display 696 · 실패 0
- `pnpm --filter anchor typecheck` → exit 0 · error TS 0건. main 20a1933 도 exit 0 · 0건이라 새 오류는 0 이다. M1 의 "146건"은 그쪽 로컬 환경 차이로 보이며, 여기서는 재현되지 않았다.
- 망가뜨리기(scratch · 매번 `git checkout -- apps/anchor/src` 로 되돌림) `node --test apps/anchor/tests`:
  - ① addItem 이 currencyCode 를 상태에 안 적음 → exit 0 · pass 28 · fail 0
  - ② getVariantPriceCurrency 대신 null → exit 0 · pass 28
  - ③ metadata.slice 에 null 전달 → exit 0 · pass 28
  - ④ 정확한 금액 `total.toString()` 로 되돌림 → exit 0 · pass 28
  - ⑤ 결제 화면 통화 undefined → exit 0 · pass 28
- `node scratchpad/e2e/runner.mjs`(store 실행 시나리오) → 위 2·3·4 값
- `gh pr review 597 --approve` → exit 1 (본인 PR) · `gh pr review 597 --comment -F review.md` → exit 0
- 로그: /private/tmp/claude-501/s/796411069081/scratchpad/ (anchor-test.log · pnpm-test.log · tc-pr.log · tc-base.log · mut-*.log · e2e/ · review.md)

## nit 5 (머지 막지 않음)
1. 새 시험이 인자 개수만 세서, 통화를 실제로 흘리는지 못 잡는다(망가뜨린 5/5 생존). 후속으로 행동 시험이 필요하다: store 를 만들어 addItem 후 unit_price 가 10,493 인지 본다.
2. 복원 장바구니에서 "정확한 금액"을 누르면 영수증의 받은 돈이 서버 total 보다 최대 0.5 작다(결제는 끝남). M1 이 이미 후속으로 잡은 storage currencyCode 일과 함께 고치면 된다.
3. PR 호출처 표에 `cart-items/index.tsx:35`(getSubtotal)가 빠졌다.
4. (원래 있던 것) 주문 단위 % 할인 `orderDiscountAmount` 는 통화를 몰라서 IDR 합계에 소수가 남는다(31,479 −15% → 할인 4,721.85).
5. `soldDiscountPerUnit` 의 뺄셈에 부동소수 잡음이 남지만, 2자리로 반올림해 표시하므로 화면 영향은 없다.

## 이연 순증감
- 이번에 끝낸 미룬 것: 0
- 새로 미룬 것: 2 (nit 1 store 행동 시험 · nit 4 주문 단위 할인 통화). nit 2 는 M1 이 이미 미룬 storage currencyCode 와 같은 일이라 새로 세지 않았다.
- 순증감 = 2 − 0 = **+2**

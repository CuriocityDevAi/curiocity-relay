PR #163 · 화면 24 · 액션 73 · unmapped 111 · 재실행 diff 0 ✓ · 가드 ✓

## 커밋

`078f63e86` feat(sim-action-map): R-α2 — 액션 지도 데이터 모델 + 생성기 (M1-1203-P)

## PR

https://github.com/CuriocityDevAi/curiocity-relay/pull/163

브랜치: `feat/sim-action-map-data`

## 생성기 실행 로그 (마지막 2회)

```
화면: 24 · 액션: 73 · unmapped: 111 · 재실행 diff: 0
→ sim/apps/meros-pos-cd/build/action-map.json
화면: 24 · 액션: 73 · unmapped: 111 · 재실행 diff: 0
→ sim/apps/meros-pos-cd/build/action-map.json
```

## 테스트 결과

```
node --test scripts/__tests__/test-action-map-schema.mjs
# tests 14
# pass 14
# fail 0
```

## 화면·액션 번호 표 (전체 · Kyu 이름 확인용)

| 번호 | 화면 id | 화면 이름 | 액션 수 |
|---|---|---|---|
| 1 | pos.initial | INITIAL SCREEN | 3 |
| 2 | pos.sell | SELL | 7 |
| 3 | pos.cart | CART | 6 (3.3 group: children 2개 포함 8) |
| 4 | pos.checkout | CHECKOUT | 5 |
| 5 | pos.tender.cash | CASH PAYMENT | 5 |
| 6 | pos.tender.qris | QRIS PAYMENT | 7 |
| 7 | pos.tender.split | SPLIT TENDER | 3 |
| 8 | pos.success | PAYMENT SUCCESSFUL | 3 |
| 9 | pos.orders | ORDERS | 4 |
| 10 | pos.order_detail | ORDER DETAIL | 3 |
| 11 | pos.settings | SETTINGS | 4 |
| C1 | cd.welcome | WELCOME | 0 |
| C2 | cd.order_list | ORDER LIST | 1 |
| C3 | cd.keypad | ENTER PHONE | 13 |
| C4 | cd.first_visit | FIRST VISIT CONFIRM | 2 |
| C5 | cd.confirm | CONFIRM PHONE | 2 |
| C6 | cd.qris_full | QRIS QR (full screen) | 1 |
| C7 | cd.payment_complete | PAYMENT COMPLETE | 0 |
| C8 | cd.earned | POINTS EARNED | 0 |
| C9 | cd.skipped | SKIPPED | 1 |
| C10 | cd.failed | PAYMENT FAILED | 0 |
| C11 | cd.thankyou | THANK YOU | 0 |
| C12 | cd.receipt_full | RECEIPT (full) | 1 |
| C13 | cd.receipt_mini | RECEIPT (mini) | 0 |

**합계: POS 11화면 · CD 13화면 = 24화면 · 액션 73개 (그룹 children 포함 카운트)**

## 앞 세 화면 Kyu 예시 대조

| REQ 예시 | 구현 | 일치 |
|---|---|---|
| 1 INITIAL SCREEN | pos.initial / number='1' / name='INITIAL SCREEN' | ✓ |
| 1.1 Choose Sell | pos.initial.sell / tab / goes_to=pos.sell | ✓ |
| 1.2 Choose Orders | pos.initial.orders / tab / goes_to=pos.orders | ✓ |
| 1.3 Settings | pos.initial.settings / tab / goes_to=pos.settings | ✓ |
| 2 SELL | pos.sell / number='2' / 7액션 | ✓ |
| 2.1 Add product | pos.sell.add_product / select / testids=[product-list] | ✓ |
| 3 CART | pos.cart / number='3' / 6액션 | ✓ |
| 3.3 Adjust product order | pos.cart.adjust / group / children: 2 | ✓ |
| 3.3.1 Adjust product count | pos.cart.adjust.count / stepper | ✓ |
| 3.3.2 Add additional product | pos.cart.adjust.add_more / button | ✓ |

## CI 가드 항목

| 가드 | 결과 |
|---|---|
| 스키마 검증 (깊이>3) | PASS |
| 중복 번호 | PASS |
| 중복 id | PASS |
| goes_to 미존재 | PASS |
| unmapped count ≤ 200 (R-α2 threshold) | PASS (111) |
| 재실행 diff 0 | PASS |

## unmapped 비고

111개 unmapped = names/*.json 중 yaml에 미선언 testid.
대부분 display-only testid (checkout-title, receipt-logo-block 등).
R-α3에서 모두 선언 → threshold 0으로 조임 예정.

## 기술 선택

1. js-yaml 미사용 — inline YAML 파서 작성 (CI npm install 불필요)
2. 멱등성: 동일 소스 두 번 생성 normalized 비교 · diff>0 → exit 1
3. build JSON 경로: sim/apps/meros-pos-cd/build/action-map.json (코어 셸 읽는 경로 · A4 유지)

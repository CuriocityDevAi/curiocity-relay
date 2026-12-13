판정: 완료 — fork PR #357 (머지 대기 · CI 초록). 단, **relay 재생기를 같이 고치기 전에는 설계심이 이 커밋을 가져가면 안 된다**(아래 결론 3).

https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/357 · 브랜치 `M3-1213-H` · 커밋 `506856c`

## 쉬운 말 결론
1. 손님 찾기 · 손님 추가 · 장바구니의 손님 표시에 이름표를 달았다. 이름이 같은 손님이 둘이어도 기계가 정확히 그 줄을 누른다.
2. 화면은 안 바뀌었다. 고치기 전과 후의 사진 3쌍에서 다른 점(픽셀)이 0개다.
3. 지금 재생기(relay #268)는 "이름표가 없는 줄"만 시험 손님으로 알아본다. 이 PR 만 먼저 설계심에 들어가면 손님 찾기 길의 승인이 "재생 불가"로 거절된다. 잘못된 초록은 아니지만 길이 막힌다(코드를 읽고 안 것 · 실행은 안 해 봄).

## 단 testid

기존 규칙(먼저 확인): 고정 자리는 `화면-자리` 꼴(`cart-pay`, `add-customer-phone-numpad`). 목록의 줄은 `자리_<id>` 꼴(`order-row_<id>`, `tender-row_<id>`)이 많고, `자리-<id>` 꼴(`cart-item-<id>`, `chip-active-<id>`)도 섞여 있다. 줄은 `_` 쪽을 따랐다.

| 자리 | testid |
|---|---|
| 장바구니 Add Customer 버튼 | `cart-customer-add` |
| 장바구니에 붙은 손님(누르면 바꾸기) | `cart-customer-attached` |
| 누가 붙었는지 | `cart-customer_<손님 id>` |
| 붙은 손님 이름 | `cart-customer-name` |
| 붙은 손님 이메일 또는 가린 번호 | `cart-customer-contact` |
| 손님 떼기 | `cart-customer-remove` |
| 찾기 칸 | `customer-lookup-search` |
| 찾기 화면 닫기 | `customer-lookup-close` |
| 손님 줄 | `customer-row_<손님 id>` |
| 줄 안 이름 | `customer-row-name_<손님 id>` |
| 줄 안 가린 번호 | `customer-row-phone_<손님 id>` |
| 줄 오른쪽 글자(이메일, 없으면 가린 번호) | `customer-row-contact_<손님 id>` |
| Select Customer | `customer-lookup-select` |
| Add New Customer | `customer-lookup-add-new` |
| 추가 화면 이메일 / 이름 / 성 | `add-customer-email` / `add-customer-first-name` / `add-customer-last-name` |
| 추가 화면 숫자판 | `add-customer-phone-numpad` (전부터 있음) |
| 추가 화면 저장 / 닫기 | `add-customer-save` / `add-customer-close` |

- "번호 숫자판 열기" 버튼은 없다. 숫자판이 늘 펼쳐져 있다.
- 친 번호가 그대로 보이는 칸에는 일부러 달지 않았다. 달면 기록기가 그 글자를 읽어 갈 자리가 생긴다.
- 빈 장바구니에는 손님 칸이 아예 없다. 상품을 담은 뒤에 `cart-customer-add` 가 보인다.

## 번호가 안 들어감 확인
- testid 에는 손님 id 만 들어간다. 손님 줄에는 접근성 라벨이 없다.
- 새 e2e 가 화면의 모든 testid · 접근성 라벨에 번호가 없는지, 콘솔 로그에 번호 전체가 없는지 검사한다(통과).
- **전부터 있던 것 · 안 고침**: 장바구니의 번호 가리기는 인도네시아 번호(+62)만 가린다(`lib/phone-id.ts` `maskE164`). 이메일이 없고 다른 나라 번호인 손님은 번호가 통째로 보인다. 고치면 화면이 바뀌어 범위 밖이다. 이제 `cart-customer-contact` 로 읽히므로 정답 값에 넣지 않는 편이 안전하다.

## 전 / 후 스샷 (커밋에 들어 있음)
| 화면 | 파일 | 다른 픽셀 |
|---|---|---|
| 손님 찾기 | `e2e/screenshots/M3-1213-H-lookup-before-after.png` | 0 / 967,600 |
| 손님 추가 | `e2e/screenshots/M3-1213-H-add-before-after.png` | 0 / 967,600 |
| 장바구니에 붙은 손님 | `e2e/screenshots/M3-1213-H-cart-before-after.png` | 0 / 967,600 |

## 실측
| 명령 | 결과 |
|---|---|
| `npm run check:pr` | 종료 0 · PASS 5 / FAIL 0 · 단위 1477 passed |
| 새 e2e 2개 + 고친 flow 10 3개 | 5 passed |
| `node scripts/run-all.mjs assertions` | 종료 1 · 47/48. `m0-1103-c` 는 이 맥에 ImageMagick 이 없어 실패. CI 에서는 통과 |
| 전체 `e2e/flows` (로컬) | 184 passed · **78 failed** · 4 skipped |
| CI #357 | playwright · e2e case 1(실서버) · lint · unit · flow-tests · assertions 통과 |

**78건은 이 PR 탓이 아니다.** 실패한 시험을 고치기 전 빌드로 다시 돌렸다.
- 74건: 고치기 전 빌드에서도 똑같이 실패.
- QRIS 너비 2건: 처음엔 고치기 전 빌드에서 통과했지만, 다시 돌리니 거기서도 실패.
- hand-over 2건: 다시 돌리니 이 PR 빌드에서 통과.

**새로 안 것**: CI 는 `e2e/flows` 를 돌리지 않는다(CI 의 `playwright` 는 `scripts/*-playwright.mjs` 만 돌린다). 그래서 이 78건이 초록 뒤에 숨어 있고, 이번 새 e2e 도 CI 에서는 돌지 않는다. "실패는 실패로"라는 목적과 맞닿은 구멍이라 따로 일감이 필요하다.

## 재생기(relay)에 필요한 변경 — 고치지 않음
기준은 #268 브랜치 `M3-1213-G`.

1. `sim/core/replay/material.mjs` `scrubStep` 의 `pick`: 조건이 `!out.testid` 라 이름표 달린 줄은 시험 손님으로 안 친다. `customer-row_` 로 시작하는 testid + 시험 손님 이름이면 `pick` 이 되게. **이것이 먼저여야 한다.**
2. `sim/core/replay/select.mjs` `adaptScript`: 팝업 안에서 이름으로 누르던 것(`getByText(이름).first()`)을 `customer-row_<id>` 로.
   - 주의: `scripts/sim-replay-reset.mjs` 가 길마다 시험 손님을 지우고 다시 만들어 **id 가 매번 바뀐다.** 기록된 id 를 그대로 쓰면 못 찾는다. 새로 만든 손님의 id 를 받아 바꿔 끼워야 한다.
3. 같은 이유로 `material.mjs` `waitsFor` 가 적는 "다음에 누를 것"의 `customer-row_<옛 id>`, 정답 값의 `cart-customer_<옛 id>` 도 바꿔 끼워야 한다.
4. `sim/apps/meros-pos-cd/sim.config.json` `private_inputs.slots`(phone): 안내 글 `Search customers...`(`labels` · `lookup_labels`) 대신 `fields` 에 `customer-lookup-search`. `isLookup` 은 지금 안내 글만 보므로 testid 로도 알아보게(예: `lookup_fields`). 안내 글이 그대로라 이 항목은 급하지 않다.
5. 정답 값에 `cart-customer-attached` 와 `cart-customer-name` 을 넣는다 → "손님이 주문에 붙었는지"(L3 의 남은 구멍)를 확인할 수 있다.
6. 시험 걸음의 글자 찾기를 testid 로: `scripts/__tests__/sim-replay/walks.mjs` 54~57줄 · `scripts/__tests__/sim-replay-material/material.e2e.spec.mjs` 71~74줄.
   - `Add Customer` → `cart-customer-add`
   - `Search customers...` → `customer-lookup-search`
   - 손님 이름 → `customer-row_<id>`
   - `Select Customer` → `customer-lookup-select`
7. `scripts/__tests__/sim-replay-app.test.mjs` 23~26줄: "testid 가 없는 손님 찾기 칸" 시험을 새 testid 기준으로.

## 고른 것
- 선택지: 장바구니 손님 표시를 (A) 고정 이름만 · (B) id 든 이름만 · (C) 둘 다.
- 채택: C.
- 이유: "붙었는지"는 고정 이름으로, "누가 붙었는지"는 id 로 봐야 한다. 이름이 같은 손님은 글자로 구별이 안 된다.

파일 범위: 일감이 장바구니 머리와 닫기 버튼을 요구해 `components/cart/CartPanel.tsx` · 공용 `SearchInput` · `Dialog` 도 손댔다. 공용 둘에는 안 주면 전과 같은 선택 속성만 더했다. 건드리지 말라는 파일은 안 건드렸다. `CartPanel` 에 원래 있던 타입 오류(`estimatedItemSize`)가 check:pr 을 막아, 이유를 적은 `@ts-expect-error` 한 줄을 달았다(실행은 그대로).

## 미검증
- iPad 실기기 · iOS 시뮬레이터(웹 빌드로만 확인)
- 설계심 재생기를 이 커밋으로 실제로 돌리기. 위 "재생 불가"는 코드를 읽고 내린 판단이다
- 주문 칩에서 들어오는 손님 연결 길(`orderId` 가 있는 찾기 화면). 같은 화면이지만 e2e 로 걷지는 않았다

## 남은 정리
`~/projects/pos-m3` 작업 폴더에 시험이 다시 찍은 옛 스샷 등 114개가 커밋 안 된 채 남아 있다(소스 변경은 없음). 되돌리는 명령이 안전 검사에 막혀 그대로 두었다. 이 폴더에서 다음 일을 시작하기 전에 사람이 되돌리면 된다. PR 에는 안 들어갔다.

## 이연 순증감
0 = 새로 미룬 것 2(재생기를 새 testid 로 바꾸기 · `e2e/flows` 의 CI 공백과 실패 78건) − 끝낸 것 2(M3-1213-G 의 fork 항목 1 · 2)

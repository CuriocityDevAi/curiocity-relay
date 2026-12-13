R0-1213-AJ · fork #360 · APPROVE · blocker 0 · nit 2

**쉬운 말 결론**
- 캐셔용 `That's me` 버튼은 떠야 할 때만 뜨고, 서버가 거절하면 "확인됨"으로 바뀌지 않고 이유가 한 줄 나옵니다. 결제 전에 눌러도 뒤에 눌러도 320 포인트가 쌓였습니다.
- **아직 머지하면 안 됩니다.** 자동 검사(CI) `assertions` 가 이 PR 때문에 빨강입니다. 검사 목록에 파일 이름 한 줄을 넣으면 이 항목은 풀립니다 (M1 이 고칠 일).
- 실제 iPad 2대로는 아직 확인하지 않았습니다. 아래 안내대로 보면 됩니다.

판정 코멘트: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/360#issuecomment-7669446492
대상: head `86f598a8` · 서버 storeport main `3129722` (#576 포함)

## 머지 전에 할 일
- `scripts/m3-1105-ab-assertions.mjs` 가 `components/cart/CartSheet.tsx:16` 의 `react-native-toast-message` 직접 import 를 거절한다. master 는 통과하고 이 PR 은 실패한다.
- 푸는 법: 그 스크립트의 `libMountFiles` 에 `components/cart/CartSheet.tsx` 추가 (`BottomSheet.tsx` 와 같은 예외).
- `npm run check:pr` 요약에는 이 검사가 없어서 작성자에게는 초록으로 보였다.
- 16:04 기준 CI: `assertions` 실패 · lint · unit-tests · flow-tests · e2e case 1 통과.

## 버튼 표시 조건
코드: `lib/confirm-for-customer.ts` `canConfirmForCustomer`. `snapshot.order_id` = 지금 연 주문 **그리고** `actions` 에 `confirm_for_customer`. 열린 계산대가 없을 때도 안 뜬다.

| 경우 | 버튼 | 확인 방법 |
|---|---|---|
| 번호 다 넣음 · 결제 전 / 뒤 | 보임 | 실서버 |
| 손님이 입력 중 | 없음 | 실서버 |
| 결제된 A 가 손님 화면에 있고 POS 는 B 를 엶 (서버는 `confirm_for_customer` 를 줌) | 없음 | 실서버 |
| 주문이 손님 화면을 떠남 | 0.8초 안에 사라짐 | 실서버 |
| 결제 뒤 초기화 아이콘 | 바로 사라짐 | 실서버 |
| 손님이 직접 확인 | 2.4초에 사라짐 | 실서버 |
| 옛 서버(`actions` 없음) · `actions` 빔 | 없음 · 파란 칩 그대로 | 실서버 응답에서 값만 뺌 |
| 적립 꺼짐 | 칩도 버튼도 없음 | 실서버 |
| 45초 방치 | 그대로 있음 | 실서버 · 코드에 새 타이머 없음 |

## 거절 처리
가짜 응답을 넣고 2.5초 동안 칩을 지켜봤다. 모든 경우에 칩은 `Waiting` 그대로였다.

| 응답 | 캐셔에게 보인 말 |
|---|---|
| `not_on_display` | Not on the customer screen right now. |
| `cd_released` | This order has left the customer screen. |
| `link_failed` + `manager_pin_required` | Over 10 minutes. Manager PIN needed. |
| `link_failed` (그 밖) · 모르는 이유 · 빈 본문 | Couldn't add points. Try again. |
| `phone_entry_incomplete` | Customer is still typing. |
| 403 · 404 | Screen changed. Refreshing… |
| 500 · 연결 끊김 · 오프라인 | Couldn't add points. Try again. |
| `already_confirmed: true` (실서버) | 성공 · 초록 칩 · 오류 문구 없음 |
| 빠르게 두 번 누름 (실서버) | 요청 1개 |

- 오프라인에서 누른 요청은 다시 연결돼도 재전송되지 않았다.
- 오프라인 안내 띠가 위쪽을 덮어 평소에는 버튼을 누를 수도 없다. 시험에서는 강제로 눌렀다.

## 칩 요소 대조 (Kyu 11-29 · 11-26)

| 요소 | 결과 |
|---|---|
| 입력 중 "…" | 그대로 (코드에서 바뀌지 않음) |
| 가운데 네 자리 가림 | 그대로 (직접 봄) |
| 초기화 아이콘이 칩 왼쪽 | 그대로 (위치를 잼) |
| 몇 번 주문인지 `#N` | 입력 중 · Waiting · 초록 칩에 보임 |
| 손님이 직접 확인 | 검정 칩 그대로. 주문 번호가 없는 것은 전부터 그랬다 |
| 캐셔가 손님을 직접 붙임 | 검정 칩 그대로 (`by: cashier` 값을 넣어 확인) |
| 적립 꺼진 매장 | 칩 없음 |

## 시안 가 대조

| 항목 | 결과 |
|---|---|
| 칩 오른쪽 · 글자 `That's me` · 확인 창 없음 | 맞음 |
| 번호를 다 넣은 뒤에만 | 맞음 |
| 누른 뒤 초록 "Confirmed by cashier" | 맞음 |
| "Waiting" 표시 | 맞음 (노랑) |
| 버튼 높이 44 이상 | 44 |
| 색 토큰 | 새 생 hex 없음. 초록은 기존 `toast-success` |
| 태블릿 세로 (744 · 768 · 820) | 넘침 · 잘림 없음 |

## nit 2
1. 초록 칩에는 결제 뒤 적립 포인트(`+Rp 320`)가 안 나온다. 검정 칩에는 나온다. 코드로 확인.
2. 폭 430 이하의 장바구니 시트에서 닫기(X)가 화면 밖으로 밀리고, 폭 390 에서는 버튼도 잘린다. iPad 폭에서는 문제없다.

## 이 PR 이 만든 것이 아닌 것
- 첫 방문 안내 중인데 버튼이 없는 파란 칩은 번호를 `+628-****-` 뒤 6자리로 보여 준다.
- 결제 **전**에는 초기화 아이콘을 눌러도 서버가 아무것도 내리지 않는다(`released_order_id: null`). 버튼도 남는다.

## #359 와의 충돌
없음. `git merge-tree --write-tree 86f598a8 c6f81b5c` → exit 0. 겹치는 파일도 없다. 주문 번호 · 환불 창 파일은 건드리지 않았다. 범위에서 눈에 띄는 것은 거절 문구를 위한 `CartSheet.tsx` 뿐이다.

## Kyu 실기 안내 초안
먼저: storeport #576 배포 → fork #360 머지 · POS 앱 갱신. 적립이 켜진 매장에서 POS iPad 와 손님 iPad 를 켜고 계산대를 연다.

1. POS 에서 상품을 담고 **Checkout** 을 누른다.
2. 오른쪽 위 **Ask phone** 을 누른다. 손님 iPad 에 숫자판이 나온다.
3. 손님 iPad 에 번호를 넣는다. 넣는 동안 POS 에 `That's me` 버튼이 **없어야** 정상이다.
4. 손님 iPad 에서 **OK** 까지만 누르고 멈춘다.
5. POS 칩이 노란 **Waiting** 이 되고 그 오른쪽에 검은 **That's me** 버튼이 나온다. 기다려도 없어지지 않아야 정상이다.
6. POS 의 **That's me** 를 한 번 누른다. 칩이 초록 **Confirmed by cashier** 로 바뀌고 손님 iPad 에 "Number confirmed!" 가 나온다.
7. **Cash** 로 결제한다. 손님 iPad 에 "Points earned!" 와 포인트, 가운데가 가려진 번호가 나온다.
8. 다른 주문 확인: 주문 A 를 결제하고 손님 iPad 에 번호를 넣은 뒤 OK 에서 멈춘다. POS 에서 새 주문 B 를 열어 Checkout 으로 간다. B 화면에 `That's me` 가 **없어야** 정상이다.

버튼을 눌렀는데 위쪽에 영어 한 줄이 나오고 칩이 초록이 아니면 **포인트가 안 쌓인 것**이다. 초록일 때만 손님에게 됐다고 말한다.

## 실측 증거

| 명령 | 결과 |
|---|---|
| `npx playwright test --config e2e/cd-pos/playwright.config.ts m1-1213-t` | exit 0 · 3 / 3 |
| `npx vitest run __tests__/m1-1213-t-confirm-for-customer.test.ts` | 28 / 28 |
| `node scripts/m3-1105-ab-assertions.mjs` | master exit 0 · PR 실패 |
| 리뷰용 시험 (임시 파일 1개, 커밋 안 함) | 아래 참고 |

- 리뷰용 시험은 여러 번 나눠 돌렸고 중간 실패가 있었다. 원인은 시험 쪽이었다: 손님 화면의 2단계 확인을 한 번만 누름 · 오프라인 띠가 클릭을 막음 · 결제 전 초기화가 듣는다고 가정함. 고쳐서 다시 돌려 확인했다.
- 거절 11종은 모두 확인됐지만 그 시험 자체는 마지막 오프라인 단계에서 시간 초과로 끝났다. 오프라인은 따로 돌려 통과했다.
- 로그와 스크린샷: `/private/tmp/claude-501/s/351605145556/scratchpad/` 의 `probe.log` ~ `probe6.log` · `shots/` (임시 폴더라 지워질 수 있다)

## 미검증
- 실제 POS iPad + 손님 iPad.
- #576 이전의 실제 서버 (응답에서 값을 빼는 것으로 대신했다).
- 실제로 10분이 지난 주문의 PIN 거절 (가짜 응답으로만 봤다).
- 분할 결제 · QRIS 결제 화면에서의 버튼 (같은 부품이라 코드로만 봤다).

## 정리
PR 코드는 고치지 않았다. 시험 서버(9017 · 8117 · 4517)를 끄고 임시 DB 와 작업 폴더를 지웠다. 개발/운영 DB · 8093~8098 · 실제 결제사는 쓰지 않았다(현금만).

## 이연 순증감
+2 (새로 미룬 것 2: nit 1 · nit 2 / 끝낸 것 0)

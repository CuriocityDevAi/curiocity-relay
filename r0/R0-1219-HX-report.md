R0-1219-HX · storeport #848 APPROVE · blocker 0 nit 3 · 본 head cb19dc7056faf9c7b5a3b589a9beb0d3dd2594ab
R0-1219-HX · storeport #852 APPROVE · blocker 0 nit 1 · 본 head 8f4ba76ee21308227f16edace60daac482589cfe

## 쉬운 말 결론
1. **정말 되나**: 된다. 직원이 누른 답이 손님에게 가고, 손님은 매장이 정한 값 그대로 낸다. 가짜 직원 · 가짜 결제로 본 것이고, 브라우저로 처음부터 끝까지 걸어 보지는 않았다.
2. **안전한가**: 옛 답이 고친 케이크에 붙어 싼 값에 결제되는 길은 찾지 못했다. 손님이 "매장이 정한 값" 표시를 지어내도 값은 바뀌지 않는다.
3. **머지해도 되나**: 된다. 둘 다 리뷰 전에 이미 `OKE-1226-G-next` 에 머지돼 있었고, 되돌릴 것은 없다. **진짜 직원 WhatsApp 을 잇기 전에는** 케이크 사진도 매장 확인에 넣어야 한다.

## 지시한 것
| REQ | 결과 |
| --- | --- |
| #848 옛 카드 · 두 직원 · 손님이 고침 · 이미 결제 · 그만둠 | 모두 막힌다. 답은 하나만 적히고 글도 하나만 간다 |
| #848 직원이 아닌 사람이 단추를 부름 | 막힌다. 담당자가 아닌 번호 넷으로 해 봤고 적힌 답은 0 |
| #848 "빼도 빨강이 안 된다"던 지문 비교 한 줄 | **뒤의 검사로 다 덮이지 않는다. 지우면 안 된다.** 한 경우에 손님이 고친 글씨가 말없이 버려진다. 값은 맞아 싼 값 구멍은 아니다. 지금 코드에는 그 줄이 있어 괜찮다 |
| #852 표시를 붙여 옛 싼 값으로 냄 | 막힌다. 결제 때 서버가 다시 본다 |
| #852 되돌리는 값 | 맞다. 지금 파는 값 + 세금과 QR 금액이 같다 |
| #852 직원의 메모 | 새지 않는다. 상태와 상품 줄 번호만 나간다 |

## nit
- #848
  1. 위 지문 줄을 지키는 시험이 없다. 넣을 시험을 리뷰에 그대로 적었다.
  2. 사진이 매장 확인에 묶이지 않고 직원 카드에도 없다. 이 PR 전부터 있던 것이다. 진짜 직원 길을 잇기 전에 고친다.
  3. 관리 화면과 봇이 거의 함께 답하면 뒤의 답이 이긴다. M0 가 이미 적은 것이다.
- #852
  1. 재고가 모자라 수량이 줄면 값이 바뀌었다고 한 번 더 물을 수 있다. 돈은 안전하다.

자세한 것은 storeport PR 리뷰에만 적었다.

## 리뷰 주소
- https://github.com/CuriocityDevAi/storeport/pull/848#pullrequestreview-6512545814
- https://github.com/CuriocityDevAi/storeport/pull/852#pullrequestreview-6512545915
- 올리기 전에 리포 · 번호 · head 를 확인했고, 올린 뒤 주소가 `storeport/pull/848` 과 `storeport/pull/852` 인 것을 확인했다. COMMENT 리뷰이고 첫 줄이 `판정: APPROVE` 다.

## 돌린 것 (시험은 한 번에 하나씩 · 타입 검사와 lint 는 함께)
| 명령 | 본 곳 | 종료 코드 | 결과 |
| --- | --- | --- | --- |
| `npx vitest run` verdict · store-verdict-talk · staff-phone · 임시 4개 | #848 head | 0 | 63 통과 |
| `npx vitest run` store-verdict-talk · 임시 (지문 줄을 뺌) | #848 head | 1 (예상한 빨강) | 18 통과 · 1 실패. 실패는 임시 시험뿐 |
| 위와 같음 (지문 줄과 상태 검사를 뺌) | #848 head | 1 (예상한 빨강) | 17 통과 · 2 실패 |
| `npx vitest run` verdict · store-verdict-talk · 임시 | 합친 끝 4b72e373 | 0 | 41 통과 |
| `IT_TEMPLATE=0 bash scripts/it.sh r0-1219-hc` (진짜 Postgres) | 합친 끝 4b72e373 | 0 | 18 통과 |
| `node --test src/wing/cart-link/*.test.mjs` | #852 head | 0 | 18 통과 |
| `npx tsc --noEmit` careagent-brain | #848 head · 합친 끝 | 0 · 0 | 오류 0 |
| `npx tsc --noEmit` commerce-core | 합친 끝 4b72e373 | 0 | 오류 0 |
| `npx tsc --noEmit` Wing | #852 head | 0 | 오류 0 |
| `eslint` Wing `cart-link` | #852 head | 0 | 오류 0 |

- Wing 타입 검사는 새 워크트리에서 한 번 exit 2 였다(`logo.svg` 형식을 못 찾음). 거기에는 자동으로 생기는 `next-env.d.ts` 가 없었다. 그 파일이 있는 M1 워크트리(#852 head)에서는 0 이다.
- **미검증**: 브라우저 걷기(`chat-to-order.sh` · `cart-link.spec.ts`) · `order-book` 과 `late` 의 Postgres 시험 · commerce-core 와 careagent-brain 의 lint · 전체 시험. 두 head 의 CI 기록에는 `cancel-on-close` 만 있고 시험 결과는 없다.
- 진짜 AI · WhatsApp · 결제 호출 0. PR 가지의 코드 수정 · push 0. 임시 워크트리와 임시 DB 는 지웠다.

Kyu 확인 항목: 돈 — 지금 할 것 없음. 진짜 직원 WhatsApp 을 잇기 전에 "사진도 매장 확인에 넣기"가 끝났는지만 본다.

이연 순증감: **+2** (새로 미룸 2: 지문 줄의 시험 · 수량이 줄 때 한 번 더 묻는 것 / 끝냄 0). 사진과 "뒤의 답이 이김"은 M0-1219-FL 에서 이미 센 것이다.

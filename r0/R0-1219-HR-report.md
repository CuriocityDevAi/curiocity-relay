R0-1219-HR · storeport #838 APPROVE · blocker 0 nit 4 · 본 head 0d057a7db0726e2890277ce35aaeab56636e9c99

**쉬운 말 결론**
1. 정말 됩니다. 같은 주문을 두 번 낼 수 있던 좁은 길 셋이 모두 막혔습니다. 고치기 전 코드에서는 시험이 빨강이고, 고친 뒤에는 초록입니다.
2. 안전합니다. 진짜 DB 에서 겹쳐 불러 봐도 두 번 낼 길, 멀쩡한 손님이 새로 막히는 길, 다른 손님과 섞이는 길은 찾지 못했습니다.
3. #838 은 #835 다음에 머지해도 됩니다. 다만 묶음 G 를 main 에 올리기 전에 전부터 실패하는 시험 하나(`m1-1219-o-wing-order`)를 고쳐야 합니다.

**Kyu 확인 항목:** 돈. 진짜 Xendit 의 취소 · 상태 답은 아직 확인하지 못했습니다.

- PR 리뷰: https://github.com/CuriocityDevAi/storeport/pull/838#pullrequestreview-6511464533
- 올리기 전과 뒤에 `CuriocityDevAi/storeport` #838 이 맞는지 확인했습니다. 같은 계정이라 COMMENT 리뷰이고, 본문 첫 줄이 `판정: APPROVE` 입니다.

## [REQ] 별 결과
1. **셋이 막혔나:** 바탕(`9d37f554`)의 코드에 이 PR 의 시험을 얹으면 진짜 DB 시험 3개와 두뇌 시험 6개가 빨강입니다. #838 에서는 모두 초록입니다.
2. **멀쩡한 손님 · 섞임:** 임시 시험 5개(겹쳐 부르기, 두 손님, QR 두 개, Xendit 무응답, 동시에 쓰기)가 모두 통과했습니다. 임시 시험은 커밋하지 않고 지웠습니다.
3. **묶음 G(`c7c83d7c`):** #838 이 그대로 들어 있습니다. 새 예외 셋 가운데 `cart-photo.ts` 와 `remind.ts` 는 commerce core 의 문만 부릅니다. `custom.ts` 는 스스로 바깥을 부르지 않습니다. 길 하나 시험은 36/36 이고, 예외 셋을 빼면 그 세 파일로 빨강입니다.

## nit (자세한 것은 PR 리뷰에)
1. `m1-1219-o-wing-order` 시험 1개를 새 결제 주소에 맞게 고치기. 묶음을 main 에 올리기 전에 필요합니다.
2. 새 링크를 주지 않을 때 손님에게 하는 말을 경우에 따라 나누기
3. 결제 상태를 읽는 법을 이미 있는 함수와 맞추기(한 줄)
4. 묶음의 새 문 둘은 아직 두뇌의 켜는 코드에 이어져 있지 않음. 이을 때 commerce core 주소를 써야 합니다.

## 돌린 것
시험은 하나씩 돌렸습니다.

| 명령 | 종료 코드 | 결과 |
|---|---|---|
| `bash scripts/it.sh m0-1219-fg-close` | 0 | 10 통과 |
| 같은 시험의 새 3개, 바탕 코드 | 1 (기대한 빨강) | 3 실패 |
| 임시 시험 | 0 | 5 통과 |
| `it.sh m0-1219-ex-care-agent-cart` | 0 | 15 통과 |
| `it.sh r0-1219-hc-store-check` | 0 | 12 통과 |
| `it.sh m0-1219-i-pickup-hold` | 0 | 41 통과 |
| `it.sh m1-1219-k-cart-payment` | 0 | 11 통과 |
| `it.sh m1-1219-o-wing-order` | 1 | 44 통과 · 1 실패(PR 본문에 적힌 것) |
| `vitest run tests/order-talk.test.ts` | 0 | 106 통과 |
| 같은 시험, 바탕 코드 | 1 (기대한 빨강) | 6 실패 · 100 통과 |
| `vitest run order pickup paid cart hear` | 0 | 8개 파일 406 통과 |
| `tsc --noEmit` (commerce-core · 두뇌) | 0 · 0 | 오류 0 |
| `node --test scripts/one-road.test.mjs` (묶음 G) | 종료 코드는 따로 안 적음 | 36 통과 · 0 실패 |

**미검증:** 진짜 Xendit 의 답, 브라우저 걷기(`chat-to-order.sh`), lint, 두뇌와 commerce-core 단위 시험 전체, 묶음 G 의 DB 시험, 전체 CI(이 PR 에는 걸리지 않음). `m1-1219-o-wing-order` 가 바탕에서도 실패하는지는 직접 돌리지 않았습니다. 이 PR 은 그 시험과 막는 코드를 건드리지 않습니다.

진짜 AI · WhatsApp · 결제 호출 0. 코드 수정 · push 0. 내가 만든 워크트리 둘은 지웠습니다.

이연 순증감: 새로 미룬 것 3(nit 2 · 3 · 4) − 끝낸 것 0 = **+3**. nit 1 은 M0-1219-FI 가 이미 센 것입니다.

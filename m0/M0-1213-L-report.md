M0-1213-L · 고침 완료 · 재리뷰 필요 · fork #355 새 head `84a7a64` · #356 새 head `bf883d6` · 둘 다 머지 안 함 · CI `playwright` 는 리포트를 쓸 때 대기 중

**쉬운 말 결론**
1. Void 하거나 남은 상품을 모두 반품해도 **"서랍에서 줄 현금" 화면이 Done 을 누를 때까지 남습니다.** 실제 로컬 서버(새/옛)에 붙여 확인했습니다.
2. **현금이 든 주문의 "Full order" 환불이 이제 됩니다.** 현금만 · 현금+QR · 현금+카드가 모두 막혀 있었고, POS 만 고쳐서 풀었습니다(서버 변경 없음).
3. **QR 만 낸 주문의 "Full order" 환불은 지금 POS(master)에서도 됩니다.** Kyu 의 실제 돈 확인 절차는 막혀 있지 않습니다.

- #355: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/355
- #356: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/356

## Kyu에게 물을 것
없음. 오케가 할 일: #355 재리뷰 발부. 배포 순서는 그대로입니다(#355 → 태블릿에 새 앱 → storeport #568).

## 사라지던 5칸 전 / 후
결제는 현금 20,000 + 나머지 44,000 (현금만은 64,000)입니다. "전"은 리뷰받은 #355(`78e5f3c`), "새 서버"는 #568 `a7f3bd0`, "옛 서버"는 main `863d7f6` 입니다.

| 행동 | 줄 현금 | 전 · 새 서버 | 후 · 새 서버 | 전 · 옛 서버 | 후 · 옛 서버 |
|---|---|---|---|---|---|
| 현금+카드 Void | 20,000 | 0.2초 뒤 사라짐 | 남음 · `give IDR 20,000 in cash.` | 0.2초 뒤 사라짐, 말 없음 | 남음 · 표에 Cash 20,000 |
| 현금+QR 2개 한 번에 반품 | 20,000 | 화면이 잡히지도 않음 | 남음 · 20,000 | 0.2초 뒤 사라짐 | 남음 · 표에 Cash 20,000 |
| 현금+카드 2개 한 번에 반품 | 20,000 | 0.2초 뒤 사라짐 | 남음 · 20,000 | 서버가 400 거절 | 서버가 400 거절 (같음) |
| 현금만 2개 한 번에 반품 | 64,000 | 화면이 잡히지도 않음 | 남음 · 64,000 | 0.2초 뒤 사라짐 | 남음 · 64,000 |
| 현금+QR 두 번째 반품 | 0 | 표가 0.2초 뒤 사라짐 | 표 남음 · 서랍 문구 없음 | 0.1초 뒤 사라짐 | 표 남음 · 서랍 문구 없음 |

- Done 을 누르면 같은 내용이 토스트로 한 번 더 나옵니다. 옛 서버의 현금+카드 Void 는 `Order voided · IDR 64,000 refunded` 이고, 지금 POS 문구에서 `(mixed)` 만 빠집니다.
- 결과 화면은 바깥을 눌러도 닫히지 않습니다.

스샷
- 새 서버 · 현금+카드 Void: `/Users/kyu.lee/curiocity-live/pos-wts/run-M0-1213-L/shots/pos-after-srv-new-V-cash-card-void.png`
- 옛 서버 · 같은 행동: `/Users/kyu.lee/curiocity-live/pos-wts/run-M0-1213-L/shots/pos-after-srv-old-V-cash-card-void.png`

## Full order 환불: 되는 주문 / 막히는 주문
새 서버와 옛 서버에서 결과가 같았습니다. QR 은 모의 Xendit 입니다.

| 주문 | master (지금 POS) | 수정 뒤 |
|---|---|---|
| 현금만 | **막힘** · PIN 창 안 뜸 (400 `manager_pin required`) | 됨 · 64,000 안내 |
| 현금+QR | **막힘** · 같음 | 됨 · 20,000 안내 |
| 현금+카드 | **막힘** · 같음 | 됨 · 20,000 안내 |
| **QR 만** | **됨** · PIN 창 → 환불 완료 | 됨 |
| 카드만 | 됨 (PIN 없이 승인번호) | 됨 |
| 카드+QR | 됨 (PIN 없이 승인번호) | 됨 |
| 카드만 · `Cash` 로 돌려주기 | 막힘 · 같은 400 | **여전히 막힘** · PIN 창까지는 가지만 서버가 거절 (아래 기존 문제 3) |

옛 서버에서 현금+QR · 현금+카드는 금액 대신 `Give only the cash part. See CASH on the receipt.` 가 나옵니다.

### 고른 방법
- 선택지: A) PIN 을 받은 뒤 미리보기 · B) 미리보기 없이 환불하고 결과 화면에서 분배를 보여 주기.
- 채택: A.
- 이유: 포인트가 모자란 손님은 돌려줄 돈이 줄어드는데, B 는 캐셔가 그 금액을 확인하기 전에 돈이 나갑니다. A 도 누르는 횟수는 늘지 않고, 금액 표를 확인한 뒤 PIN 을 다시 묻지 않습니다.

### 서버가 미리보기에 PIN 을 요구하는 것: 의도로 보임
- PIN 검사는 2026-11-11(#207)에 들어왔고, 미리보기(#345, 11-17)는 그 **뒤**에 놓였습니다: `refund/route.ts:252` PIN 검사 → `:350` 미리보기.
- 서버 시험도 미리보기에 PIN 을 넣어 부릅니다(`net-refund-preview-small.spec.ts`). 다만 "미리보기에도 PIN 이 필요하다"고 글로 적은 곳은 찾지 못했습니다.
- POS 쪽(#190, 11-17)이 PIN 없이 불렀습니다. 그래서 11-17 부터 막힌 것으로 보입니다(코드 기록 기준).
- **부작용**: 현금이 든 전액 환불 1건에 서버의 PIN 사용 기록이 미리보기 · 환불로 한 줄씩 남아, 전보다 한 줄 많아집니다(코드로 확인, 기록을 직접 세지는 않음).

## 고친 nit (3개 모두)
1. 옛 서버 문구: `give only the cash part.` → `Give only the cash part. See CASH on the receipt.`
2. `RefundRetrySheet` 문구 끝에 `in cash.` 를 붙였습니다.
3. 응답을 못 받았을 때(끊김 · 5xx): `Refund not confirmed` + `It may have gone through. Open the order again to check.` 가 뜨고 시트가 닫힙니다. 서버가 거절했을 때(4xx)만 `No money was returned` 를 씁니다.

같이 고친 것: PIN 마지막 숫자를 두 번 눌러도 전액 환불 요청은 한 번만 갑니다(실제 서버에서 확인).

## #356 을 새 #355 위로 옮김
- 충돌은 `VoidRefundSheet.tsx` 2곳이었고 양쪽을 모두 살렸습니다. #356 이 더하고 뺀 줄은 옮기기 전과 같습니다.
- 단위 시험(#355 · #356 파일) 32 통과. 화면 시험 16 통과(띠 · Check & confirm 포함).
- 위 5칸을 #356 빌드 + 새 서버로 다시 돌려 모두 Done 까지 남는 것을 확인했습니다. 실제 서버에서 띠가 뜬 상태의 결과 화면은 못 봤습니다(서버 #566 이 들어 있지 않음).

## 기존 문제 2 · 3: 원인만 (고치지 않음 · storeport)
파일은 `apps/commerce-core/src/api/admin/pos/orders/[id]/` 아래, 줄 번호는 main `863d7f6` 기준입니다.
- **2. 현금+카드 Void 영수증이 `IDR 0`**: `void/route.ts:577` 과 `:588`. 결제가 둘 이상인데 POS 가 금액을 안 보내면 0 을 적습니다. POS 는 `lib/refund-rules.ts:210` 에서 금액 없이 보냅니다.
- **3. 카드 주문 전액 환불에서 `Cash` 거절**: `refund/route.ts:306~317`. 현금으로 낸 결제만 찾기 때문에 카드 주문에서는 짝이 없어 400 입니다. POS 는 `lib/refund-rules.ts:102` 에서 이 선택지를 보여 줍니다.

## 새로 찾은 것 (고치지 않음)
1. **나눠 낸 주문의 1개 반품 영수증이 수단을 틀리게 적습니다.** 현금 20,000 + QR 12,000 을 돌려줬는데 영수증에는 `QRIS IDR -32,000` 만 있습니다(새 서버에서 봄, 옛 서버는 안 봄). 끊긴 뒤 주문을 다시 연 캐셔가 영수증만 보면 현금을 안 줄 수 있습니다. 같은 화면의 Payments 표에는 QR 이 -12,000 으로 맞게 나옵니다. 스샷: `/Users/kyu.lee/curiocity-live/pos-wts/run-M0-1213-L/shots/pos-after-srv-new-E-cut.png`
2. **전액 환불의 현금 안내는 결과 화면이 아니라 잠깐 뜨는 토스트입니다.** 서버 응답에 분배 표가 없어서입니다. 바로 뒤 영수증의 `CASH` 줄로 금액은 볼 수 있습니다.
3. 위에 적은 PIN 사용 기록 한 줄 증가.

## Kyu 실기 안내
**A. QR 만 낸 주문 (지금 앱으로도 가능 · 실제 돈)**
1. 싼 상품 1개를 담고 **QRIS** 로 결제합니다.
2. 아래 **Orders** 에서 그 주문을 엽니다.
3. **Refund** 를 누릅니다. (**Void** 는 QR 주문에서 막혀 있습니다.)
4. **Full order** 가 골라진 그대로 두고 아래 **Refund** 를 누릅니다.
5. 매니저 PIN 4자리를 누릅니다.
6. `Refunded` 가 뜨고 영수증에 **REFUND** 가 보이면 POS 쪽은 정상입니다. 돈이 돌아왔는지는 결제한 앱에서 확인합니다.
7. `Refund failed` 나 `Refund not confirmed` 가 뜨면 **다시 누르지 말고** 알려 주세요.

**B. 현금이 섞인 주문 (#355 가 든 새 앱을 깐 뒤)**
1. **Settings** 맨 아래 `Build …` 번호가 오케가 알려 준 번호와 같은지 봅니다.
2. 같은 상품 2개를 담고, 분할 결제로 **현금 일부** + 나머지 **QRIS** 로 냅니다.
3. 주문에서 **Refund** → **Select items** → **2개 모두** → **Refund** → PIN.
4. **Refund complete** 화면이 **Done 을 누를 때까지 남아 있으면** 정상입니다. **Cash** 줄에 적힌 만큼만 현금을 줍니다.
5. 같은 주문을 하나 더 만들어 **Full order** 로 환불합니다. PIN 창이 뜨고 `Refunded` 가 나오면 정상입니다.

## 실측
| 명령 | 결과 |
|---|---|
| `playwright test cash-out.spec` · 리뷰받은 코드 (blocker 시험만 넣었을 때) | exit 1 · 2 실패 / 5 통과 |
| 같은 시험 · 리뷰받은 코드 (전체 시험) | exit 1 · 6 실패 / 3 통과 |
| 같은 시험 · 고친 뒤 | exit 0 · 9 통과 |
| `vitest run __tests__/m0-1213-j-cash-out.test.ts` | 21 통과 |
| 실제 서버 연결 · 고친 뒤 × 새/옛 서버 | 둘 다 exit 0 · 12건씩 |
| 실제 서버 연결 · master × 새/옛 서버 (Full order) | 둘 다 exit 0 · 7건씩 |
| 실제 서버 연결 · 리뷰받은 #355 × 새/옛 서버 | 둘 다 exit 0 · 5건 / 12건 |
| 실제 서버 연결 · #356 × 새 서버 | exit 0 · 5건 |
| #356 `playwright test cash-out.spec qris-refund-resolve.spec` | exit 0 · 16 통과 |
| #355 `npm run check:pr` | exit 1 · PASS 4 / FAIL 1 · 단위 1,493 통과 / 5 실패 |

- 실제 서버 시험은 화면을 **기록만** 합니다. "exit 0"은 끝까지 돌았다는 뜻이고, 맞는지는 기록을 위 표와 직접 대조했습니다.
- 단위 5 실패는 `m1-1127-m-receipt-lines-sync` 로, 작업 폴더 옆에 `../storeport` 가 없어서입니다. 같은 커밋의 #355 CI `unit-tests` 는 통과했습니다.
- 기존 화면 시험 중 환불 관련 2건(`04-order-void-refund` V1, `10-m1-1117-g` ③)이 실패하는데, master 에서도 똑같이 실패합니다.
- CI (09:25): #355 는 `playwright` 대기 · `heavy-cloud` 건너뜀 · 나머지 통과. #356 은 `playwright` · `unit-tests` 대기.
- 로그 · 스샷 · 시험 파일: `/Users/kyu.lee/curiocity-live/pos-wts/run-M0-1213-L/`. 시험 DB · 서버 · 임시 worktree 는 지웠습니다.

## 미검증
- 실제 태블릿, 실제 Xendit, 실제 카드 단말기.
- 포인트가 모자란 전액 환불을 실제 서버에 붙인 화면(모의 응답으로만 확인).
- `RefundRetrySheet` 의 `in cash.` 문구를 화면에서 본 것(문구만 바꿈).
- #356 과 서버 #566 을 이은 것.

## 이연 순증감
**+1** = 새로 미룸 3 (위 "새로 찾은 것") − 끝냄 2 (전액 환불 막힘 · 끊김 문구). 기존 문제 2 · 3 은 전부터 미뤄진 것이라 세지 않았습니다.

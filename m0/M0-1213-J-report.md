M0-1213-J · 고침 완료 · POS fork PR #355 (새로 엶) · storeport #568 새 head `a7f3bd0` · 둘 다 머지 안 함 · **#355 를 먼저 배포**

**쉬운 말 결론**
1. 반품 · Void · 환불 뒤 POS 가 이제 **서랍에서 줄 현금만** 안내합니다. 현금 20,000 + 카드 44,000 주문을 Void 하면 "64,000"이 아니라 "20,000 in cash"가 나오고, 줄 현금이 없으면 서랍 문구도 없습니다.
2. 고치다가 더 큰 문제를 찾아 같이 고쳤습니다. **매니저 PIN 을 넣고 반품하면 끝났는데도 처음 입력 화면이 다시 떴습니다.** 안내가 전혀 없어서 캐셔가 실패한 줄 알고 한 번 더 누를 수 있었습니다.
3. 현금을 두 번 나눠 낸 주문(20,000 + 44,000)의 전액 환불은 20,000 만 환불로 적혔는데, 이제 64,000 이 모두 적힙니다.

- POS: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/355 (head `78e5f3c`)
- 서버: https://github.com/CuriocityDevAi/storeport/pull/568 (main 을 합쳤고 #567 이 들어 있음)

## Kyu에게 물을 것
없음.

## 배포 순서
1. **POS #355 를 머지하고 태블릿에 새 앱을 깝니다.** 옛 서버와도 동작합니다.
2. 태블릿이 새 앱인지 확인합니다.
3. **그다음 storeport #568 을 머지합니다.** 순서가 바뀌면 옛 POS 가 64,000 을 주라고 안내합니다.

새 앱을 까는 방법은 **오케/Kyu 확인이 필요합니다.** 리포 문서(`docs/runbooks/android-apk-install.md`)에는 매장 태블릿은 `preview` APK 를 새로 빌드해 설치한다고 되어 있습니다. 머지만으로 태블릿이 바뀌는지는 확인하지 못했습니다.

## POS 문구 전 / 후
결제는 현금 20,000 + 나머지 44,000, 반품 1개는 32,000 입니다. "전"은 옛 POS 가 #568 서버와 만났을 때이고 코드로 확인한 값입니다. 금액 문구는 모두 `Open the cash drawer and give …` 로 시작합니다.

| 행동 | 줘야 할 현금 | 전 | 후 · 새 서버 | 후 · 옛 서버 |
|---|---|---|---|---|
| 현금+QR · 첫 반품 | 20,000 | `IDR 32,000` | `IDR 20,000 in cash.` | 문구 없음 (분배 표는 보임) |
| 현금+QR · 두 번째 반품 | 0 | 문구 없음 | 문구 없음 | 문구 없음 |
| 현금+카드 · 반품 | 20,000 | `IDR 32,000` | `IDR 20,000 in cash.` | 옛 서버가 400 거절 (전과 같음) |
| 현금+카드 · Void | 20,000 | `IDR 64,000`, 분배 표 없음 | `IDR 20,000 in cash.` + 분배 표 | 문구 없음 + 분배 표 |
| 현금+QR · 현금+카드 전액 환불 | 20,000 | `IDR 64,000` | `IDR 20,000 in cash.` | `only the cash part.` |
| 현금만 · 전액 | 64,000 | `IDR 64,000` | `IDR 64,000 in cash.` | `IDR 64,000 in cash.` |
| 현금+QR 반품 중 QR 실패(500) | 20,000 | 현금을 주라는 말 없음 | `IDR 20,000 in cash.` + QRIS `failed` | 왼쪽과 같음 |

- 반품 두 줄의 "전"은 PIN 화면 버그 때문에 실제로는 보이지 않았을 문구입니다.
- 마지막 줄을 옛 서버에서 만나면 안내는 맞지만, 옛 서버는 그 20,000 을 서랍 기록에 적지 않습니다. #568 이 나가면 적힙니다.

스샷 (모의 응답이라 뒤쪽 영수증은 예시입니다):
- 반품: `/Users/kyu.lee/curiocity-live/pos-wts/M0-1213-J/e2e/screenshots/m0-1213-j-return.png`
- Void: `/Users/kyu.lee/curiocity-live/pos-wts/M0-1213-J/e2e/screenshots/m0-1213-j-void.png`

## 500 응답 본문: POS 에서 읽을 수 없음
- Medusa SDK 2.10.2 의 오류에는 `status` 와 `message` 만 있고 본문은 버려집니다. 그래서 500 응답의 `cash_out_amount` 는 POS 까지 오지 않습니다.
- 대신 서버의 일부 실패 문구를 확인한 뒤 `/refund-status` 를 불러, 방금 저장된 기록에서 환불된 현금을 읽습니다. 다른 500 오류에서는 현금 안내가 나오지 않습니다.
- `/refund-status` 도 실패하면 금액 없이 `Open the order again to see what is left to refund` 만 보입니다.

## 리뷰 nit 1 전 / 후 (현금 20,000 + 44,000 · 전액 환불)
| | 전 | 후 |
|---|---|---|
| 환불로 적힌 돈 · 서랍 기록 | 20,000 | 64,000 |
| `cash_out_amount` | 없음 | 64,000 |

1개 반품 뒤 전액 환불은 32,000 → 32,000 으로 전과 같습니다. 포인트 차감이 있는 환불에서 현금 결제가 둘이면 차감이 잘못 계산될 자리도 같이 막았습니다(100,000 − 800 = 99,200 시험).

## 고른 방법
1. Void 분배 표
   - 선택지: A) 모든 Void · B) 현금이 섞인 분할 결제만.
   - 채택: B.
   - 이유: 한 가지로만 냈으면 총액과 줄 현금이 같아, 표는 누를 단계만 늘립니다.
2. 현금 2번 환불
   - 선택지: A) POS 가 결제마다 보내기 · B) 서버가 금액 없는 `cash` 하나를 현금 전부로 보기.
   - 채택: B.
   - 이유: 옛 POS 에서도 바로 고쳐집니다.

문구 계산은 새 파일 `lib/cash-out.ts` 에 뒀습니다. 화면 파일은 단위 시험에서 불러올 수 없어서입니다.

## 실측 증거
| 명령 | 결과 |
|---|---|
| fork `npx vitest run __tests__/m0-1213-j-cash-out.test.ts` | 16 통과 (6가지 × 새/옛 서버, 500) |
| fork `playwright test cash-out.spec` · PIN 화면 버그를 고치기 전 | exit 1 · 4 실패 / 2 통과 |
| 같은 시험 · 고친 뒤 | exit 0 · 6 통과 |
| fork `npm run check:pr` | exit 1 · PASS 4 / FAIL 1 · 단위 1,488 통과 / 5 실패 |
| storeport `it.sh m0-1213-i` · 고치기 전 | exit 1 · 8 실패 / 28 통과 |
| 같은 시험 · 고친 뒤 | exit 0 · 36 통과 |
| `it.sh net-refund-preview-small` | exit 0 · 4 통과 |
| `m2-1212-l`(#565) · `m0-1212-i-refund-recover`(포인트 회수) | exit 0 · 47 · 30 통과 |
| `refund-retry-qris` · `void-refund-restock` · `refund-qris-tender` | exit 0 · 7 · 6 · 4 통과 |
| `partial-refund-anytime` · `refund-receipt-kind` · `refund-decision-bc` | exit 0 · 3 · 4 · 3 통과 |
| storeport `pnpm run check:pr` | exit 0 · PASS 5 / FAIL 0 (단위 1,066 통과) |

fork 의 단위 5 실패는 이번 변경과 무관합니다. `m1-1127-m-receipt-lines-sync` 가 작업 폴더 옆의 `../storeport` 를 찾는데 제 폴더 옆에는 없습니다. 같은 시험이 `pos-m0` 폴더와 CI `unit-tests` 에서는 통과했습니다.

로그: `/private/tmp/claude-501/s/849404680064/scratchpad/` (임시 폴더라 지워질 수 있음)

## Kyu 실기 안내 (#355 와 #568 이 모두 배포된 뒤)
1. POS 에서 계산대를 연 상태로, 같은 상품 2개를 담습니다.
2. 분할 결제(Split payment)로 **현금 20,000** 을 먼저 내고, 나머지는 **QRIS** 로 냅니다.
3. 주문 상세에서 **Refund** → **Select items** 를 누르고 상품 **1개**만 고릅니다.
4. 아래 **Refund** 버튼을 누르고 매니저 PIN 4자리를 넣습니다.
5. **Refund complete** 화면이 뜨면 정상입니다. 처음 입력 화면이 다시 뜨면 옛 앱이니, 다시 누르지 말고 멈추세요.
6. 그 화면에서 **Distribution** 의 **Cash** 금액과 `give IDR … in cash.` 금액이 **같으면** 성공입니다. 맨 위 **Refunded** 는 총액이라 더 큰 것이 맞습니다. (상품 1개가 20,000 보다 싸면 전부 현금으로 나가서 두 숫자가 같습니다.)
7. **Done** 을 누르고 적힌 만큼만 현금을 줍니다.

## 미검증
- 실제 태블릿, 실제 Xendit. POS 화면은 웹 빌드에 모의 응답으로, 서버는 시험 DB 로 따로 확인했고 둘을 실제로 이어 보지는 않았습니다.
- 리포트를 쓸 때 CI 대기 중: fork `lint` · `assertions`, storeport `heavy-mac-pos` · `heavy-mac-cd`. 먼저 끝난 나머지는 초록입니다.
- 현금+카드 전액 환불의 POS 화면(같은 계산이지만 화면 시험은 현금+QR 로만 함).
- #566 과 이번 추가분을 합친 코드.

## 새로 찾아 미룬 것
1. **POS 가 서버 오류의 자세한 내용을 못 읽습니다.** 위 SDK 문제 때문에 PIN 남은 횟수 · 잠금 시각, QR 환불 거절 때의 **Refund in cash** 버튼, 금액이 바뀌었다는 안내가 나오지 않을 것입니다. 코드로만 확인했고, SDK 를 만드는 자리를 고쳐야 해서 범위 밖입니다. 별도 발부를 권합니다.
2. **카드나 QR 을 두 번 나눠 낸 주문의 전액 환불은 여전히 첫 결제만 환불합니다.** nit 1 과 같은 모양이고 코드로만 확인했습니다. 카드는 결제마다 승인번호가 필요해 같은 방법으로 고칠 수 없습니다.

## 이연 순증감
**0** = 새로 미룸 2 − 끝냄 2 (POS 안내 문구 · 리뷰 nit 1)

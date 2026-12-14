M1-1214-P · fork #363 · POS 가 교대 없는 현금 환불의 까닭을 보임 · 마감 화면에 돌려준 건수 · 금액 · 화면 시험 12/12

## 쉬운 말 결론
1. 열린 교대 없이 현금을 돌려주려다 막히면, 캐셔가 까닭("Open a shift first …")과 **[Open shift]** 단추를 본다. 누르면 이미 있던 교대 여는 창이 뜬다. 교대를 연 뒤에는 주문을 다시 열어 Void · 환불을 누르면 된다.
2. 마감 화면과 마감 결과에 **이 교대에서 돌려준 건수 · 금액**이 현금 · 카드 · QR 별로 보인다. 카드 단말기 정산과 맞춰 볼 수 있다.
3. 이번에 새로 깨진 시험은 없다. 실제 iPad 와 실제 서버에서는 아직 눌러 보지 않았다.

상태: PR https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/363 열림(`f9a767a`) · 머지 안 함 · CI 는 08:35 기준 `playwright` 만 대기 중, 나머지는 통과. **머지 전에 `playwright` 를 봐야 한다.**

## Kyu 가 볼 것
새 글자:

| 자리 | 글자 | 뜻 |
|---|---|---|
| 막힌 창 | Open a shift first · cash refunds are paid from an open drawer | 먼저 교대를 여세요 · 현금 환불은 열린 서랍에서 나갑니다 (서버 글자 그대로) |
| 막힌 창 단추 | Open shift | 교대 열기 |
| 단추를 눌렀는데 이미 열려 있음 | A shift is already open / Try again. If it still fails, open a shift at the store that took this order. | 교대가 이미 열려 있음 / 다시 해 보고, 그래도 안 되면 이 주문을 받은 매장에서 교대를 여세요 |
| 단추를 눌렀는데 확인 못 함 | Could not check the shift / Check the connection and try again. | 교대를 확인하지 못함 / 연결을 보고 다시 하세요 |
| 마감 화면 · 마감 결과 | Refunds this shift · Rp 192.000 · 3 orders | 이 교대에서 돌려준 돈 · 금액 · 주문 수 |
| 〃 | Cash / Card / QRIS · Rp 84.000 · 2 orders | 수단별 금액 · 주문 수 |
| 마감 화면의 기대 현금 식 | … − pickups **− cash refunds** | 현금 환불은 이미 뺀 값이라는 표시 (숫자는 그대로) |

사진(iPad 가로 1180×820 · PR 안 `e2e/screenshots/`):
- 막힌 창 `m1-1214-p-blocked-1180w.png`
- 마감 화면 `m1-1214-p-close-1180w.png`
- 더한 것: 교대 여는 창 `m1-1214-p-open-shift-1180w.png` · 마감 결과 `m1-1214-p-z-result-1180w.png`

알아 둘 것:
- 나눠 낸 주문은 수단마다 1건으로 세므로 수단별 건수의 합이 전체 건수보다 클 수 있다.
- 0건이면 0 으로 보인다. 옛 서버 · 옛 마감 기록이거나 서버가 집계에 실패하면 줄 자체가 안 보인다.
- 마감 영수증(종이)에는 찍지 않는다. 찍을지는 Kyu 가 정할 것.

## 한 일
- `VoidRefundSheet.tsx`: Void · 품목 반품 · 전액 환불이 이 까닭으로 막히면 까닭과 단추를 보인다. 다른 까닭의 거절은 전과 같다.
- `close.tsx` · `z-result.tsx`: 새 부품 `ShiftRefundsSummary` 를 같이 쓴다. 색은 디자인 토큰만 썼다.
- `register-session.ts` · `lib/cash-out.ts` · `lib/shift-refunds.ts`: 응답 읽기.
- **시험이 잡은 문제 하나를 고쳤다**: 교대 여는 창이 주문 창 뒤에 깔려 눌리지 않았다. 주문 창을 닫고 띄우게 바꿨다.

## 고른 것
1. 교대 여는 창: 주문 창 안에 새로 띄우기 / 주문을 닫고 이미 있는 창 띄우기 → **뒤의 것**. 새로 만들지 않고, 창 두 개가 겹치지 않는다. 대신 주문을 다시 열어야 한다.
2. 단추를 누르면 바로 닫기 / 서버에 먼저 묻기 → **먼저 묻기**. 다른 계산대가 이미 열었으면 주문 창을 닫지 않는다.
3. 거절 알아보기: 코드 / 글자 → **글자**. POS 의 통신 부품이 서버의 코드를 버린다. 서버가 "Open a shift first" 로 시작하는 글자를 바꾸면 옛 안내로 돌아간다.

## 시험
| 명령 | 종료 코드 | 결과 |
|---|---|---|
| `npx playwright test m1-1214-p` (아래 묶음 안에서) | – | 새 화면 시험 12/12 |
| `npx playwright test m1-1214-p 04-order M0-1213-J M0-1213-K m3-1214-f 10-m1-1117-g spec-guard m3-1129-g m0-1213-t` | 1 | 66 통과 · 6 빨강 |
| master `9984d8c` 빌드에서 `04-order 10-m1-1117-g spec-guard` | 1 | 13 통과 · **같은 6개 빨강** |
| `node scripts/m3-1105-q` · `m1-1105-u` · `m1-1105-p` `-playwright.mjs` (마감 흐름) | 0 · 0 · 0 | 25/25 · 17/17 · 16/16 |
| `npx vitest run __tests__/m1-1214-p*` | 기록 안 함 | 새 단위 시험 11/11 |
| `npm run check:pr` | 0 | PASS 5 · FAIL 0 (단위 1,581 통과) |
| `node scripts/run-all.mjs assertions` | 1 | 47/48 · 1개는 이 컴퓨터에 ImageMagick 이 없어서. CI 의 assertions 는 통과 |

- 빨강 6개: 알려진 `04 V1` 말고도 `10-m1-1117-g ③` 과 `spec-guard` 4개(SELL-TAB-LABEL · SELL-PRODUCT-SHEET-IMG · CHECKOUT-ORDER-CHIP · ORDER-LINK-CUSTOMER)가 master 에서도 빨강이다. 고치지 않았다.
- 로그는 이 컴퓨터의 임시 폴더(`$TMPDIR` 의 `e2e-all.log` · `e2e-master.log` · `pr.log`)에만 있어 지워질 수 있다.
- 서버 응답은 모두 흉내다. Xendit · DB 에 닿지 않았다.

## 미검증
- iPad 실기. 특히 주문 창이 닫히고 교대 여는 창이 뜨는 순간(웹 빌드에서만 봄).
- 실제 서버 #589 와 붙여서 눌러 보기. 응답 모양은 서버 코드를 읽고 맞췄다.
- 매장이 둘 이상일 때.
- CI `playwright` 결과.

## 이연 순증감
0 (새로 미룸 2: 마감 영수증(종이)에 찍기 · master 에서도 빨강인 시험 5개 고치기 / 끝낸 미룸 2: POS 거절 까닭 글자 · POS 마감 화면의 환불 표시)

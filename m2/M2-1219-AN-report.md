M2-1219-AN · storeport #657 CHANGES · blocker 1 nit 5 · 범용 5항 통과 0/해당 없음 5 (빠짐 0) · 본 head 3e568dbe1d6572054597037beb10f231446092ee

## 쉬운 말 결론
1. 손님이 주문을 취소하는 것은 된다. 결제한 폰에서는 요약 → 확인 한 번 → 취소로 끝나고, 환불은 "아직 안 됨, 매장이 연락"이라고 나온다.
2. 남의 주문은 새지 않고, 마감 뒤에 실제로 취소된 주문도 없다. 다만 **결제하지 않은 다른 기기에서는 마감이 지나도 취소 단추가 보이고 눌린다**(누르면 서버가 거절). 발부문의 blocker 항목이라 CHANGES 로 판정했다.
3. 아직 머지하면 안 된다. 이 단추를 고치거나 오케가 넘기기로 정해야 하고, #648 이 먼저 머지되어야 한다.

**Kyu 가 볼 화면**: Wing 손님 취소 화면 (`/id/order/cancel`)

리뷰: https://github.com/CuriocityDevAi/storeport/pull/657#pullrequestreview-6429492752 (올리기 전후로 리포와 번호 확인 · COMMENT 리뷰 · 본문 첫 줄 `판정: CHANGES`)

## 오케가 정할 것
고치려면 서버(#648)에 "세 값을 확인하고, 취소는 하지 않은 채 요약과 마감 여부를 주는 길"이 필요하다. 이 PR 의 파일 범위 밖이다.
- **가(권장)**: 그 길을 만드는 일감을 낸다. 다른 기기에서 매장 · 픽업 시간 · 합계가 안 보이는 빈 곳도 같이 없어진다.
- **나**: 서버가 거절하므로 지금은 받아들이고 다음 일감으로 넘긴다. 나머지 blocker 항목은 모두 통과했다.

## 걸어 본 것 (폰 폭 390)
| 확인 | 결과 |
| --- | --- |
| 맞는 값 · 마감 전 | 취소됨. 확인 단추를 두 번 눌러도 요청 1번 |
| 틀린 전화 / 없는 번호(2가지) | 화면 글 · 서버 상태 · 답 본문이 모두 같음 |
| 결제한 기기에서 옆 번호를 넣음 | 남의 요약 안 나옴 |
| 6번 틀림 | "Terlalu banyak percobaan" |
| 마감 뒤 · 결제한 기기 | 취소 단추 0개 · WhatsApp 단추 |
| 마감 뒤 · 다른 기기 | **취소 단추 1개** · 두 번 눌러야 마감 안내 · 주문은 그대로 |
| 화면을 열어 둔 채 마감이 지남 | 서버가 거절하고 마감 안내 |
| 취소 뒤 글 | "belum diproses"(아직 안 됨) · WhatsApp 단추는 꼬리에만 |
| 영어 · 360px | 글 다 나옴 · 가로 넘침 없음 |

마감 뒤는 시험 DB 의 픽업 날짜를 내일로 당겨서 봤다.

사진: `/Users/kyu.lee/.hub-runner/sim-walk/wing/M2-1219-AN/` 의 `A2-done.png`(취소됨) · `D-wrong.png`(틀림) · `E-too-many.png`(여러 번 틀림) · `C1-own-late.png`(마감 뒤) · `C2-other-before.png`(blocker 화면)

## 처음 보는 손님이 막힐 곳
1. **취소 코드를 모른다.** 완료 화면과 영수증에 코드도 링크도 아직 없어서, 다른 기기에서는 매장에 물어야 한다.
2. **"tidak bisa dikembalikan" 이 "돈을 못 돌려받는다"로도 읽힌다.** "tidak bisa diaktifkan lagi" 가 낫다. "Tidak jadi" 도 "Jangan batalkan" 이 분명하다.
3. **취소한 뒤 환불이 언제 되는지 모른다.** 매장이 연락한다고만 하고, 본문에 WhatsApp 단추가 없다.

## Nit
1. 주문 번호를 소문자로 적으면 요약은 나오는데 취소는 "맞지 않는다"고 하고 틀린 시도로 센다.
2. 취소한 뒤 화면을 다시 열면 취소된 주문이 살아 있는 것처럼 취소 단추가 나온다.
3. "tidak bisa dikembalikan" 글.
4. 취소된 화면 본문에 WhatsApp 단추 없음.
5. "Tidak jadi" 글.

## 친 명령
| 명령 | 결과 |
| --- | --- |
| `pnpm test` (apps/wing) | exit 0 · 41 passed |
| `playwright test cancel qris shell walk cart-link checkout --workers 4` | exit 1 · 77 passed · 3 failed |
| `playwright test checkout -g "창 두 개"` 2번 다시 | 1번째: 창 두 개 8건 중 6 통과 · 2 실패 / 2번째: 7 통과 · 1 실패 |
| 리뷰용 걷기 (직접 씀) | exit 0 · 6 passed · 추가 사진용 1 passed |
| `SIM_UP_PORT=18496 SIM_CHANNEL=off node scripts/sim-up.mjs wing on` | 떴음 · 주문부터 취소까지 됨 |
| 같은 것 `wing off` | 남은 프로세스 0 · 포트 0 |

- 실패 3건에 취소 시험은 없다. 2건은 `shell.spec.ts` 가 #642 로 없어진 우편번호 칸을 찾는 것으로, M1 이 이미 적었다.
- 나머지 1건은 `checkout.spec.ts` "창 두 개"다. QR 금액이 15초 안에 안 나왔다. 다시 돌릴 때마다 실패하는 시험이 달랐고, 네 시험 모두 두 화면 크기에서 한 번 이상 통과했다. 컴퓨터가 붐빈 탓으로 보지만 main 과 견주지는 않았다. 이 PR 은 결제 · QR 파일을 바꾸지 않는다.
- `ds wing on` 에는 가지를 고르는 인자가 없다. 임시 워크트리에서 설정의 `ref` 와 포트만 바꿔 켰고 커밋하지 않았다. 표의 걷기는 대부분 README 의 시험 서버(새 DB)에서 했다.
- 진짜 결제 · 메시지 · LLM 호출 0. 결제한 기기의 취소 걷기에서 브라우저의 바깥 호출도 0.
- 시험 서버 · 시험 DB · 워크트리 2개를 치웠다. 코드 수정과 push 는 없다.

## 미검증
- POS 통합 시험: CI 의 `heavy-mac-pos` 는 아직 줄에 서 있다. #648 에서는 실패했다.
- 진짜 폰 · Tailscale 주소 · 배포된 서버.

## 이연 순증감: +5 (새로 미룸 5 − 끝냄 0)
새로 미룬 것은 위 nit 5개다. blocker 는 미룬 것으로 세지 않았다.

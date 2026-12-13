M1-1214-K · fork #362 · APPROVE · blocker 0 · nit 2

**쉬운 말 결론**
1. QR 환불이 나중에 실패한 주문에만 POS 목록과 상세에 빨간 "QRIS refund failed" 가 붙습니다. 현금 · 카드 환불, Void, 환불 안 한 주문에는 안 붙습니다.
2. 옛 서버처럼 값이 없거나 엉뚱한 값이 와도 화면이 깨지지 않습니다. 보여 주기만 하고 새 단추나 돈이 움직이는 동작은 없습니다.
3. 머지해도 됩니다. 실제 Xendit 알림과 실제 iPad 로는 아직 못 봤습니다.

- 판정 코멘트: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/362#issuecomment-7681331669 (같은 GitHub 계정이라 정식 Approve 대신 코멘트)
- 대상: PR head `4a84ccb` · 비교 master `4a10991` · 서버 #585 `681ea12`
- 코드 수정 · 커밋 · 머지 없음

## 값별 화면 (직접 돌림 · 서버 응답은 흉내)

| 검색 목록의 `qris_refund_failed` | 기본 목록 · 상세의 metadata 기록 | 목록 칩 | 상세 띠 |
|---|---|---|---|
| `true` | 기록 1건 | 있음 | 있음 |
| `false` | `[]` | 없음 | 없음 |
| 칸 없음(옛 서버) | 칸 없음 | 없음 | 없음 |
| `null` | `null` | 없음 | 없음 |
| `"true"` | `"x"` | 없음 | 없음 |
| `1` · `{}` | `5` · `{a:1}` | 없음 | 없음 |
| `true` | 배열 안에 깨진 값이 섞임 | 있음 | 있음 (안 깨짐) |
| 현금 환불 · 카드 환불 · Void · 환불 안 함 | 기록 없음 | 없음 | 없음 |

- 처음에 기록이 없다가 서버에 생긴 뒤 목록을 다시 열면 붙습니다. 새 브라우저(다른 계산대 흉내)에서도 같은 줄에만 붙습니다.
- 서버는 Xendit 환불 기록이 있는 항목에만 이 기록을 남기고, Void 기록은 그 대상이 아닙니다(코드로 확인).

## 글자 표

| 어디 | POS (#362) | Admin (#585) | 같은가 |
|---|---|---|---|
| 목록 칩 · 상세 제목 | QRIS refund failed | QRIS refund failed | 같음 |
| 상세 설명 | This order is recorded as refunded, but Xendit later said the refund failed. The customer may not have the money. Check the Xendit dashboard before paying them back. | 같은 문장 | 같음 |
| 환불 번호 | Refund ID … | Refund ID … | 같음 |
| 금액 | IDR 20,000 | Rp 20.000 | 모양만 다름 (POS 의 다른 환불 띠와 맞춤) |
| 시각 | Dec 14, 10:05 AM | 브라우저 기본 모양 | 모양만 다름 |

색은 `danger` · `danger-soft` 토큰만 씁니다. 가로 1180 · 1024 에서 글자가 잘리지 않습니다(긴 환불 번호 · 실패 코드는 줄이 바뀜).

## nit 2 (머지 막지 않음)
1. 기록의 시각이 날짜가 아니면 "Invalid Date", 환불 번호가 객체면 "[object Object]" 로 보입니다. 지금 서버는 정상 값만 쓰므로 실제로 나올 일은 거의 없습니다.
2. `qris_refund_failed` 가 `null` · 글자인 경우의 단위 시험이 없습니다. 동작은 맞습니다.

## 기존 빨강 1개
맞습니다. `04-order-void-refund` V1 은 master 와 PR 에서 같은 줄 · 같은 원인(`grand_total` 없음)으로 빨강입니다.

## ci-summary 상태
전부 초록(`heavy-cloud` 는 건너뜀) · 커밋 `4a84ccb` = PR head. 단, CI 의 `playwright` 칸은 `e2e/flows` 를 돌리지 않습니다. 새 화면 시험 5개는 CI 초록에 들어 있지 않아 따로 돌렸습니다.

## 돌린 명령

| 명령 | 종료 코드 | 결과 |
|---|---|---|
| `npx expo export -p web` (PR · master 각각) | 0 · 0 | 빌드됨 |
| `npx playwright test m3-1214-f` (PR) | 0 | 5/5 |
| `npx vitest run __tests__/m3-1214-f` (PR) | 기록 안 함 | 10/10 |
| `npx playwright test 04-order-void-refund` (PR · master 각각) | 1 · 1 | V1 빨강 · 같은 원인 |
| 리뷰용 임시 시험 (값 12가지 · 목록 · 상세 · 사진) | 1 | 15/16 |
| 리뷰용 임시 시험 (다시 열기 · 다른 계산대) | 0 | 1/1 |

15/16 의 빨강 1개는 제 시험 실수입니다. 브라우저를 새로 고치면 앱이 Sell 화면으로 가는데 목록을 바로 찾았습니다. 고쳐서 다시 돌린 것이 마지막 줄입니다. 임시 시험 파일은 지웠고 리포에 남기지 않았습니다.

사진
- 1180 (PR 안): `e2e/screenshots/m3-1214-f-list-1180w.png` · `e2e/screenshots/m3-1214-f-detail-1180w.png`
- 1024 (이 맥의 임시 폴더 · 지워질 수 있음): `/private/tmp/claude-501/s/573322688778/scratchpad/shots/list-1024.png` · `/private/tmp/claude-501/s/573322688778/scratchpad/shots/detail-junkrow-1024.png`

## 전부터 있던 문제 (이 PR 아님)
환불된 주문이 목록에 "Not paid" 로 보이고, 오른쪽 아래 "Not Paid" 는 누르면 **다시 결제하는 창을 여는 단추**입니다. 실패 칩과 같은 칸이라 캐셔가 잘못 누를 수 있습니다. 서버가 이 재결제를 막는지는 확인하지 않았습니다. M3-1214-F 가 남긴 "Not paid" 일감에 이 단추도 넣기를 권합니다.

## 미검증
- 실제 Xendit 의 늦은 실패 알림(내년 1월)
- #585 가 들어간 실서버와 붙인 확인
- 실제 iPad(브라우저 폭으로만 봄)

이연 순증감 0 (새로 미룬 것 0 − 끝낸 것 0)

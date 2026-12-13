M3-1214-F · fork #362 · POS 주문 목록 · 상세에 QR 환불 실패 표시 · 화면 시험 5/5

**쉬운 말 결론**
1. QR 환불이 나중에 실패하면, 이제 POS 주문 목록의 그 줄에 빨간 "QRIS refund failed" 가 붙고 주문을 열면 맨 위에 경고가 뜹니다.
2. 보여 주기만 합니다. 다시 환불하거나 돈을 되돌리는 버튼은 없습니다. 옛 서버와 붙으면 표시 없이 전처럼 돕니다.
3. 기존 주문 · 환불 · Void 화면 시험은 28개 중 27개 초록입니다. 빨강 1개는 이 수정 전 코드(master)에서도 똑같이 빨강입니다.

PR: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/362 (커밋 `4a84ccb` · 머지 안 함)

## 새 글자 (Kyu 가 볼 것)
Admin 에 넣은 글자와 같습니다.

| 어디 | 영어 | 뜻 |
|---|---|---|
| 목록 칩 · 상세 제목 | QRIS refund failed | QR 환불 실패 |
| 상세 설명 | This order is recorded as refunded, but Xendit later said the refund failed. The customer may not have the money. Check the Xendit dashboard before paying them back. | 환불됐다고 적힌 주문인데 나중에 Xendit 이 실패했다고 알려 왔다. 손님이 돈을 못 받았을 수 있다. 돈을 돌려주기 전에 Xendit 대시보드를 확인하라. |
| 상세 줄 | IDR 20,000 · Dec 14, 10:05 AM · Refund ID … · (실패 코드) | 금액 · 알림이 온 시각 · Xendit 환불 번호 · 이유 |

금액 모양만 Admin(`Rp 20.000`)과 다릅니다. POS 의 다른 환불 경고가 `IDR 20,000` 이라 거기에 맞췄습니다.

## 사진 (iPad 가로 1180)
- 목록: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/blob/M3-1214-F/e2e/screenshots/m3-1214-f-list-1180w.png
- 상세: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/blob/M3-1214-F/e2e/screenshots/m3-1214-f-detail-1180w.png

## Kyu 결정 거리
앞의 세 줄은 M2-1214-D 리포트에서 그대로 옮겼습니다.

| 질문 | 지금 | 권장 |
|---|---|---|
| 늦게 실패하면 장부의 환불 · 재고 · 포인트를 되돌릴까? | 안 되돌림 | 자동으로는 안 함. 사람이 대시보드를 보고 정함 |
| 손님에게 다시 돌려주는 방법은? | 장부가 이미 "환불됨"이라 POS 에서 다시 환불할 수 없음. Xendit 대시보드에서 직접 해야 함 | 1월 실제 확인 때 대시보드 환불로 해 보고 정함 |
| 다 처리한 뒤 경고를 지우는 버튼이 필요한가? | 없음. 경고가 계속 남음 | 실제로 생기는지 1월에 본 뒤 정함 |
| (새로 찾음) 환불된 주문이 POS 목록에 "Not paid" 로 보이는 것을 고칠까? | 전부터 그럼. 실패 칩 옆에도 "Not paid" 가 같이 보임(목록 사진) | 고침. "Refunded" 로 보이게 일감 하나 |

## 어디서 값을 읽나
`qris_refund_failed` 칸은 POS 의 **검색 목록**에만 옵니다. 기본 목록과 상세는 다른 API(`/admin/orders`)를 써서 그 칸이 없습니다. 그래서 거기서는 서버가 그 칸을 만들 때 쓰는 원본 기록(`metadata.xendit_refund_late_failures`)을 같은 규칙으로 읽습니다.

선택지: A 원본 기록 읽기 / B 기본 목록을 검색 API 로 교체 / C 상세에서 POS 주문 API 를 한 번 더 부르기.
채택: A.
이유: 호출이 늘지 않고 기본 목록의 필터 · 무한 스크롤을 건드리지 않습니다.

색은 디자인 토큰 `danger`(빨강)입니다. Admin 도 빨강이고, POS 의 다른 환불 경고도 이 색입니다.

## 시험
서버 응답은 흉내이고 Xendit 은 부르지 않았습니다.

| 명령 | 종료 코드 | 결과 |
|---|---|---|
| `npx playwright test m3-1214-f` (새 화면 시험) | 기록 안 함 | 5/5 |
| 같은 명령 + 기존 주문 목록 · 환불 · Void 7파일 | 1 | 32/33 (기존 27/28) |
| `npx vitest run __tests__/m3-1214-f*` (새 단위 시험) | 기록 안 함 | 10/10 |
| `npx vitest run order refund void return qris` | 기록 안 함 | 397 통과 · 실패 0 |
| `npm run check:pr` | 0 | PASS 5 · FAIL 0 (단위 1,570 통과) |

- 새 화면 시험: 기본 목록 · 검색 목록에서 참 · 거짓 · 칸 없음을 한 번에 보고, 상세는 셋을 따로 봅니다.
- 빨강 1개는 `e2e/flows/04-order-void-refund.spec.ts` V1 입니다. 이 PR 에서 6번 중 6번, master `4a10991` 을 같은 폴더에서 빌드해도 1번 중 1번 빨강입니다. 시험의 가짜 영수증에 합계(`grand_total`)가 없어 화면이 죽습니다. 고치지 않았습니다.
- CI(04:49 기준): lint · unit-tests · assertions · flow-tests 초록. **`playwright` 는 아직 대기 중**이라 머지 전에 봐야 합니다.

## 미검증
- 실제 Xendit 의 늦은 실패 알림(내년 1월).
- 실서버(#585 가 들어간 서버)와 붙인 확인, 실제 iPad.
- CI `playwright` 결과.

## 남은 것 · 이연 순증감 +1 (새로 미룬 것 2 − 끝낸 것 1)
- 끝낸 것: POS 화면 경고 (M2-1214-D 가 미룬 것).
- 새로 미룬 것 1: 환불된 주문이 목록에 "Not paid" 로 보임.
- 새로 미룬 것 2: 전부터 깨진 Void 화면 시험(04 V1)의 가짜 영수증 고치기.

## 오케가 볼 것
R0-1214-M 세션이 M3-1214-D 가 남긴 재생 실행기(pid 68254 · 프로세스 그룹 68230)를 꺼 달라고 물어 왔습니다. 시험 차례를 쥐고 있어 R0 가 기다린다고 합니다. 제가 띄운 것이 아니고 M3-1214-D 가 "blocked · 오케 대기" 상태라 **끄지 않았습니다**. 꺼도 M3-1214-F 에는 영향이 없습니다. 끌지 정해 주세요.

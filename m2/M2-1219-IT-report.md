M2-1219-IT · storeport #1033 APPROVE · blocker 0 nit 4 · 본 head 907046f290404e969cad770b8fe22d228f551206

**쉬운 말 결론**
1. 된다. 취소한 주문은 내 주문 목록과 Order details 에서 X 표가 있는 붉은 테두리 칸으로 크게 보이고, 취소한 날짜와 시각(매장 시각 WIB)이 나온다.
2. 살아 있는 주문은 전과 같다. 일부만 환불된 주문에는 취소 칸이 붙지 않고, 손님의 폰이 서울 · 런던 시각이어도 같은 WIB 시각이 나온다.
3. 머지해도 된다(CI 는 묶음이 main 으로 갈 때 돈다).

- 리뷰: https://github.com/CuriocityDevAi/storeport/pull/1033#pullrequestreview-6558833423 — 리포 `CuriocityDevAi/storeport` · 번호 1033 을 올리기 전과 뒤에 확인. COMMENT 리뷰이고 본문 첫 줄이 `판정: APPROVE`.
- **Kyu 확인 항목**: Wing — 폰에서 주문을 취소한 뒤 My orders 와 Order details 에 붉은 칸과 취소 시각이 보이는지.

## 직접 확인한 것
- 시간대 서울 · 자카르타 · 런던: 목록 · 상세 모두 같은 글. 취소한 때와 고친 때를 어긋나게 두어도 취소한 때가 나온다. 자정을 넘는 날짜도 맞다.
- 가게가 취소 · 전부 환불 · 비회원: 같은 칸과 그때. 일부 환불: "Paid" 단계 그대로. 결제 전 취소: 취소 칸과 때(DB 로 흉내 낸 것).
- 날것의 색 0 · "Cancel by" 줄 없음 · 장바구니와 상품 화면은 바뀐 파일에 없음 · 네 언어에서 넘침과 잘림 0.
- 살아 있는 주문의 꼴은 코드로 견줬다. main 의 화면과 나란히 찍어 견주지는 않았다.

## nit (막지 않음)
1. 비회원의 환불 화면에 "Refunded" 가 세 번 겹친다.
2. 취소한 주문의 상세에는 돈이 어떻게 되는지 말이 없다(취소 끝 화면에만 있다).
3. 인도네시아어 환불 줄은 폰 폭에서 가운뎃점이 줄 끝에 남는다.
4. 비회원의 배달 상황 화면은 아직 "cancelled or refunded" 이고 때가 없다(PR 이 이미 이연으로 적음).

## 돌린 것
| 명령 | 종료 | 합계 |
| --- | --- | --- |
| `bash e2e/ci-walks.sh member-cancel` (내 확인을 임시로 더함 · 되돌림 · push 안 함) | 0 | 3 통과 |
| `bash scripts/it.sh m1-1219-hf` | 0 | 29 통과 |
| `bash scripts/it.sh m3-1219-x-pickup` | 0 | 55 통과 |
| commerce-core 단위 `payment-balance` | 0 | 19 통과 |
| Wing 단위 `npm test` | 실패 0 | 470 통과 |
| `npx tsc --noEmit` (Wing · commerce-core) | 0 · 0 | 오류 0 |
| `npx next lint` | 따로 남기지 않음 | 경고 12 |

- 걷기는 가짜 결제와 바깥 연결을 막는 장치로 돌았고, 막힌 바깥 호출 기록은 없다. 진짜 AI · 결제 · 메시지 0.
- 걸린 시간: 약 10분(17:20 → 17:30 WIB). 코드 수정 · PR 가지 push 없음.
- **미검증**: 진짜 폰 · 운영 서버 · 상담 링크로 온 주문의 표지 · commerce-core 단위 시험 전체 · CI.

이연 순증감: 0 (새로 미룬 것 0 − 끝낸 미룬 것 0)

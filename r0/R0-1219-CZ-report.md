R0-1219-CZ · fork #371 · head 51aef986 · 픽업 날짜 보임 · 다른 주문 그대로 · CI 초록

## 쉬운 말 결론
1. Wing 에서 들어온 주문이 POS 주문 목록에 "Takeaway" 대신 **"Pickup 12/23 13:00–15:00"** 으로 보인다. 기본 목록과 검색 목록 둘 다다.
2. Wing 주문이 아닌 주문은 전과 같다. 손님 전화는 가려진 그대로고, 새로 보이는 손님 정보는 없다.
3. 아직 머지 전이다. 시험은 흉내 낸 서버 답으로 했고, 진짜 서버와 실제 태블릿은 미검증이다.

PR: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/371 (앞뒤 사진 있음)

## 미검증
- 진짜 storeport 서버에 붙여 보기. 서버 답은 storeport #690 코드의 모양 그대로 흉내 냈다.
- 실제 태블릿. 웹 빌드로 360px · 1194px 폭만 봤다.
- 주문 상세 화면. 같은 칩을 쓰므로 거기서도 "Pickup …" 으로 바뀌는데, 띄워 보지 않았다. 그 화면 파일은 안 건드렸다.

## 내기 전에
- [x] 날짜가 없거나 틀린 꼴: 날짜에 300자 쓰레기 값 → "Pickup" 만 · 시간 칸 없음 → "Pickup 12/23" · 픽업 칸이 아예 없음 → 전처럼 "Takeaway". 화면 안 깨짐.
- [x] 좁은 화면: 360px 에서 칩이 카드 안에 한 줄로 들어간다(시험이 위치와 높이를 잰다).

## 확인한 것
| 명령 | 결과 |
| --- | --- |
| `playwright test 06-orders` (새 시험 4개) | 4 통과 · 종료 코드 0 |
| 같은 시험을 고치기 전 빌드에 | 4 실패 · 종료 코드 1 (시험이 이 변경을 잡는다) |
| `npm run check:pr` | PASS 5 · FAIL 0 · 종료 코드 0 · 단위 시험 1705 통과 (사진만 더한 마지막 커밋 바로 앞에서) |
| PR CI | lint · unit-tests · assertions · flow-tests · playwright 통과 · heavy-cloud 는 건너뜀 |

- 사진: POS 리포 `e2e/screenshots/R0-1219-CZ-{360,1194}-{before,after}.png`
- 진짜 LLM · WhatsApp · 결제 호출 0. `--no-verify` 안 씀.

## 바꾼 파일
- `lib/pos-order-adapter.ts` · `components/orders/OrderTypeChip.tsx`
- 시험: `__tests__/m3-1117-b-orders-search.test.ts` · `e2e/flows/06-orders-wing-pickup.spec.ts`(새 파일)
- 지시에 없던 것 하나: 검색 목록에서 취소된 픽업은 "Canceled" 칩도 같이 뜬다. 없으면 취소된 주문이 살아 있는 픽업처럼 보인다.

## 선택 3줄
- 선택지: A 칩 글을 한국어 "픽업" · B 영어 "Pickup"
- 채택: B
- 이유: 같은 줄의 칩(Takeaway · Paid)이 모두 영어다

## 다음 일감으로
- 날짜 순서: 지시대로 월/일이다. 12월 5일이 "12/05" 로 나와 일/월로 읽는 직원은 5월 12일로 볼 수 있다. 관리 화면은 "23 Dec" 꼴이다. 맞출지 정하면 된다.
- 검색 목록은 전부터 주문 상태를 받지 않아, 취소되지 않은 주문의 상태 칩이 빈칸으로 그려진다(코드로 봄).

## 이연 순증감
**−1** (새로 미룬 것 0 − 끝낸 것 1: 한 DB 계획서 9b). 위 "다음 일감으로" 2건은 새 제안이라 세지 않았다.

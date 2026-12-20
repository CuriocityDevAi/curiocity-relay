M0-1219-BA · storeport #675 · head 1c65327b · 통과 기준 3/3 · 스샷 2 · charter 36 그대로(relay 안 건드림 · 다시 재지 않음) · CI 4개 통과 · heavy 2개 대기 중(아직 초록 아님)

## 쉬운 말 결론
1. Wing 으로 주문한 적이 있는 손님도 이제 요약이 뜬다. 전에는 서버가 500 으로 죽었다.
2. 합계가 맞다. POS Rp 40.000 + Wing Rp 19.800 을 산 손님은 총 구매액 Rp 59.800 · 2회로 나온다.
3. POS 로만 산 손님의 요약은 전과 같다.

PR: https://github.com/CuriocityDevAi/storeport/pull/675 (머지하지 않음)

## CI
- 통과: changes-filter · check · markers-and-forbidden · route
- 대기: `heavy-mac-cd` · `heavy-mac-pos`. 14분 기다렸지만 결과가 나오지 않았다. **머지 전에 이 둘이 초록인지 봐야 한다.**
- 충돌 없음(MERGEABLE).

## 고친 것
- Wing 주문에는 픽업 방법이 붙는다. Medusa 는 그 칸들을 직접 적어 부를 때만 합계 계산에 필요한 `version` 을 같이 읽는다. 요약 조회에 합계에 쓰는 세 칸을 적었다.
- 바뀐 파일 2개: `get-customer-summary.ts` · `integration-tests/loyalty/customer-summary.spec.ts`

선택지 3줄
- A `shipping_methods.*` · B 칸 하나만 · C 합계에 쓰는 칸 모두
- 채택 C
- A 는 해 보니 그대로 500. B 는 배송비가 빠져 합계가 조용히 틀릴 수 있다

## 통과 기준
| 기준 | 결과 | 근거 |
| --- | --- | --- |
| Wing 주문이 있는 손님도 200 | 통과 | 새 시험 T6 · 실 브라우저로 Wing 결제(가짜 결제사) |
| 합계가 맞음 | 통과 | T6: 무료 픽업 · 할인과 세금 있는 배송 · 세금 포함 배송 |
| POS 로만 산 손님은 그대로 | 통과 | T1 ~ T5 그대로 · T6 첫 단계 |

## 실측
- `bash scripts/it.sh customer-summary`: 고치기 전 1 실패 · 5 통과 → 고친 뒤 6 통과 · 종료 코드 0
- `pnpm run check:pr`: PASS 5 · FAIL 0 · 단위 1193 통과 · 1 건너뜀 · 종료 코드 0
- 따로 띄운 서버(8785 ~ 8788 · 새 임시 DB): POS 만 200 · 40000 · 1회 → POS + Wing 200 · 59800 · 2회 → 관리 화면 요약 200. 끝난 뒤 치움(종료 코드 0 · 남은 포트 0)
- 스샷: `/Users/kyu.lee/.hub-runner/reports/m0/M0-1219-BA/shots/1-wing-done.png` · `/Users/kyu.lee/.hub-runner/reports/m0/M0-1219-BA/shots/2-admin-customer.png`. 주인 파일 밖이라 리포에는 넣지 않았고 PR 본문에는 경로만 있다
- 진짜 결제 · 메시지 · AI 호출 0

## Kyu 가 볼 화면
매장 관리 화면 → Customers → Wing 에서 산 손님 → 아래쪽 "Loyalty 요약"

## 다음 일감으로 · 미검증
1. **환불이 총 구매액에서 안 빠지는 것으로 보인다.** 요약이 읽는 `refund_amount` 칸이 Medusa 주문에 없다. 코드로만 봤고 돌려 보지 않았다. 이 PR 전부터 그랬고, 고치면 POS 손님의 숫자도 바뀌어 손대지 않았다.
2. 포인트가 쌓인 Wing 손님의 화면은 보지 않았다. 시험 씨앗에서 포인트가 꺼져 있어 0 으로 나온다.
- 참고: 이 요약을 부르는 화면은 지금 관리 화면뿐이다. POS 앱 코드에는 이 주소를 부르는 곳이 없다. 일감의 "POS 에서 번호를 넣으면 요약이 뜬다" 와 다르다.

## 이연 순증감
+1 (새로 미룬 것 2 − 끝낸 것 1)

M1-1219-JT · storeport #1069 APPROVE · blocker 0 nit 2 · 본 head 1441ce0cd16942629535f18297bc383bdba8c137

## 쉬운 말 결론
1. **정말 되나**: 된다. 이미 더 받은 선주문은 잔금을 받기 전에도, 받은 뒤에도 조회에 한 줄로 나온다(더 받은 돈 46.200). 더 받지 않은 선주문은 나오지 않는다. 깨졌던 시험도 6/6 이다.
2. **전과 똑같은가**: 손님에게 받을 돈을 셈하는 코드는 앞 리뷰 때와 한 줄도 다르지 않다. QRIS 환불 알림(#1077) · 자동 환불(#1076)과 합친 코드로 돌린 시험이 모두 통과했다.
3. **머지해도 되나**: 된다. 이 PR 에는 CI 가 붙지 않으므로, 묶음이 main 으로 갈 때 CI 초록을 확인하면 된다.

Kyu 확인 항목: POS — 지금 할 것 없음. 조회는 이 고침이 배포된 뒤에 돌린다.

## 본 것
| 물음 | 답 |
| --- | --- |
| 더 받은 선주문이 조회에 남나 | 잔금 전 1줄 · 뒤 1줄(받은 돈 462.000 · 맞는 값 415.800). 건네준 뒤에도 나오고, Void 하면 "모두 돌려줌" 으로 바뀐다 |
| 더 받지 않은 선주문이 잘못 나오나 | 아니다. 세 꼴(옛 것 코드 없음 · 새 것 코드 있음 · 새 것 코드 없음) 모두 0줄 |
| `void-refund-restock` | 6/6 |
| 금액의 셈을 건드렸나 | 아니다. `lib/pos-amount-due.ts` 차이 0줄. 바뀐 것은 옛 총액으로 끝나는 주문의 할인 기록과 영수증의 할인 줄이다 |
| 문서의 "0줄 = 더 받은 주문 없음" | 태블릿에서 만들 수 있는 주문에서는 참. 문서가 적은 예외는 남는다 |
| 안 고친 nit 셋의 까닭 | 마땅하다. 나눠 내기가 막히는 드문 꼴은 Void 로 풀린다. M3 가 못 돌려 본 것이라 돌려 보았고, 낸 430.000 을 모두 돌려주었다 |
| #1076 · #1077 과 함께 | 충돌 0 · 겹치는 파일 0 · 시험 통과 |

nit 둘(문서의 한 문장 · 지금 태블릿 화면으로는 닿지 않는 잔금 길 하나)은 PR 리뷰에 적었다. 머지를 막지 않는다.

## 리뷰 주소
- https://github.com/CuriocityDevAi/storeport/pull/1069#pullrequestreview-6582307963
- 리포 `CuriocityDevAi/storeport` · 번호 1069 · head 를 올리기 직전에 다시 확인했고, 올린 뒤 주소가 `storeport/pull/1069` 임을 확인했다. 같은 계정이라 COMMENT 리뷰이고 첫 줄이 `판정: APPROVE` 다.

## 돌린 것
G-next `564f0c22` 와 이 head 를 합친 코드에서, 한 번에 하나씩 `npx jest --runInBand --forceExit --runTestsByPath <파일>`.

| 무엇 | 종료 코드 | 결과 |
| --- | --- | --- |
| `npx tsc --noEmit` | 0 | 오류 0 |
| 통합 11파일 | 모두 0 | 259/259 |
| 유닛 4파일 | 0 | 38/38 |
| 손으로 만든 시험 2파일 (올리지 않음) | 0 · 0 | 2/2 |

통합 11파일: m3-1219-eu-overcharge-query 1 · m3-1219-eu-promo-tender 1 · void-refund-restock 6 · tenders 99 · m1-1219-jp-online-refund-webhook 13 · m3-1219-x-pickup-cancel 72 · refund-retry-qris 54 · refund-decision-bc 3 · m0-1203-f-return-split-qris 2 · m2-1201-g-qris-cancel-void-session 6 · qris-receipt-parity 2.

로그: `/private/tmp/claude-501/s/593603324205/scratchpad/logs/` (임시 폴더)

## 미검증
- `medusa lint` (M3 리포트에는 오류 0)
- 앞 리뷰의 통합 25파일 가운데 위에 없는 것을 합친 코드로 다시 돌리기 (M3 는 이 head 에서 모두 통과로 적음)
- 태블릿 화면에서 눌러 보기 · 진짜 가게 DB 에서의 조회
- 손 시험의 "옛 주문" 은 고친 서버로 결제한 뒤 기록을 옛 값으로 되돌려 만든 것이다

코드 수정 · push · 머지 0. 진짜 결제 · 메시지 · AI 호출 0. 시험용 worktree 와 시험 DB 는 지웠다.

이연 순증감: 0

M2-1219-X · storeport #647 APPROVE · blocker 0 nit 2 · 범용 5항 통과 0/해당 없음 5 (빠짐 0) · 본 head fb5dc5047a853739cc401be7ad77d10cda679242

**쉬운 말 결론**
1. 정말 되나: 된다. 화면 없이 서버를 직접 불러도 Rp 1,000,000 이상 온라인 주문의 QR 은 한 번도 나오지 않았다. QR 을 만든 뒤 장바구니를 키워도 큰 주문은 확정되지 않는다.
2. 전과 똑같은가: 똑같다. 매장 POS 결제 시험 188개가 초록이고, Rp 999,999 주문은 QR 부터 주문까지 그대로 된다.
3. 머지해도 되나: 된다. 단, CI `heavy-mac-pos` 가 초록이 된 뒤에(09:04 WIB 에 아직 대기 중). main 과 충돌은 없다.

- 리뷰 주소(`storeport/pull/647` 확인함): https://github.com/CuriocityDevAi/storeport/pull/647#pullrequestreview-6427657076 (COMMENT · 첫 줄 `판정: APPROVE`)
- Kyu 확인 항목: 화면 변화 없음.
- 범용 5항은 설계심용 점검표라 이 PR(Wing 서버)에는 해당 없음으로 봤다.

## REQ 대사
| # | 결과 |
|---|---|
| 1 | QR 을 만드는 온라인 길은 둘이다: 픽업 API 와 Medusa 기본 결제 주소. 둘 다 999,999 는 QR, 1,000,000 은 `400 store_check_needed`. "다시 만들기"도 픽업 API 를 부른다. 장바구니 링크(S15)는 장바구니만 다시 열고, QR 을 만드는 서버 주소를 더하지 않는다(코드로 확인 · 링크로 연 화면은 안 돌림) |
| 2 | QR 뒤에 키우면 옛 금액 알림도 새 금액 알림도 주문 0. 알림과 키우기를 동시에 6번 해도 주문 0 |
| 3 | POS 결제 파일 10개 188/188 · 999,999 는 주문까지 됨 |
| 안전 | Xendit 은 가짜 응답 · 진짜 결제 · 메시지 · LLM 호출 0 · PR diff 에 비밀값 없음 |

## 직접 공격한 것 (따로 쓴 시험 5개 · 모두 통과)
- 주소 모양: 끝 `/` · 대문자 · 인코딩한 번호 · `?x=1` · `//`
- 몸통: 기준 · 금액 · 주문번호 지어내기 · `data` 를 배열이나 null 로
- 매장 칸: 없는 매장 · 배열 · 객체 · 숫자 · 빈 값
- 할인으로 900,000 QR → 할인 빼기 → 새 QR 거절 · 옛 QR 로 내도 주문 0
- 대조: 막는 함수를 끄면 두 길 모두 1,000,000 QR 이 나온다. 시험이 헛돌지 않는다

## nit
1. **매장별 기준을 다르게 두면 샌다.** 만든 허브가 "시험 안 함"으로 적은 길을 재 봤다. 기준 5,000,000 매장에서 2,000,000 QR 을 만들고 기본값 매장으로 바꿔 내니 **주문이 만들어졌다**. 지금은 기준을 바꾸는 화면도 API 도 없고 모든 매장이 기본값이라 blocker 로 보지 않았다. 픽업 설정 화면(S14)에 기준 칸을 넣을 때 같이 막아야 한다.
2. Wing 화면이 `store_check_needed` 를 아직 모르고 기준 1,000,000 을 따로 갖고 있다(`apps/wing/src/wing/pickup/rules.mjs`). #642 가 머지됐으니 이제 이을 수 있다.

## 실측
통합 시험은 파일마다 포트와 DB 를 따로 두고 4개씩 동시에 돌렸다. 명령: `TEST_TYPE=integration:pos npx jest --runInBand --forceExit --testPathPattern=<파일>`

| 무엇 | 종료 | 합계 |
|---|---|---|
| `m0-1219-i-pickup-hold` (셋으로 나눔) | 0 · 0 · 0 | 9 + 10 + 13 = 32/32 |
| `m1-1219-k` · `m1-1219-p` · `m0-1219-d` · `m0-1219-l` | 모두 0 | 11 + 4 + 8 + 5 = 28/28 |
| POS 10개: `tenders` 99 · `refund-retry-qris` 49 · `pos-qris-simulate` 12 · `m2-1201-g` 6 · `split-pending-draft-orders` 6 · `void-refund-restock` 6 · `refund-qris-tender` 4 · `m0-1203-f` 2 · `m2-1201-h` 2 · `qris-receipt-parity` 2 | 모두 0 | 188/188 |
| 공격 시험 / 대조 시험 / 매장별 기준 측정 | 0 / 0 / 0 | 5/5 · 1/1 · 1/1 |
| 단위 시험 전체 (`TEST_TYPE=unit npx jest`) | 0 | 1178 통과 · 1 건너뜀 |
| `npx tsc --noEmit -p .` | — | PR 코드의 타입 오류 0 (내 임시 공격 시험 파일은 빼고 셈) |
| `git merge-tree --write-tree origin/main origin/M0-1219-V` | 0 | 충돌 없음 |

- CI: check · markers-and-forbidden · changes-filter · route · heavy-mac-cd 초록 · heavy-mac-pos 대기 중.
- 로그와 공격 시험 파일은 임시 폴더에 있어 나중에 지워질 수 있다: `/private/tmp/claude-501/s/403033457073/scratchpad/` (`*.log` · `specs/`)
- 코드 수정 · push 0. 리뷰용 워크트리는 지웠다.

## 미검증
- CI `heavy-mac-pos`(POS 통합 시험 전체). 로컬에서는 결제 · 환불 쪽 10개 파일만 돌렸다.
- 결제 알림이 키우기보다 먼저 끝나는 순서: 동시에 누른 6번 모두 키우기 때문에 주문이 안 됐다.
- 진짜 Xendit · 배포된 서버 · Wing 화면에서 거절이 보이는 모습.
- main 과 합친 상태에서의 시험(충돌 없음만 확인).

이연 순증감: **0** (새로 미룬 것 0 − 끝낸 것 0. nit 2개는 M0-1219-V 리포트의 다음 일감 1 · 3 과 같다)

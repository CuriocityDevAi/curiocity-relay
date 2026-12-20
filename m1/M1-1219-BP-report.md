M1-1219-BP · relay #398 · head 654b8ae477c58b148dc2532274ba5b4f5ee92d07 · 세금 양쪽 10% (설정만 · 실서버 미검증) · POS 판매 → Wing 재고 줄어듦 (설정만 · 실서버 미검증) · QR 두 곳 (설정 · 시험만 · 은행 칸에 아직 안 뜸) · CI 초록 (sim-e2e 건너뜀)

**막힘**: POS QR 을 `ds store on` 의 은행 칸에 띄우려면, 구성(one-shop)이 Wing 어댑터의 은행 단계(`sim/apps/wing/manifest.json` 의 `bank`: `wing/fake-pay.json` 이 박혀 있음)를 바꿔야 한다. 코어에 그런 길이 없고, Wing 파일은 이 일감의 주인 범위 밖이다 → 풀 사람: 오케(코어 일감 "구성이 묶은 어댑터의 단계 바꾸기" 하나, 또는 Wing 은행 단계를 설정값으로 받게 하기).

## 쉬운 말 결론
1. **가게 한 벌에 케이크 둘 · 세금 · 포인트 · 손님 · 두 언어 이름을 넣는 설정을 다 적었다.** 케이크 통은 재고를 세고(매장마다 3개), POS 세금은 Wing 과 같은 자료(PIM 3 10% · Plaza Senayan 0%)로 넣는다.
2. **POS QR 도 읽는 은행 설정을 만들었고 시험은 초록이다.** 돈 단위가 없거나 틀리면 [돈 냈어요] 가 안 보이고, 낸 뒤에도 빈칸이 안 된다. 하지만 지금 화면의 은행 칸은 아직 Wing 설정을 쓰므로 **POS QR 은 화면에 안 뜬다**(위 막힘).
3. **서버를 띄워서는 보지 못했다.** "POS 에서 팔면 Wing 재고가 준다" · "세금 양쪽 10%" 는 설정 시험만 초록이고 실제로는 미검증이다.

## 내기 전에 깨뜨려 본 것
| 항목 | 해 본 것 | 결과 |
| --- | --- | --- |
| POS 판매 뒤 Wing 이 새로고침 없이 줄어드는지 · 몇 초 뒤 | 못 함(서버를 안 띄움) | **미검증** |
| QR 돈 단위가 틀리면 돈 냈어요가 막히는지 | 시험에서 POS 답의 `currency_code` 를 없음 · 빈칸 · "rupiah" 로 | 셋 다 금액 · [POS · 돈 냈어요] 안 보임. "usd" 처럼 세 글자인 틀린 단위는 막지 못함(코어는 세 글자인지만 봄) |
| 다른 앱(care · wing 하나짜리)이 전과 같이 뜨는지 | wing · care 파일 변경 0 · 코어 시험 `adapters.test.mjs` 에서 wing 설정 그대로 띄움 · 전체 unit 825 | 초록. 실제로 띄워서는 **미검증** |

## 돌린 것
| 명령 | 종료 · 합계 |
| --- | --- |
| `cd sim && npm run test:unit` | 종료 0 · 825 통과 · 실패 0 (전 814 바닥) · 로그 `/private/tmp/claude-501/s/585128914068/scratchpad/unit.log` |
| `node --test verify/store-seed.test.mjs verify/one-shop-adapter.test.mjs` | 17/17 |
| `node --test core/fakes/__tests__/adapters.test.mjs` | 5/5 (one-shop 출처 둘 · wing 하나) |
| `bash scripts/sim-charter-check.sh --mode report` | 36 (main 36 · R0-1219-BX 기록과 같음) |
| CI #398 | charter · dup-gate · sim-unit · toy/replay · result 초록 · sim-e2e 건너뜀 |

## 만든 것 (`sim/apps/one-shop/**` · 시험 둘)
- `seed/extras.json`(케이크 통 재고 셈 · Custom Cake) · `seed/names.json`(두 언어) · `seed/customers.json`(POS 시험 손님과 같음) · `seed/stores.json` 에 `tax`.
- `boot.json` 단계: `extras`(상품 · 픽업 수량 · 재고 두 매장 · 번역 · 손님이 받는 이름 확인) · `pos-tax`(`PUT /admin/pos/settings?location_id=` `pb1_pct`) · `points-and-guest`(포인트 켜기 · 손님).
- `fake-pay.json`(bills: Wing · POS) + `fixtures/fake-pay.json`.
- `sim/verify/store-seed.test.mjs` 11개 · `sim/core/fakes/__tests__/adapters.test.mjs` 에 출처 여럿(`reads` · `press`) — 시험만.

## 선택 3줄
- 선택지: qris-pending 길 + 설정 돈 단위 칸(코어 고침) / 관리자 주문 조회 / POS 전용 새 길(storeport 고침).
- 채택: 관리자 주문 조회 `GET /admin/orders/:id`(세션의 `currency_code` · 낸 뒤에도 남음) + `key_from` = 가장 늦게 만든 주문.
- 이유: 코어 · storeport 0 줄. 단점: Wing 주문이 더 늦게 생기면 POS 칸이 비어 보일 수 있다.

## 범용 5항
1. intake app: 해당 없음(채널에 쓰는 코드 없음).
2. 레인 수 무관: 화면 안 건드림. 은행 출처는 배열이라 둘을 가정하지 않음.
3. whereOf 레인 3개: 해당 없음.
4. 단계 사진: 해당 없음.
5. 앱 이름 · 경로 금지: 코어 코드 0 줄(시험 파일만) · charter 36 그대로.

## 다음 일감으로
- 코어: 구성이 묶은 어댑터의 단계(은행)를 바꾸는 길 → 그 뒤 one-shop 이 `fake-pay.json` 을 쓰게 (QR 두 곳이 화면에).
- `ds store on` 으로 실측: POS 케이크 판매 → Wing 재고 3 → 1 · 몇 초 · PIM 3 세금 양쪽 10% · 포인트 · 손님 요약.
- `sim-unit-floor.txt` 814 → 825.
- "지금 주문" 을 POS 주문만으로 좁히는 길(Wing 주문과 섞임).

## 이연 순증감
+4 (새로 미룸 4: 은행 단계 바꾸기 · 실측 · 바닥 값 · POS 주문 좁히기 − 끝낸 것 0. R0-1219-BX 의 "adapters.test 출처 여럿" 1건은 끝냄 → **+3**)

실채널 · 8094/8095 · 러너 폴더 · Air 설치본에 쓴 것 0. 진짜 결제 · WhatsApp · LLM 호출 0. 띄운 서버 0.

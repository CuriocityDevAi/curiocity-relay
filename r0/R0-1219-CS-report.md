R0-1219-CS · relay #399 CHANGES · blocker 1 nit 4 · 범용 5항 통과 2/해당 없음 3 (빠짐 0) · 본 head c3083979430052b6bc3729574285b7b7a5f16bf7

## 쉬운 말 결론
1. **정말 되나**: 반만 된다. `ds store on` 을 직접 켜 보니 첫 줄에 POS 와 Wing 이 크게 뜬다. 그런데 POS 에서 QRIS QR 을 띄워도 **은행 칸의 POS 자리는 "열린 QR 이 없습니다"** 로 남는다. 까닭은 은행 설정 한 줄이다. POS QR 주문은 "초안 주문(draft)" 인데 은행은 초안을 빼는 목록을 읽는다. 그 줄만 바꾼 사본으로 해 보니 청구서가 뜨고, [돈 냈어요] 뒤 POS 가 결제됨으로 바뀌었다.
2. **전과 똑같은가/안전한가**: 같다. wing · care · pos 하나짜리는 칸 설정과 띄우는 단계가 main 과 바이트까지 같다. 실제로 켰을 때 가로 스크롤 0 · 시험 831/831 · 헌장 36 = main 36.
3. **머지해도 되나**: 아직 안 된다. `sim/apps/one-shop/fake-pay.json` 의 POS `key_from` 한 줄과 그 시험 자료만 고치면 된다(코어 아님).

Kyu 확인 항목: `ds store on` → 첫 줄 POS · Wing(✅ 확인) · 은행 칸에 POS QR(❌ 지금은 안 뜸 · 고친 뒤 다시).

- PR 리뷰 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/399#pullrequestreview-6433014527 (리포 `CuriocityDevAi/curiocity-relay` · #399 두 번 확인 · 리뷰 commit_id = 본 head). 같은 계정이라 REQUEST_CHANGES 가 막혀(`Can not request changes on your own pull request`) COMMENT 리뷰로 올렸다. 본문 첫 줄은 `판정: CHANGES`.
- head: 시작할 때와 올리기 직전 둘 다 c3083979430052b6bc3729574285b7b7a5f16bf7. #398 은 이미 main 에 머지됨 · #399 base = main.

## blocker 1 — 은행 칸에 POS 청구서가 안 뜸 (직접 켜서 확인)
- POS: Americano → Checkout → QRIS → Generate QR → `#3 · IDR 27,500` QR(손님 화면에도 뜸). 20초를 기다려도 은행 칸 POS 자리는 빈칸.
- `/admin/draft-orders` 에는 `pp_xendit_qris_default` 27500 idr 세션(payment_request_id 있음)이 들어 있다. 반면 `key_from` 이 읽는 `/admin/orders?limit=1&order=-created_at` 은 0건이다(초안을 뺀다).
- 사본(`key_from` → `/admin/draft-orders?...` · `at: draft_orders.0.id`)으로 띄운 pay.mjs(8791)에서는 `POS Rp 27.500 · [돈 냈어요]` 가 뜨고, 누르면 POS 가 `Payment successful · #4 · QRIS IDR 27,500` 로 바뀐다.
- 시험 구멍: `fixtures/fake-pay.json` 은 `/admin/orders` 가 주문을 준다고 가정한다. 그래서 시험은 초록인데 실제 화면은 빈칸이다.

## nit 4
1. 사본에서 수량이 `× NaN` 으로 나온다.
2. 사본에서 하나를 낸 뒤 그 전 초안(#3)의 QR 이 다시 보인다.
3. CI sim-e2e 가 건너뛰어져 큰 칸 e2e 가 CI 에서 안 돈다.
4. 하나짜리 앱의 "앞" 사진은 찍지 않았다(미검증). 대신 설정 · planBoot 를 main 과 바이트로 비교했고, big 칸이 없으면 셸 코드가 바로 돌아오는 것을 확인했다.

## 범용 5항
1 intake — 해당 없음 · 2 레인 수 무관 — 통과(칸 3 · 7개 시험 · 설정 칸 전부 · 가로 스크롤 0) · 3 whereOf — 해당 없음 · 4 단계 사진 — 해당 없음 · 5 앱 이름 · 경로 — 통과(헌장 36 = main · 코어 diff 에 앱 이름 없음).

## 실제로 친 명령 · 종료 · 합계
| 명령 | 종료 · 결과 |
| --- | --- |
| `SIM_UP_HOME=<scratch> SIM_UP_PORT=8790 SIM_CHANNEL=off node scripts/sim-up.mjs store on` | 0 · 55초 · 칸 차례 pos(big) · wing-shop(big) · cd · wing-bank · wing-admin |
| playwright(1728) 칸 상자 | POS 1102×672 · Wing 524×1022 첫 줄 · 나머지 셋 둘째 줄 · 가로 스크롤 0 |
| playwright POS QRIS → 은행 칸(8389) | POS QR 뜸 · 은행 POS 빈칸 ❌ |
| `node sim/core/fakes/pay.mjs <사본> 8791` + [돈 냈어요] | 은행 POS 청구서 뜸 · POS Payment successful |
| `... sim-up.mjs wing on` / `careagent-admin on` | 0 · 0 (칸 3 · 1 · 가로 스크롤 0) · 끝나고 off(남은 프로세스 0 · 포트 0) |
| main 과 `loadAdapter().config.apps` · `planBoot` 비교 (wing · careagent-admin · meros-pos-cd · sample-toy · toy-replay) | 모두 같음 |
| `cd sim && npm run test:unit` | 0 · 831/831 |
| `node --test` compose · one-shop-adapter · store-seed · lane-host · adapters | 60/60 |
| `bash scripts/sim-charter-check.sh --mode report` (PR / main) | 36 / 36 |
| CI #399 | sim-unit · toy/replay · result 초록 · sim-e2e 건너뜀 |

- 사진 · 사본 설정: `~/.hub-runner/r0-evidence/R0-1219-CS/` (store-1728.png · after-qris.png · bank-8389.png · bank-8791.png · pos-after-paid.png · wing-pr-1728.png · care-pr-1728.png · fake-pay-draft.json)
- 진짜 LLM · WhatsApp · 결제 호출 0 · 실채널 · 8094/8095 · 러너 폴더 쓰기 0 · 코드 수정 0. 스택은 모두 내렸다.

## 이연 순증감
- 새로 미룬 것 1: 은행 칸 POS QR 은 고친 뒤 다시 확인(오케 → M1 다음 일감).
- 끝낸 미룬 것 1: M1-1219-BR 의 "`ds store on` 실제 확인 미검증" — 직접 켜서 확인했다(결과는 blocker).
- **순증감 0**.

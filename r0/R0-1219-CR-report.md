R0-1219-CR · relay #398 APPROVE · blocker 0 nit 5 · 범용 5항 통과 1/해당 없음 4 (빠짐 0) · 본 head 654b8ae477c58b148dc2532274ba5b4f5ee92d07

## 쉬운 말 결론
1. **정말 된다.** 직접 띄워 POS 에서 케이크 한 통을 현금으로 팔았더니 약 1초 뒤 같은 DB 의 재고가 줄었다(PIM 3 남은 수 3→2 · Wing 이 읽는 재고 6→5). 세금도 PIM 3 은 POS · Wing 둘 다 10% 다. 다만 Wing 상품 화면에는 남은 수가 아예 보이지 않는다(제품 쪽 일).
2. **전과 같고 안전하다.** 다른 앱(wing · care · POS) 파일은 바뀐 것이 0 이고, 코어는 시험 파일 하나만 바뀌었다. 시험 825개 초록 · 규칙 위반 수 36 으로 main 과 같다. 가게 사실 값이나 진짜 사진은 없다.
3. **머지해도 된다.** 막는 문제는 없다. 남은 다섯 가지는 다음 일감 감이다(아래 nit).

## PR 리뷰
- 리포 · PR 두 번 확인: `CuriocityDevAi/curiocity-relay` #398 · 가지 `M1-1219-BP` · 시작할 때와 올릴 때 head 둘 다 `654b8ae477c58b148dc2532274ba5b4f5ee92d07`.
- APPROVE 는 같은 계정이라 막힘("Can not approve your own pull request") → COMMENT 리뷰 · 첫 줄 `판정: APPROVE`.
- 리뷰 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/398#pullrequestreview-6432867040 (state COMMENTED · commit 654b8ae · `curiocity-relay/pull/398` 맞음)

## 실제로 친 명령 · 종료 코드 · 합계
| 명령 | 결과 |
| --- | --- |
| `SIM_UP_HOME=<scratch> SIM_UP_PORT=8390 SIM_CHANNEL=off node scripts/sim-up.mjs one-shop on` (= `ds store on`, own-stack 8385–8390) | exit 0 · 3분 · boot `extras` · `pos-tax` · `points-and-guest` 통과 · `READY 8386 e19d97b` |
| headless 브라우저로 POS 칸에서 Chocolate Cake (Whole) → Checkout → Cash → Process payment | exit 0 · "Payment successful" · Order PIM-26C1004 · PB1 10% Rp 35,000 · TOTAL 385,000 |
| 판매 뒤 40초 동안 1초마다 admin 재고 · Store API 확인 | 전: PIM 3 s3/r0/a3 · Plaza s3/r0/a3 · Store API 6 → **+1s**: PIM 3 s3/r1/a2 · Plaza 그대로 · Store API 5 (끝까지 유지) |
| `GET /admin/pos/settings?location_id=` · `GET /admin/tax-regions` | POS pb1_pct PIM 3 10 · Plaza 0 / Wing PB1 id-pim3 10 · id-plaza-senayan 0 |
| `node --test verify/store-seed.test.mjs verify/one-shop-adapter.test.mjs core/fakes/__tests__/adapters.test.mjs` | exit 0 · 22/22 |
| `cd sim && npm run test:unit` | exit 0 · 825 통과 · 실패 0 |
| `bash scripts/sim-charter-check.sh --mode report` (PR · main 각각) | 36 · 36 (늘지 않음) |
| `node scripts/sim-up.mjs one-shop off` | exit 0 · 남은 프로세스 0 · 포트 0 |
| CI #398 | charter · dup-gate · sim-unit · toy/replay · result 초록 · sim-e2e 건너뜀 |

로그 · 스샷(세션 scratch): `/private/tmp/claude-501/s/717460777602/scratchpad/pw/sell5.log` · `/private/tmp/claude-501/s/717460777602/scratchpad/pw/paid.png` · `/private/tmp/claude-501/s/717460777602/scratchpad/unit.log`

## nit (머지 안 막음)
1. Wing 상품 화면에 남은 수 표시가 없다. 매장 관리 화면(Inventory)은 새로고침해야 Reserved 1 이 보인다 → "새로고침 없이 화면에서 몇 초 뒤" 는 화면 기준으로는 잴 수 없음, DB · API 기준 ≤1초.
2. POS "6 left" 와 Store API 6 은 두 매장을 더한 수(PIM 3 계산대인데 3 이 아님). 판매는 PIM 3 에서만 뺀다.
3. POS 판매는 예약으로 빠지고 stocked 는 Hand over 때 준다 → stocked 감소는 미검증.
4. 은행 칸이 아직 `wing/fake-pay.json` 사용 → POS QR 화면에 안 뜸(REQ 3 · M1-1219-BR 몫, blocker 아님). `key_from` = 가장 늦은 주문이라 Wing 주문과 섞일 수 있음.
5. `sim-unit-floor` 814 → 825 안 올림.

## 범용 5항
1. intake app: 해당 없음 · 2. 레인 수 무관: 해당 없음 · 3. whereOf 레인 3개: 해당 없음 · 4. 단계 사진: 해당 없음 · 5. 앱 이름 · 경로 금지: 통과(charter 36 = main 36 · 코어 코드 0줄)

## Kyu 확인 항목
- `ds store on` → POS 에서 Chocolate Cake (Whole) 한 통 팔기 → 매장 관리 화면 Inventory 에서 SIM-CAKE-CHO 의 Reserved 1 보기(새로고침 필요 · Wing 손님 화면에는 남은 수가 안 나옴).

## 이연 순증감
새로 미룬 것 3(nit 1 Wing 남은 수 표시 · nit 2 매장별 재고 · nit 3 출고 뒤 stocked 확인) − 끝낸 것 1(작성자가 미룬 "`ds store on` 실측") = **+2**

실채널 · 8094/8095 · 러너 폴더 · Air 설치본에 쓴 것 0. 진짜 결제 · WhatsApp · LLM 호출 0. 코드 수정 0. 리뷰용 worktree 는 지웠음.

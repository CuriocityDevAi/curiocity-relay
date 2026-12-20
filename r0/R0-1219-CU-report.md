R0-1219-CU · relay #400 APPROVE · blocker 0 nit 2 · 범용 5항 통과 1/해당 없음 4 (빠짐 0) · 본 head 94b0581353bcc8909437417bbba79f6257958166

쉬운 말 결론
1. 정말 되나: 고친 한 줄(POS 번호를 초안 목록 `/admin/draft-orders` 에서 묻기)은 지난번 내가 직접 켜서 은행 [돈 냈어요] → POS 결제됨까지 확인한 바로 그 수정이다. 진짜 서버에 읽기만 해서 모양도 맞았다. 단 이번 head 로 직접 클릭은 못 했다(다른 세션이 가게를 쓰는 중) → 미검증.
2. 전과 똑같은가/안전한가: 바뀐 건 one-shop 앱 설정 · 시험 자료 3파일뿐 · 코어 0 · 하나짜리 앱 0 · 시험 832/832 · 헌장 36 = main 36. 고치기 전 설정이면 시험 3개가 빨강이 된다(시험 구멍 닫힘).
3. 머지해도 되나: 예. #400 → #399 가지 → main 차례로. #399 만 따로 머지하면 은행 칸 POS 자리는 아직 빈칸이다.

막힌 것: `ds store on` 직접 클릭 — one-shop 은 기계에 한 벌만 뜬다(`~/.hub-runner/sim-boot/run-one-shop`). 06:13~06:19 동안 M3-1219-BK 세션이 쓰고 있었다(pid 30862 → 84808 로 다시 띄움). 그 DB 에 판매를 쓰면 그쪽 재고 걷기가 깨지므로 건드리지 않음. M3-1219-BK 가 끝난 뒤 다시 돌릴 수 있다(오케/누구든).

Kyu 확인 항목: `ds store on` → POS 에서 Americano QRIS QR → 은행 칸 POS 자리에 `Rp 27.500 · Americano × 1 · [돈 냈어요]` → 누르면 POS 가 Payment successful.

## 판정
- #400: 판정: APPROVE — https://github.com/CuriocityDevAi/curiocity-relay/pull/400#pullrequestreview-6433119902 (COMMENT 리뷰 · 같은 계정)
- #399: 판정: APPROVE(#400 을 먼저 이 가지에 합친 뒤) — https://github.com/CuriocityDevAi/curiocity-relay/pull/399#pullrequestreview-6433119973
- 리포 · PR 번호 두 번 확인: CuriocityDevAi/curiocity-relay #400 · #399. #399 head c3083979430052b6bc3729574285b7b7a5f16bf7(CS 때와 같음). #400 base = M1-1219-BR.

## 실제로 친 명령 · 종료 코드 · 합계
| 명령 | 결과 |
| --- | --- |
| `git worktree add --detach ~/projects/curiocity-relay-wts/R0-1219-CU 94b0581` | 0 · head 94b0581 확인 |
| `cd sim && npm run test:unit` | 0 · 832/832 · fail 0 |
| 옛 설정(c308397 의 fake-pay.json)으로 `node --test sim/verify/store-seed.test.mjs` | pass 7 · fail 3 (되돌림 후 `git checkout --` · 작업 트리 깨끗) |
| `SIM_UP_HOME=<scratch> SIM_UP_PORT=8790 SIM_CHANNEL=off node scripts/sim-up.mjs store on` (2회) | 3 · "one-shop 이 이미 떠 있음" (M3-1219-BK) → 미검증 |
| 다른 세션 가게(8486)에 GET `/admin/draft-orders?limit=1&order=-created_at&fields=id` | 200 · 키 draft_orders/count/offset/limit (설정 `at` 과 맞음) · count 0 |
| GET `/admin/orders/<id>?fields=…items.detail.quantity…` / `…items.quantity` | 200 · detail.quantity = 1 / quantity = undefined (수량 고침 맞음) |
| `bash scripts/sim-charter-check.sh --mode report` PR / main(ec9ce5dd9) | 36 / 36 |
| `git merge-tree --write-tree origin/main 94b0581` | 0 · 충돌 없음 · GitHub #400 MERGEABLE/CLEAN |
| CI #400 | sim-unit SUCCESS · sim-e2e SKIPPED |
| CI #399 | sim-unit · toy/replay · result SUCCESS · sim-e2e SKIPPED |
| `npm ci` (sim) | 1 (잠금 파일 없음) — 시험은 있던 모듈로 돌아 영향 없음 |

## 범용 5항
1 intake 해당 없음 · 2 레인 수 해당 없음(화면 안 바꿈) · 3 whereOf 해당 없음 · 4 단계 사진 해당 없음 · 5 앱 이름 · 경로 통과(POS 경로는 sim/apps/one-shop/** 에만 · 코어 · scripts diff 0 · 헌장 36 = main 36).

## nit
1. "가장 늦은 초안"을 고르므로 안 낸 옛 초안이 다시 보일 수 있음. 2. CI sim-e2e 건너뜀. (#399 에는 3. 하나짜리 앱 "앞" 사진 없음.)

## 이연 순증감
새로 미룬 것 1(이번 head 직접 클릭 미검증) − 끝낸 것 2(CS blocker 1 · CS nit 1 NaN) = **-1**.

## 안전
코드 수정 0 · 커밋 0 · 진짜 LLM/WhatsApp/결제 0 · 실채널 · 8094/8095 · 러너 폴더 · Air 쓰기 0 · 다른 세션 스택엔 GET 만 · 토큰 출력 0.

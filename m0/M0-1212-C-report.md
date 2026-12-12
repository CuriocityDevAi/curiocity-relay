M0-1212-C · 포인트 Rp 0 원인 = (d) · 고칠 곳 = 설계심

## 쉬운 말 결론
- 설계심 시험 DB 에서 **적립 기능이 꺼져 있습니다**(`enabled: false`). 그래서 결제와 번호 확인을 마쳐도 포인트가 쌓이지 않습니다.
- 시험 DB 를 만드는 seed 가 적립을 켜지 않아, 코드 기본값(꺼짐)으로 만들어집니다.
- 켜더라도 확인 화면의 "Current balance" 는 **이번 주문 전까지의 잔액**입니다. 번호를 처음 넣는 주문은 Rp 0 이 정상이고, Rp 32,000 · 1% 라면 적립 화면에서 +Rp 320, 다음 주문 확인 화면에서 Rp 320 이 나와야 합니다.

## 원인 표
| 후보 | 판정 | 근거 |
|---|---|---|
| (a) 이 화면 시점엔 아직 적립 전 | 일부 해당 · 원인 아님 | 확인 화면은 기존 잔액을 보여줌(명세, 아래). 다만 #1 주문 뒤의 #2 확인 화면까지 0 인 것은 이것으로 설명 안 됨 |
| (b) 시험용 QR 대역(수동 카드) 때문에 적립 누락 | 아님(코드 근거) | 정산은 `pp_edc_manual_default` + `bank: SIM-TEST-QR`(`sim/apps/meros-pos-cd/sim.config.json` `standin.settle_as`). 적립액 계산 `lib/loyalty/receipt-preview.ts:129-147` 은 결제수단을 보지 않고 "총액 − 적립금 사용분"만 봄. 현금 결제와의 실측 비교는 미검증(DB 의 두 주문 모두 대역 결제) |
| (c) 적립은 됐는데 조회·표시가 틀림 | 아님 | 적립 거래 0건이라 보여줄 잔액이 없음. 번호 조회는 #1 `first_visit=true`, #2 `false` 로 같은 손님을 찾음. 계좌는 idr 1개 |
| **(d) 적립 규칙이 시험 DB 에서 꺼짐** | **원인** | `loyalty_settings.settings.enabled=false` → `apps/commerce-core/src/lib/loyalty/earn.ts:175` 에서 `loyalty_disabled` 로 즉시 반환. 기본값 `modules/loyalty_settings/service.ts:10`. 적립 전 예상액도 `snapshot-earn.ts:62` 에서 0. `seed/idr-seed.ts` 에 "loyalty" 0건 |

## 시험 DB 실제 상태 (읽기 전용 · `storeport_sim_8094_1797048226` · 시각은 Asia/Jakarta)
손님 `cus_01M9MC5CN2388MBWME8ZY85RZE` · +62813…2480 · `loyalty_consent=true` · 12:38:39 생성

| 주문 | 결제 | 번호 확인 | 금액 | 결제수단 | `metadata.loyalty_earn` | snapshot 잔액 |
|---|---|---|---|---|---|---|
| #1 (completed) | 12:37:20 paid | 12:38:39 confirmed | 32,000 | pp_edc_manual_default (SIM-TEST-QR) | 없음 | 0 |
| #2 (completed) | 16:42:03 paid | 16:43:18 confirmed | 32,000 | pp_edc_manual_default (SIM-TEST-QR) | 없음 | 0 |

- 적립 계좌 `store_credit_account`: 1개(12:38:39 생성) · 거래 `store_credit_account_transaction`: **전체 0건**
- `loyalty_settings`: 1행(scope=store, 12:36:55 생성) = `enabled:false, earn_rate_pct:1, earn_base:paid_non_credit, round_mode:floor, earn_on_balance_tender_only:true`
- `loyalty_audit`: 0건(누가 켰다 끈 기록 없음)
- 데이터 출처: `~/.curiocity/dev-db.env` 가 없어 fallback seed 경로(`scripts/sim-boot-storeport.sh:439-449`)
- Kyu 말풍선 BB-20261212-1643-d80c: 09:43:29Z(16:43:29) · path 53ca02d292 · step 17 · `confirm-panel` → #2 주문 시점과 맞음

## 고칠 곳 제안 (설계심 seed)
- 파일: `curiocity-relay` `sim/apps/meros-pos-cd/seed/idr-seed.ts`
- 내용: `loyalty_settings` 모듈의 `getOrCreateStoreSettings()` 뒤 `settings.enabled=true` 로 갱신. 나머지 값은 기본 유지(1%)
- 크기: 약 10줄 1파일. 원하면 부팅 뒤 `enabled=true` 를 확인하는 단언 추가
- 반영: 상시 서버가 새 코드를 받고 새 시험 DB 로 다시 떠야 함. 이미 끝난 #1·#2 에는 소급 적립이 없음
- 제품 코드(storeport · fork) 수정은 이 증상에는 불필요

## Kyu 판단거리 (이번 원인과 별개 · 제품)
- 적립이 **꺼진 매장**에서도 손님 화면이 번호를 받고 "Current balance Rp 0" 을 보여줍니다(이번 시험 DB 가 그 상태). 꺼졌을 때 무엇을 보일지는 `loyalty-points.md` 전문과 `customer-display.md` 의 잔액·포인트 검색 범위에서 찾지 못했습니다.

## 명세 원문
`specs/screens/customer-display.md:38` (CD-CONFIRM)
> "전화번호를 입력해서 OK 까지 고객이 눌렀는데, 전화번호 입력을 하는 버튼이 나오면 안되지, 그것보다 **입력된 전화번호를 보여주면서 기존 포인트 점수도 보여주고 맞는지 확인하고**, 만약 안맞으면 전화번호를 수정할수 있는 버튼" (11-25 17:23)
> 보여줄 것: "번호 전체 · 현재 포인트 잔액 · `[맞아요]` 큰 버튼 · `[번호 수정]`"

`specs/domain/loyalty-points.md` §1.2
> "적립 trigger = `payment_phase = paid` ∧ `customer_flow.state = confirmed`. 어느 한쪽이라도 아니면 적립 없음."

## 미검증
- 적립을 켠 상태의 재현(다른 포트 서버)은 띄우지 않았습니다. 켠 뒤 +Rp 320 / 다음 확인 화면 Rp 320 은 코드로 계산한 기대값입니다.
- 현금 결제의 적립 실측 비교.
- 운영 · 개발 DB 의 적립 켜짐 여부는 보지 않았습니다.

## 작업 범위
코드 수정 · 커밋 · PR 없음. 8094 시험 DB 는 SELECT 만(read-only 세션), 서버 재시작 없음.

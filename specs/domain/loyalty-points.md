# 로열티 포인트 (적립금 · store credit) — 현재 정답

범위: 주문당 적립/회수, Re-enter(번호 교체) 처리, 나중 연결 PIN, 적립 조건.
금액·사용 규칙(결제수단으로 쓰기)은 § 4 요약.

## 한눈 요약

| 항목 | 규칙 | 근거 |
|---|---|---|
| 적립 조건 | 결제 **성공(paid)** AND 주문당 **1회** AND 손님에게 **전화번호 있음**(§1.4 · 모든 경로) AND 손님 흐름 상태가 **있으면 confirmed**(없으면 확인 없이 적립 · §1.2) | 11-25 17:23 (`ledger/decision-cd-pos-sync-flow-20261125.md:12`) · 11-15 (`ledger/decision-loyalty-20261114.md:39`) · 12-12 21:46 (`ledger/decision-kyu-answers-20261212-2038.md`) |
| 회수(환불 · 취소 · 반품) | **받은 돈 대비 돌려준 돈(포인트가 모자라 덜 돌려준 돈 포함)의 비율만큼** 자동 회수 · 계좌는 0 바닥 · 못 깎은 몫은 돌려줄 돈에서 빼거나 빚(§2) | 자동 회수 · 0 바닥 = 11-16 Q2 (`ledger/handoff-20261116.md:25`) · **일부 환불 비율 규칙 = 오케 기본값 · Kyu 확인 전**(D1) · storeport #557 |
| Re-enter A→B 교체 | **A 에 남은 적립분 전부 회수 + B 적립**(앞선 환불의 몫은 B 에서 차감) · 멱등 · 한 트랜잭션은 아님 | 11-18 (`ledger/decision-cd-ask-phone-20261118.md:13`) · 11-26 (`ledger/decision-kyu-4q-20261126.md:8`) · 구현됨(M0-1126-P · 현행 동작과 차이 §3.3) |
| Re-enter 취소/건너뜀 | **A 그대로** (회수 없음) | 11-18 + #459 ⑤⑥ 보존 |
| 나중 연결 (Order 상세) | **매니저 4자리 PIN** 필수 · PIN 사용 서버 기록 → Admin 조회 | 11-18 (`ledger/decision-cd-ask-phone-20261118.md:5`) |
| 입구 A (결제완료) | **PIN 없음** · 상태 칸 ① Ask phone · ⑤ Ask again · V4-7 Phone entry | 11-18 + 11-24 11:03 (`ledger/decision-pos-ui-approval-20261124.md:7`) |
| 적립 대상 금액 | 실제로 낸 돈(= store credit 사용분 제외) · Admin 설정 | 11-15 (`ledger/decision-loyalty-20261114.md:38`) |
| 적립금 사용 | **결제수단** (bapenda 자카르타 기준) · 전액/부분 모두 · 1회 최대 100%(Admin) | 11-15 (`ledger/decision-loyalty-20261114.md:35-37`) |
| PB1 세금 | **원래 총액에 부과** (store credit 전 금액) | 11-15 (`ledger/decision-loyalty-20261114.md:36`) — 상세 → [tax-pb1.md](./tax-pb1.md) |

---

## 결정 대기 (Kyu 확인 전)

아래 D1 · D2 는 **Kyu 가 정한 적이 없다.** 오케가 고른 기본값이며 12-13 아침에 Kyu 에게 묻는다(`ledger/decision-kyu-answers-20261212-2038.md` "운영 결정" · "정정 (12-13 00:55)").

| # | 질문 | 지금 상태 |
|---|---|---|
| D1 | 일부만 환불하면 포인트를 어떻게 회수할까? | **오케 기본값 · Kyu 확인 전(12-13 아침에 물음)** — 환불한 만큼만 회수(§2.2). 근거 = 11-16 발부문 M0-1116-B 의 "환불액 비례". 코드 = storeport #557(머지) |
| D2 | 취소 · 전액 환불된 주문에 번호를 연결하면 적립을 막을까? | **오케 기본값 · Kyu 확인 전(12-13 아침에 물음)** — 막는다(일부 환불 주문은 남은 만큼 적립). 코드 = storeport #560(열림 · 리뷰 중). `main` `8de2889` 에는 아직 막는 코드가 없다(§2.5) |
| D3 | 적립이 꺼진 매장의 손님 화면에 남는 "Earn loyalty points" 안내 카드를 어떻게 할까? | **Kyu 결정 필요** — 숨김 / 문구만 / 그대로. 지금은 그대로(storeport #556 본문 · §8) |

---

## 1 · 적립 (earn)

### 1.1 Kyu 원문 · 원장 기록

- 2026-11-25 17:23 "**Point earned 의 전제조건은, 결제가 성공이면서, 전화번호를 고객이 확인한 경우에만**" · "**전화번호 확인까지 했는데, 결제가 POS쪽에서 실패하면** Point earned 화면에서는 결제 실패입니다 라는 메세지" (`ledger/decision-cd-pos-sync-flow-20261125.md:12`).
- 2026-11-15 적립 대상 = 실제로 낸 돈(적립금 사용분 제외) · Admin 설정값. 원장의 정리 문장이며 Kyu 원문이 아니다(Kyu 원문은 "1. 동의 2. 동의" · `ledger/decision-loyalty-20261114.md:35` · `:38`).

### 1.2 규칙

- 적립 trigger = paid 이고, 손님 흐름 상태가 있으면 `confirmed` 일 때만. 상태가 없으면 확인 없이 적립(§1.4). `subscribers/loyalty-earn-on-paid.ts:157-170`
- **전화번호 없는 고객은 어느 경로에서도 적립하지 않는다** (POS 게스트 포함 · 정의와 경로 = §1.4). `earn.ts:260-272`
- **캐셔가 직접 붙인 손님 = 확인으로 인정 (확정 · Kyu 2026-12-12 21:46 WIB "인정")** — 조건과 위험은 §1.4 "캐셔 직접 연결".
- **주문당 1회**. 같은 번호로 다시 confirm 해도 **이중 적립 없음**.
- 적립액 = `(실결제 — store credit 사용분) × 적립률(Admin)`. 적립률·최소 사용 금액·소멸 기간 모두 Admin 설정 (`ledger/decision-loyalty-20261114.md:21`).
- 영수증 표기: `Subtotal → PB1 → TOTAL → Store credit −X → Cash/QRIS 잔액 → Credit earned → Credit balance` (`ledger/decision-loyalty-20261114.md:39`).

### 1.3 구현 위치

- 서버 적립 trigger — `storeport/apps/commerce-core/src/lib/customer-flow/orchestrator.ts` (confirm 경로 · `orchestrator.ts:256-303`) · 적립 계산 `lib/loyalty/earn.ts` (`earn.ts:159-167`) · `loyalty` 플러그인 (`@medusajs/loyalty-plugin` 재사용 · `ledger/decision-loyalty-20261114.md:12`).
- CD 적립 패널 — `storeport/apps/customer-display/src/components/cd-sync/EarnedPanel.tsx:39,54,63` (testID: `earned-panel` · `earned-amount`) · selector 선택 = `storeport/apps/customer-display/src/lib/cd-screen-selector.ts:104-105` (`confirmed + paid → earned` · storeport `8de2889`).

### 1.4 "전화번호 있음"의 뜻 · 적용 경로 · 나중 연결

근거 코드는 storeport `main` 의 #557 머지 커밋 `82e6c28` 기준 · `파일:줄` 의 파일은 아래 경로(모두 `apps/commerce-core/src/` 밑).
`earn.ts` = `lib/loyalty/earn.ts` · `phone-id.ts` = `lib/phone-id.ts` · `link-customer-order.ts` = `lib/link-customer-order.ts` · `loyalty-earn-on-paid.ts` = `subscribers/loyalty-earn-on-paid.ts`

**Kyu 결정 (2026-12-12 20:38 WIB · `ledger/decision-kyu-answers-20261212-2038.md`)**

> ⑤ 전화번호 없는 고객은 어느 경로에서도 포인트를 안 쌓을까? A

결정 원장의 ⑤ 행(같은 파일):

> **A** — 전화번호 없는 고객은 Admin · 온라인 · POS 모든 경로에서 적립 없음. "번호 있음" = 인도네시아 휴대폰으로 정규화되는 번호(08… · 62 8…). 이메일만 · 해외 번호(+65…) · 유선(021…) · 앞 0 없는 번호는 번호 없음

#### 정의

주문의 고객이 아래 **둘 중 하나**면 "전화번호 있음"이다.

1. 고객의 `metadata.phone_e164` 에 값이 있다. 이 값은 **다시 검사하지 않는다**(아래 주의). `earn.ts:120`
2. 1 이 아니면, 고객의 `phone` 칸이 있고 번호 정규화(`normalizePhone`)를 통과한다. `earn.ts:121`

고객 기록을 찾지 못하면 "없음"이다. `earn.ts:119`

**주의: Kyu 결정 ⑤ 보다 넓다.** `metadata.phone_e164` 에 값이 있으면 해외 · 유선 · 형식 오류여도 "있음"이다. 검증 없이 이 값을 쓸 수 있는 길이 코드상 있다 · 후속 점검 필요. `earn.ts:120`

정규화를 통과하는 조건 (인도네시아 휴대폰만):

- 빈칸 · `-` · `(` · `)` · `.` · `+` 를 지운 뒤 숫자만 남아야 한다. `phone-id.ts:30-38`
- 앞의 `0062` 는 `62` 로, `620…` 는 `62…` 로 바꾼다. `phone-id.ts:40-44`
- `+62` 로 시작하거나, `62` 로 시작하고 11자리 이상이면 `0…` 으로 바꾼다. `0` 으로 시작하면 그대로 둔다. 그 밖은 탈락. `phone-id.ts:46-56`
- 바꾼 결과가 `08` 로 시작하고 10~13자리여야 한다. `phone-id.ts:58-67`

예시 (리뷰 R0-1212-O 가 실제 API 로 잰 표 · `r0/R0-1212-O-report.md`. 규칙의 정본은 위 코드):

| 고객의 번호 | 판정 | Rp 32,000 · 1% 적립 |
|---|---|---|
| `08…` · `62 812-…` · `0062…` | 있음 | +320 |
| 이메일만 | 없음 | 0 |
| `+65…` (해외) | 없음 | 0 |
| `021…` (유선) | 없음 | 0 |
| `8123…` (앞 0 없음) | 없음 | 0 |

**알려진 한계:** `phone` 칸으로만 판정할 때에 한해 해외 번호 손님은 적립되지 않는다(`phone_e164` 가 있으면 위 주의) — 의도된 동작이며, 바꾸려면 Kyu 결정이 필요하다. `phone-id.ts:46-60`

#### 적용 경로 — 전부

적립은 주문 출처를 보지 않는 공용 함수 `earnForOrder` 하나를 지나고, 번호 검사는 그 안에 있다. `earn.ts:159-167` · `earn.ts:262`

| 경로 | 적립을 부르는 곳 |
|---|---|
| POS 결제 | 결제 capture 이벤트 `payment.captured` — `loyalty-earn-on-paid.ts:172-175` · `loyalty-earn-on-paid.ts:219-220` |
| Admin 주문 (draft → convert → mark-as-paid) | 같은 이벤트 |
| 온라인 카트 (`/store/carts/:id/complete` → capture) | 같은 이벤트 |
| 결제 뒤 번호 연결 (POS · 손님 화면) | `link-customer-order.ts:637-664` |

- 손님 화면 "확인"이 적립을 막는 것은 주문 스냅샷의 손님 흐름 상태가 **있고** `confirmed` 가 아닐 때뿐이다. 스냅샷이나 상태가 없으면(예: Admin · 온라인 주문) 확인 없이 `earnForOrder` 로 간다 — 현행 코드의 동작이다. `loyalty-earn-on-paid.ts:147-170`
- 현재 리포의 Wing(온라인)은 첫 화면뿐이라 온라인 주문을 만드는 앱이 없다. Admin 주문은 지금도 만들 수 있다 (R0-1212-O).

#### 캐셔 직접 연결 = 확인으로 인정 (확정)

Kyu 2026-12-12 21:46 WIB (`ledger/decision-kyu-answers-20261212-2038.md`)

> 인정

- **인정되는 것:** 캐셔가 POS 손님 조회로 **결제 전에** 붙인 손님은 손님 화면의 "Is this you?" 확인 없이 적립한다. POS 는 장바구니(draft 주문)의 손님을 바꾸고(meros-pos `84e3a7e` · `app/customer-lookup.tsx:318` · `app/customer-lookup.tsx:345`), 결제 때 손님 흐름 상태가 비어 있으면 적립된다. `loyalty-earn-on-paid.ts:163-170`
- **번호 조건은 그대로다:** 전화번호 없는 손님은 캐셔가 붙여도 적립하지 않는다. `earn.ts:262-272`
- **손님 화면으로 번호를 받는 길:** 지금처럼 손님이 눌러야 적립. 흐름 상태가 `confirmed` 가 아니면 적립하지 않는다. `lib/customer-flow/transitions.ts:74-78` · `lib/customer-flow/transitions.ts:93-95` · `loyalty-earn-on-paid.ts:164-166`
- **알려진 위험:** 캐셔가 자기 · 지인 번호를 붙여 포인트를 가져갈 수 있다(적립률 1% · 붙인 기록은 남음 — 결정 원장의 설명). 가게가 커지면 다시 정한다.
- **코드 주의 (코드 읽기로는 사실로 보임 · 재현 전):** 코드는 누가 붙였는지가 아니라 흐름 상태로 가른다. 캐셔가 붙였어도 같은 주문의 손님 화면 흐름 상태가 남아 있고 `confirmed` 가 아니면(`entering` · `skipped` · `none` 등) 결제 이벤트에서는 적립하지 않는다. `loyalty-earn-on-paid.ts:163-166` 재현 절차(R0-1213-C):
  1. 새 시험 DB(적립 켬): 번호 있는 손님을 캐셔가 결제 전에 붙이고, 손님 화면에서 입력을 시작만 한 뒤 capture.
  2. 적립 거래 0 · 스냅샷 `customer_flow_state` 확인. 대조: 입력을 안 연 주문은 Rp 32,000 에 +320.
  3. `skipped` · reset(`none`) 으로도 반복하고, 결제 뒤 캐셔가 다시 연결하면 쌓이는지 확인.

#### 나중 연결로 적립되는 조건

번호 없는 상태의 결제는 적립 계좌 · 장부 거래 · 주문의 적립 표시를 남기지 않는다(`earn.ts:260-272`). 그래서 나중 연결이 첫 적립이 되는데, 아래를 **모두** 만족할 때만이다.

1. 입력한 번호가 정규화를 통과한다. `link-customer-order.ts:325-333`
2. **결제 완료**로 판정된다. 다음 중 하나: 주문에 `metadata.receipt_no` 가 있다 · 판매/잔금 영수증 행이 있다 · (환불 기록이 없고) capture 금액이 청구액 이상이다 · 예약 주문은 capture 금액이 있으면 된다. `link-customer-order.ts:187-226` · `link-customer-order.ts:635-642`
   - 영수증 번호가 없는 Admin · 온라인 주문도 capture 금액이 청구액 이상이면 해당한다(#553).
   - 주문 metadata 동시 저장으로 `receipt_no` · 적립 표시가 지워지던 문제는 #553 이 키 단위 저장으로 고쳤다. `lib/order-metadata/patch-order-metadata.ts:37-65`
3. "늦은 연결"(주문 조회 화면에서 연결 · 또는 결제 완료 주문이 생성 10분 초과)이면 **주문 생성일이 오늘(WIB)** 이고 매니저 PIN 이 맞아야 한다. `link-customer-order.ts:359-426`
4. 연결 가능 시간이 안 끝났다: 결제 완료 주문의 최신 스냅샷 `link_open_until` 이 지났으면 거절(409). 스냅샷이나 값이 없으면 이 검사는 통과한다. `link-customer-order.ts:428-460`
   - 시한 = 결제일의 마감 시각(값이 안 넘어오면 22:00 WIB · 이미 지난 뒤의 결제면 23:59). `modules/register_session/lifecycle.ts:514-532`
5. 이 주문의 적립이 장부에 이미 남아 있지 않다. 남아 있으면 손님만 바뀌고 `earn_skipped_reason`(`already_earned` · `already_earned_by_other_customer`)을 돌려준다. 번호 변경으로 회수가 끝난 적립은 세지 않는다. `link-customer-order.ts:246-272` · `link-customer-order.ts:639-642`
6. 적립 기능이 켜져 있다. `earn.ts:197-208`

**주의: 취소 · 환불 여부는 서버가 검사하지 않는다**(POS 화면은 취소 주문에서만 버튼을 숨긴다). `link-customer-order.ts:338-460` · meros-pos `00d4569` `app/orders/[orderId].tsx:978-988`
이 구멍을 막는 수정이 진행 중이다(M0-1212-L · storeport #560 열림 · 진단 M1-1212-M). **막는 규칙은 오케 기본값 · Kyu 확인 전**(결정 대기 D2).

---

## 2 · 회수 (retract) — 환불 · 취소 · 반품 시

근거 코드는 storeport `82e6c28`(#557). 이 절의 `파일:줄` 은 `apps/commerce-core/src/` 밑이다.
`rule` = `lib/loyalty/recover-rule.ts` · `recover` = `lib/loyalty/recover.ts` · `preview` = `lib/loyalty/preview-recover.ts`

### 2.1 Kyu 원문 · 원장 기록

- 2026-11-16 Q2 환불 시 포인트 자동 회수(0 바닥). 인수인계 문서의 정리 문장이며 Kyu 원문이 아니다(`ledger/handoff-20261116.md:25`).
- 2026-11-18 16:58 "추천대로." — 이 답으로 확정된 결정 표: "POS 확인 후 교체 · 기존 번호 적립 회수(11-17 회수 규칙) · 새 번호 적립". 표 문장은 오케의 정리이며 Kyu 원문이 아니다(`ledger/decision-cd-ask-phone-20261118.md`).
- 일부 환불 규칙에는 Kyu 원문이 없다 — §2.2 · 결정 대기 D1.

### 2.2 규칙

- **회수할 포인트 = floor(적립분 × (실제 돌려준 돈 + 포인트가 모자라 덜 돌려준 돈) ÷ 받은 돈) − 이미 회수를 요구한 포인트.** 괄호 안 합은 받은 돈을 넘지 않게 자르고, 결과가 0 아래면 0 이다. `rule:87-95` · `recover:152-160`
  - 쉬운 말: 환불한 비율만큼 포인트를 가져간다. 2개 중 1개면 640 중 320.
  - 덜 돌려준 돈은 앞선 환불분과 이번 분을 모두 더한다. 예: 잔액이 500 모자라 64,000 대신 63,500 을 돌려줘도 640 전부를 회수한 것으로 계산한다(500 은 돈에서 뺐다).
  - "요구한 포인트" = 실제로 깎은 몫 + 못 깎은 몫.
  - **storeport #560 머지 뒤 다시 확인:** 지금(`8de2889`)은 이번에 덜 돌려준 돈을 회수 기록과 refunds 의 차이로 추정한다. #560(열림)은 환불 · 취소 단계가 직접 넘기게 바꾼다.
- **받은 돈 = 결제 captures 합 · 돌려준 돈 = refunds 합.** 세금 · 서비스료가 든 실제 결제액이다. `rule:51-53` · `rule:71-78`
- **주문 합계(`order.total`)는 쓰지 않는다** — 환불하면 Medusa 가 합계를 줄인다. `rule:9-11`
- 적립분 = 이 주문으로 계좌에 실제 들어간 포인트(`loyalty_earn.amount`). `rule:70`
- **취소 · 전액 환불 · 전부 반품 → 적립분 전부 회수(0).** 돌려준 돈에 덜 돌려준 돈을 더하면 받은 돈과 같아지기 때문이다. `rule:92-93` · `recover:152-160`
  - 예외: 반품 환불액이 받은 돈보다 적게 계산되면 그 비율만 회수한다(할인 주문 · §2.5).
- **일부 환불 → 환불한 만큼만.** **오케 기본값 · Kyu 확인 전**(11-16 발부문 M0-1116-B 의 "환불액 비례" · 결정 대기 D1). `rule:92-93`
- **여러 번 나눠 환불해도 끝에 0.** 매번 누적 목표를 다시 계산해 이미 요구한 몫을 뺀다. `rule:80` · `rule:94` · `recover:152-160`
- 같은 환불(`refund_ref` 동일)은 두 번 회수하지 않는다. `recover:132-143`
- **포인트가 모자란 손님:** 계좌는 0 아래로 내리지 않는다(`recover:182-195`). 못 깎은 몫의 정산은 원칙이 둘 중 하나다(예외 §2.5). 쉬운 말: 손님 잔액이 모자라면 환불 · 취소 화면이 확인을 받고, 모자란 포인트만큼 돈을 덜 돌려준다(1포인트 = Rp 1). 확인 없이 처리되는 반품은 모자란 만큼이 빚이 되어 다음 적립에서 갚는다.
  1. 환불 · 취소 화면: 미리보기가 부족분을 알려 주고, 확인하면 돌려줄 돈에서 뺀다. `preview:200-201` · `api/admin/pos/orders/[id]/refund/route.ts:392`
  2. 돈에서 빼지 않은 몫(반품 포함): 손님 **빚**으로 올린다. `recover:154-156` · `recover:202-215`
  - 빚은 다음 적립에서 먼저 갚는다. `lib/loyalty/earn.ts:343-360`
- **실제 회수와 미리보기는 같은 규칙 파일(`rule`)을 쓴다.** `rule:3-4` · `recover:116` · `recover:160` · `preview:161` · `preview:176-179`
- 받은 돈 기록이 없거나 적립 · 손님이 없으면 회수하지 않고 경고 로그를 남긴다. `recover:93-111` · `recover:119-121` · `recover:147-148`
- 회수가 실패해도 환불 · 취소 · 반품은 성공한다(경고 로그만). `workflows/pos-refund/steps/recover-loyalty.ts:38-43` · `workflows/pos-void/recover-loyalty.ts:38-43` · `api/admin/pos/orders/[id]/return/route.ts:437-442`

### 2.3 구현 위치

| 부르는 곳 | `파일:줄` |
|---|---|
| POS 환불 | `workflows/pos-refund/steps/recover-loyalty.ts:33` (연결 `workflows/pos-refund/workflow.ts:78`) |
| POS 주문 취소(void) | `workflows/pos-void/recover-loyalty.ts:33` (연결 `workflows/pos-void/index.ts:112`) |
| POS 반품 | `api/admin/pos/orders/[id]/return/route.ts:431` |
| 번호 변경(§3) | `lib/link-customer-order.ts:282-286` · `lib/link-customer-order.ts:527-531` |

- 회수 함수 `recoverForOrder` = `recover:85`. 미리보기는 환불 · 취소 route 만 부른다(`api/admin/pos/orders/[id]/refund/route.ts:342` · `api/admin/pos/orders/[id]/void/route.ts:371`).
- Medusa Admin 화면의 환불 · 취소에서는 위 함수를 부르는 곳이 없다(**코드 읽기로는 사실로 보임 · 재현 전**). 회수는 누적 기준이라 나중에 POS 환불을 하면 Admin 환불분도 함께 거둘 것으로 읽힌다. 재현 절차(R0-1213-C):
  1. 640 적립한 POS 주문을 Medusa Admin 주문 화면에서 절반 환불.
  2. 손님 잔액 640 그대로 · 주문에 `loyalty_recover` 없음 확인.
  3. 이어서 POS 에서 나머지 환불 → 누적 640 이 모두 회수되는지 확인.
- 테스트 — `storeport/apps/commerce-core/integration-tests/loyalty/m0-1212-i-refund-recover-api.spec.ts` · `refund-recover.spec.ts`.

### 2.4 예시 — 2개 Rp 64,000 · 640 적립 (잔액 부족 없음)

숫자는 `rule` 의 `pointsToRecover` 를 직접 실행해 냈다. "남음"은 손님 전체 잔액이 아니라 이 주문에서 받은 포인트 중 남는 몫이다. 실기 때는 잔액이 "회수" 칸만큼 줄었는지 본다.

| 처리 | 회수 | 남음 | R0-1212-Y 실측(#557 코멘트) |
|---|---|---|---|
| 취소 (전액 환불 · 전부 반품 동일) | 640 | 0 | 0 — 일치 |
| 절반 환불 (32,000) | 320 | 320 | 320 — 일치 |
| 1개씩 두 번 | 320 → 320 | 320 → 0 | 320 · 0 — 일치 (QR 은 §2.5) |
| 절반 환불 뒤 번호 A → B | A 320 · B 적립 640 후 320 | A 0 · B 320 | B 320 · A 0 — 일치 (리뷰가 절반 **반품** 뒤 A→B→A→B 로 잰 값) |
| 위에 이어 나머지 환불 | B 320 | B 0 | 따로 잰 행 없음 |
| 번호 A → B 뒤 절반 환불 → 전액 | B 320 → 320 (A 는 변경 때 640) | A 0 · B 320 → 0 | 따로 잰 행 없음 |

**잔액이 모자란 손님의 예** (640 적립 · 남은 잔액 140). `8de2889` 의 `recoverForOrder` 를 가짜 DB 로 실행한 값이다(실제 DB 아님).

| 처리 | 돌려준 돈 | 회수 요구 (실제 차감 · 빚) |
|---|---|---|
| 전액 환불 · 확인 | 63,500 | 640 (140 · 0) |
| 절반(확인) → 절반(확인) | 31,820 → 31,680 | 320 → 320 (140 → 0 · 0) |
| 절반(확인) → 절반(확인 없음) | 31,820 → 32,000 | 320 → 320 (140 → 0 · 320) |

### 2.5 알려진 한계 (`82e6c28` 기준 · `8de2889` 까지 `commerce-core` 변경 없음 · 고쳐지지 않음)

| 한계 | 일감 |
|---|---|
| 환불과 번호 확인이 겹치면 회수가 어긋날 수 있다 | M0-1212-L 진행 중 |
| 번호를 붙이기 전에 이미 환불한 적이 있는 주문을 다시 환불하면, 돈에서도 빼고 빚으로도 남길 수 있다 | M0-1212-L 진행 중 |
| 취소 · 환불된 주문에 번호를 연결하면 적립된다(일부 환불 주문의 첫 연결은 전체 금액 적립 · `lib/link-customer-order.ts:669-676`) — 막는 규칙은 **오케 기본값 · Kyu 확인 전**(D2) | M0-1212-L 진행 중 (#560 열림) |
| 일부 반품한 주문을 취소하면 남은 돈이 환불되지 않는다 | M2-1212-L 진행 중 |
| 분할 결제에서 가끔 적립이 두 배가 된다 — 원인 미상 | 일감 번호 없음 |
| QR 두 번째 부분 반품이 400 으로 거절된다 | M2-1212-L 이 원인 확인(다른 원인이면 안 고침) |
| 분할 결제 두 번째 반품이 409 로 거절된다 | 위와 같음 |
| 할인 주문 전부 반품은 받은 돈보다 적게 돌려준다(리뷰 실측 64,000 중 57,600 · 포인트도 그 비율만 회수). 반품 환불액 계산 = `workflows/pos-return/steps/compute-refund.ts:48-50` | 위와 같음 |
| 빚을 갚는 데 쓰인 적립분은 그 주문을 환불해도 되살아나지 않는다(코드로만 확인) `lib/loyalty/earn.ts:360` · `rule:70` | 일감 번호 없음 |
| 부족분 차감이 있었던 주문의 번호를 바꾸면 전부 반품해도 새 손님에게 4포인트가 남을 수 있다 | 일감 번호 없음 |
| 미리보기 응답의 `negative_balance_after` 가 실제 빚과 다르다(표시값) `api/admin/pos/orders/[id]/refund/route.ts:358` | 일감 번호 없음 |
| 회수가 실패한 환불은 자동으로 다시 시도하지 않는다 | 일감 번호 없음 |
| A → B 교체 때 A 회수에 실패하면 포인트는 A 에 남고 주문 손님만 B 로 바뀐다. B 에게는 쌓이지 않고, 자동 재시도는 없다(§3.3 · 재현 전) | 일감 번호 없음 |
| Medusa Admin 화면의 환불 · 취소는 그때 회수하지 않는다(§2.3 · 재현 전) | 일감 번호 없음 |
| 캐셔가 붙인 손님이라도 손님 화면 입력이 안 끝난 채면 결제 때 적립되지 않는다(§1.4 · 재현 전) | 일감 번호 없음 |
| 적립을 끈 상태에서 번호를 바꾸면 A 는 회수되고 B 는 적립되지 않는다(코드로만 확인) `lib/link-customer-order.ts:512-531` · `lib/loyalty/earn.ts:197-208` | 일감 번호 없음 |

---

## 3 · Re-enter (번호 교체) — A → B

### 3.1 Kyu 원문 · 원장 기록

- 2026-11-18 16:58 "추천대로." — 이 답으로 확정된 결정 표: "이미 연결된 주문: POS 확인 후 교체 · 기존 번호 적립 회수(11-17 회수 규칙) · 새 번호 적립". 표 문장은 오케의 정리이며 Kyu 원문이 아니다(`ledger/decision-cd-ask-phone-20261118.md`).
- 2026-11-26 22:03 "응 동의" — Re-enter 로 A→B 교체 시 A 회수 + B 적립 (`ledger/decision-kyu-4q-20261126.md:8`).

### 3.2 규칙

- `confirmed(A · 적립됨) → Re-enter → B 확정` 시: **A 에 남은 적립분 전부 회수 → B 에 주문 전체 금액으로 적립 → 앞선 환불의 몫을 B 에서 회수** (멱등 · 적립 기록 누가/언제/어느 주문). `lib/link-customer-order.ts:527-531` · `lib/link-customer-order.ts:666-676`
- **같은 번호 교체(A = B)**: 변화 없음.
- **Re-enter 취소/건너뜀 시**: A 그대로 (= `cancel_entry`/`skip` · #459 ⑤⑥ 보존 테스트).
- 멱등: 같은 요청 두 번 와도 A 이중 회수 · B 이중 적립 없음.
- **A 잔액 부족**: 못 깎은 몫은 A 의 빚이 된다. `lib/loyalty/recover.ts:154-159` · `lib/loyalty/recover.ts:202-215`
- **주의:** 11-18 설계의 "한 트랜잭션"은 현행 코드와 다르다 — §3.3.

### 3.3 구현 위치

- **구현됨(M0-1126-P) · 실기 여부 별도 확인.** 근거는 storeport `82e6c28`. 번호 연결 공용 함수 안에 있다(`lib/link-customer-order.ts`). 적립 = `lib/loyalty/earn.ts` · 회수 = `lib/loyalty/recover.ts` · 손님 화면 confirm = `lib/customer-flow/orchestrator.ts:256-285`.
  - 발동: 결제 완료 주문 · 이전 손님이 있고 새 손님과 다름 · 이전 적립액이 0보다 큼. `lib/link-customer-order.ts:505-517`
  - A 회수: `recoverForOrder` 를 `mode: "all"` 로 부른다 — 주문 총액을 넘기지 않고, 남은 적립분 전부(`ref = reenter:<주문>:<B 손님>`). `lib/link-customer-order.ts:522-542` · `lib/loyalty/recover.ts:157-159`
  - 기록(#553): `loyalty_transfer.entries` 에 이전 · 새 손님과 회수액, `settled_earn_ids` 에 회수가 끝난 적립의 장부 거래 id. 그 뒤 `loyalty_earn` · `loyalty_recover` 표시를 비운다. `lib/link-customer-order.ts:595-620`
  - 저장 순서: metadata 먼저, 손님 교체 다음, B 적립 마지막. `lib/link-customer-order.ts:622-664`
  - **한 DB 트랜잭션이 아니다.** A 회수가 실패해도 손님은 B 로 바뀌고 A 적립은 남는다(B 적립은 `already_earned_by_other_customer` 로 막힘 · **코드 읽기로는 사실로 보임 · 재현 전**). `lib/link-customer-order.ts:561-567` · `lib/link-customer-order.ts:625-641` 그 뒤에는 이전 손님이 B 로 보여서 같은 B 를 다시 확인해도 회수를 다시 시도하지 않는다(코드 주석 "재시도 가능"과 다름). 재현 절차(R0-1213-C):
    1. 새 시험 DB: A 가 640 적립한 주문에서 store credit 차감이 한 번 실패하게 시험 코드로 주입.
    2. B 로 연결 → 주문 손님 B · A 잔액 640 · B 적립 0 · `earn_skipped_reason` 확인.
    3. 주입을 풀고 B 재확인 → A 가 그대로인지, 이어서 환불하면 어느 계좌에서 빠지는지 확인.
  - B 몫: 회수 장부를 비운 뒤 B 에게 적립하고, 앞선 환불이 있으면 `mode: "catch_up"` 으로 그 몫을 거둔다. `lib/link-customer-order.ts:654-664` · `lib/link-customer-order.ts:666-676` · `lib/loyalty/recover.ts:160-171`
- 테스트 — `storeport/apps/commerce-core/integration-tests/pos/cd-pos-sync-v4.spec.ts` ⑦ 기대값 변경 + 멱등 케이스 1개 · ⑤⑥ (취소·건너뜀 = A 그대로) 그대로 통과.

---

## 4 · 사용(store credit as payment)

### 4.1 Kyu 원문

- 2026-11-15 05:52 "일단 전액 사용 가능 하다는것은, 결제금액의 부분사용도 가능하다는 말이지? Admin 설정은 기본값 100%에 동의함." · "1. 동의 2. 동의" (`ledger/decision-loyalty-20261114.md:35`).

### 4.2 규칙

- 적립금 = **결제수단** (Bapenda 자카르타: 루피아 바우처 결제분도 PBJT 과세표준에 포함).
- PB1 은 **원래 총액**에 부과 (store credit 차감 **전** 금액 기준) — 상세 [tax-pb1.md](./tax-pb1.md).
- 전액 / 부분 사용 모두 가능. 1회 최대 사용 비율 **기본 100%** (Admin).
- 세금 계산 방식 Admin 설정: 기본 "결제수단(세법 기준)" · "할인" 옵션은 세무사 확인 후 전환용.
- 적립금은 나눠결제 **2-tender 한도와 별도** 처리(기술 결정 · 오케 · `ledger/decision-loyalty-20261114.md:40`).

---

## 5 · 입구 A/B (PIN 유무)

### 5.1 입구 A — 결제 완료 직후

- 위치: Payment successful 화면 상단 상태 칸 (①·⑤) + V4-7 Phone entry 칩.
- **PIN 없음**.
- 근거: 11-18 (`ledger/decision-cd-ask-phone-20261118.md:10`) + 11-24 11:03 (`ledger/decision-pos-ui-approval-20261124.md:7`).

### 5.2 입구 B — Orders → 주문 상세 Link customer

- 위치: 주문 상세 하단 `Link customer` 버튼 (옆 Phone entry 는 PIN 없음 — V4-7).
- **매니저 4자리 PIN 필수**.
- 사용 범위: 추후 Order 를 찾아 번호를 다는 경우 (= "나중 연결") → **같은 날** 주문만.
- PIN 사용 기록: 서버 저장 → Admin "Manager PIN" 화면 (날짜별 · 기능 · 주문번호 · 금액 · 시각 · 캐시어 조회) · `ledger/decision-cd-ask-phone-20261118.md:5,13,16`.
- 구현: `fork/components/orders/LateLinkCustomerSheet.tsx` · `fork/app/orders/[orderId].tsx:1047-` `<LateLinkCustomerSheet .../>` (meros-pos `00d4569`) (M0-1118-L) · PIN 서버 기록 = M2-1118-N.

### 5.3 왜 두 개를 둠

- 입구 A = 현장 캐셔가 **그 자리에서 손님 번호를 받는** 흐름 — 번호를 안 넣고 가는 경우 손해를 막기 위해 짧은 경로.
- 입구 B = 캐셔가 **과거 주문에 번호 달기** 흐름 — 자기 친구 번호로 포인트 돌리는 **오용 방지** 목적으로 PIN 필수 (Kyu 11-18 16:58).

---

## 6 · 실기 여부

| 항목 | 상태 |
|---|---|
| 적립(paid + confirmed) | 실기 완료 |
| 환불 자동 회수(11-17) | 실기 완료 (M2-1116-D · 옛 계산). #557 의 새 계산은 자동 시험 · 리뷰 실측만 · **실기 미확인** (기대값 = §2.4) |
| Re-enter A→B 이동 | 구현됨(M0-1126-P) · 실기 여부 별도 확인 |
| PB1 10% 폴백 제거 | 구현됨(M0-1126-P) · 실기 여부 별도 확인 — `apps/customer-display/app/index.tsx:167` |
| 나중 연결 PIN · Admin 조회 | 구현 완료 (M0-1118-L · M2-1118-N) |
| 손님 번호 입력 입구 A | 11-26 V4-7 Phone entry 진행 중 (`#276` 머지 완료 · `#454` 머지 완료) |
| R2 Admin 설정 시뮬레이션 게이트 | 발부 대기 (`ledger/decision-loyalty-20261114.md:44-45`) |

---

## 8 · 적립 꺼짐 (`enabled=false`)

- 결정: Kyu 12-12 17:31 "너 말이 맞아. 적립이 꺼진 매장에서는 번호 입력 요청 자체를 안띄우는게 맞아." (`queue/m2/M2-1212-F.md` · `R093`)
- 상태(12-13): 서버 깃발(storeport #554 `372f77a`) · 손님 화면(storeport #556 `8de2889`) · POS(meros-pos #351 `00d4569`) **머지됨 · 실기 미확인**. 서버가 번호 요청을 거절(storeport #558) · 결제 10초 뒤 서버가 손님 화면 자리를 자동 해제(storeport #561)는 **열림**. 안내 카드는 결정 대기 D3. 상세 대사표 = [`plans/loyalty-off-no-phone-20261212.md`](../../plans/loyalty-off-no-phone-20261212.md)
- 지금 스위치는 매장별이 아니라 **브랜드 공통**(`loyalty_settings.enabled`). `lib/loyalty/snapshot-earn.ts:53-58`
- 서버는 스냅샷 응답과 POS 설정 응답에 `loyalty_enabled` 를 싣는다. 꺼짐이면 스냅샷의 `customer_flow.actions` 를 비운다. `lib/loyalty/snapshot-earn.ts:119-126` · `api/admin/pos/settings/route.ts:86`
- **필드 없음 = 켜짐** — 앱은 `loyalty_enabled === false` 일 때만 숨긴다. `types/customer-display.ts:255-257`
- Kyu 2026-12-12 20:38 (`ledger/decision-kyu-answers-20261212-2038.md`): "Q1 : A / Q2 : A / Q3 : A".

| 항목 | 규칙 |
|---|---|
| 손님에게 번호 입력 요청 | **띄우지 않음**(손님 화면 버튼·자동 키패드·POS 요청 버튼 모두) — 확정 |
| 적립 | 없음(기존 `loyalty_disabled` · `earn.ts:197-208`) · 만료 실행은 꺼짐이면 아무것도 하지 않음(`lib/loyalty/expiry-runner.ts:78-85`) · 환불 회수는 꺼짐이어도 돈다(설정을 보지 않음 · `lib/loyalty/recover.ts:85-121`) |
| 쌓여 있는 잔액의 **사용** | 잔액은 지우지 않고 보관(Q1 A) · POS 사용 기능은 아직 없음 — 만들 때 다시 정함 |
| 캐셔의 Link customer(직접 입력) | 유지 — 손님 화면으로 번호를 요청하는 길만 숨김(Q2 A) |
| 결제 도중 설정 변경 | 즉시 반영(Q3 A) · 서버는 캐시 없이 읽음 `lib/loyalty/snapshot-earn.ts:51-58` |

---

## 7 · 변경 이력

- 2026-11-14 ~ 15: 로열티 라운드 C 재설계 — 적립금(store credit) · 고객용 앱 · 적립금 결제수단 (`ledger/decision-loyalty-20261114.md`).
- 2026-11-16: 환불 시 자동 회수 · 0 바닥 (Q2 · `ledger/handoff-20261116.md`).
- 2026-11-17: 회수 규칙 구현.
- 2026-11-18: 입구 A(PIN 없음) + 입구 B(PIN 필수) + 나중 연결 "같은 날" 제한 · PIN 서버 기록 · Admin 조회 (`ledger/decision-cd-ask-phone-20261118.md`).
- 2026-11-25: 적립 조건 = paid ∧ confirmed · 실패 시 "결제 실패" 메시지 (`ledger/decision-cd-pos-sync-flow-20261125.md:12`).
- 2026-12-12 17:31: 적립 꺼짐 = 번호 입력 요청 안 띄움(§ 8 · `R093`).
- 2026-11-26 22:03: Re-enter A→B 이동 Kyu "응 동의" → M0-1126-P (`ledger/decision-kyu-4q-20261126.md:8`).
- 2026-12-12 20:38: 전화번호 없는 고객은 모든 경로에서 적립 없음 (Kyu 결정 ⑤ A · `ledger/decision-kyu-answers-20261212-2038.md` · storeport #552 `c1f8413`).
- 2026-12-12 21:46: 캐셔 직접 연결 = 확인으로 인정(Kyu "인정") · 사후 리뷰 R0-1212-T 6건 반영 · 코드 기준 storeport `372f77a`(#553 · #554) · 환불 · 회수 부분은 storeport #557 머지 뒤 갱신 (M1-1212-O).
- 2026-12-12: 환불 · 회수 절을 storeport `82e6c28`(#557 · 받은 돈 대비 돌려준 돈 비율)로 갱신 · 예시 표 · 알려진 한계 추가 · 번호 연결 `파일:줄` 갱신 (M1-1212-P).
- 2026-12-13: Kyu 가 하지 않은 말을 Kyu 결정으로 적은 것을 바로잡음(일부 환불 · 취소 · 환불 주문 차단 → 결정 대기) · Kyu 원문 인용을 원장과 대조 · 회수 식에 덜 돌려준 돈 추가 · §8 구현 상태 갱신 (M1-1213-A · R0-1213-C).

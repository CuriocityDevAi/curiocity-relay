e2e 기존 실패 6건 · 제품 버그 1 · 테스트 낡음 2 · 환경 0 · 타이밍 3 · 시작 커밋 c3c5c89 (fork#312 M1-1129-H) + storeport a278e5dc (M0-1129-F)

진단 범위: fork CI run 46390054794(CI) 의 e2e · case 1 (실서버) 동반 run 46390054799 — PR#325 (feat/M1-1130-W-sim-testids · testID 6개 추가, 동작 변경 없음) 가 PR 열린 상태에서 e2e 6건 fail. 러너 로그 외 코드 접근만 사용.

## 뿌리 요약
- storeport **M0-1129-F(#495 · 78816f65)** + **M0-1129-H(368b0dc7 · a278e5dc)** 가 "손님 화면 점유 규칙 서버 상태 모델" 을 도입 (2026-11-29). ledger/decision-cd-occupancy-20261129.md + addendum 규칙 7·12 — "진행 중/끝남/released" 상태 머신, 자동 타이머 삭제, finished occupant 자동 넘김 = "상품 있는 다른 active 카트" 트리거.
  → 이때부터 case1c (earned-panel 30s 유지) 가 단독 fail.
- fork **M1-1129-H(c3c5c89 · 2026-11-30 06:18 +0700)** 가 POS 쪽을 맞춤: next-customer 버튼 삭제 · Hand over = fulfillOrder + request-cd-release · 결제 완료 화면 reset-cd 아이콘 · payment lock. 같은 커밋이 `m1-1129-e-success-buttons.spec.ts` 신설, `m3-1129-c-handover.spec.ts` 와 `sequential.spec.ts` 어설션 교체.
  → 이때부터 나머지 5건 fail.

## 건별 표

| # | 건 (파일:줄) | 실패 메시지 | 기대 vs 실제 | 뿌리 분류 | 근거 (file:line · 커밋) | 수정 방법 제안 (한 줄 · 제안자) |
|---|---|---|---|---|---|---|
| 1 | case1c-existing-customer.spec.ts:49 (line 150 실패) | `earned-panel toBeVisible` timeout 8s · 25s wait 후 패널 사라짐 | 기대 "earned-panel 30s+ 유지(confirmed 가드)" · 실제 "confirmed_at+5s → occ='finished' → 어느 시점 released/누락" | **b 테스트 낡음** — Kyu 2026-11-29 decision-cd-occupancy addendum 규칙 7+12 가 "finished after 5s · 자동 타이머 삭제 · next cart/reset icon 로만 released" 로 모델 교체, #480 A3 전제의 "earned-panel 30s 유지" 전제가 무효 | storeport/apps/commerce-core/src/modules/register_session/lifecycle.ts:220-228 (confirmed+5s→finished) · ledger/decision-cd-occupancy-20261129.md 규칙 7 + addendum 규칙 12 · 시작 = storeport 78816f65+368b0dc7 (2026-11-29) | 테스트 어설션을 "0-5s earned 보임 · 5s+ 이후 finalizeRelease 미발화(다른 active 카트 없음) 로 occupant 유지" 로 재작성. 수정자: case1c 소유 (M2-1128-F 작업자) + Kyu 승인 |
| 2 | m1-1129-e-success-buttons.spec.ts:56 (line 94 실패) | `cdPage.getByTestId("main-screen") toBeVisible` timeout 30s · reset-cd icon 클릭 뒤 CD 전환 안 됨 | 기대 "reset icon → release-cd → CD 즉시 main-screen" · 실제 "CD 는 payment-success 유지" | **a 제품 버그 (후보 d 타이밍)** — release-cd route 는 상태 무관 `cd_released_at=now` 즉시 세팅인데 CD 가 안 바뀜. API 미발화 또는 CD 폴링이 released 를 못 읽음 가능성 | storeport/apps/commerce-core/src/api/admin/pos/registers/[id]/release-cd/route.ts (즉시 released) · agilo-medusa-pos-fork/components/customer-display/CustomerPhoneStatus.tsx:255-275 (RotateCcw 핸들러 · fork#312) · 시작 = c3c5c89 (신 spec, 한 번도 초록 안 됨) | artifact trace.zip 로 release-cd 응답 확인 · CD 측 snapshot poll cadence(polling 10s→1s dee2713 는 POS 쪽만) 와 released_at 반영 경로 확인. 수정자: fork#312 저자 |
| 3 | m3-1129-c-handover.spec.ts:56 (line 115 실패) | `cdPage.getByTestId("main-screen") toBeVisible` timeout 30s · Hand over 뒤 전환 안 됨 (retries×2 다 fail) | 기대 "earned 뒤 Hand over → 5s → finalize → released → CD main-screen" · 실제 "earned-panel 유지 또는 전환 안 됨" | **d 타이밍 (b 겸함)** — Hand over 클릭이 confirmed_at+5s 창 안에 떨어지면 `requestCdReleaseForOrder` 는 cd_release_requested_at 만 세팅, cd_released_at 은 `finalizeReleaseRequestsForRegister` 다음 폴에서야 승격. 다른 active 카트 없으므로 서버 자동 넘김 트리거도 off (shouldAutoReleaseFinishedOccupant=false) | storeport/apps/commerce-core/src/modules/register_session/service.ts:1680-1694 (occ in_progress → cd_released_at null) · 1760-1776 (finalize path 2 조건 = 다른 active+items) · agilo-medusa-pos-fork/app/checkout/success/[orderId].tsx:198-204 (onHandOver · fork#312) · 시작 = c3c5c89 | 테스트가 Hand over 전 earned-panel 뒤 6-8s 추가 wait → finished 상태 보장, 또는 server 쪽 request-cd-release 가 confirmed_at 5s 창을 setTimeout 으로 즉시 release 승격. 수정자: fork#312 저자 (test side) OR storeport M0-1129-F/H 저자 (server side) |
| 4 | sequential.spec.ts:79 (line 104 실패 · 3-5) | `cdPage.getByTestId("main-screen") toBeVisible` timeout 15s · Hand over 뒤 전환 안 됨 (Order A · 번호 미입력) | 기대 (파일 주석 87-89줄) "flow.state='none' → 서버는 finished 로 즉시 → request-cd-release 호출로 released → CD main-screen" · 실제 "phone_entry_open=true 라 occ=in_progress · released 안 됨" | **b 테스트 낡음** — 테스트 주석의 서버 동작 추정이 틀림. `deriveCdOccupancy`(lifecycle.ts:244-250) 는 flow=none 일 때 isPhoneEntryOpen 분기로 in_progress. Order A 결제 직후 phone_entry 창은 열려 있음 (link_open_until 이 지나지 않음) | storeport/apps/commerce-core/src/modules/register_session/lifecycle.ts:244-250 (flow=none · isPhoneEntryOpen → in_progress) · 150-170 (isPhoneEntryOpen 창) · 테스트 주석 e2e/cd-pos/sequential.spec.ts:86-89 · 시작 = c3c5c89 | Hand over 대신 "release-cd (register 세션 강제 해제 · rule 6 reset icon 과 동일 경로)" 를 호출해 flow=none 에서도 즉시 CD 초기화. 또는 서버의 request-cd-release 가 flow=none 인 occupant 는 즉시 released 로 승격. 수정자: fork#312 저자 + Kyu (규칙 10 "flow=none 손님 Hand over 시 즉시 released" 확정) |
| 5 | sequential.spec.ts:160 (line 177 실패 · 3-6b) | `checkout-pay-cash.click` TimeoutError 5s · 9×retry, element not visible/enabled/stable | 기대 "결제수단 화면 중" · 실제 "checkout-pay-cash 클릭 불가 상태 (아마 payment lock UI 가 가리거나 CD 점유 잔류로 button disabled)" | **d 타이밍 (혹은 c 세션 잔류)** — 앞 3-5 테스트가 Order A Hand over 를 in_progress 로 남기고 끝남 (문제 4). 같은 register_session 이 재사용되므로 3-6b 시작 시 payment_locked=true 상태 가능 — fork#312 가 추가한 `paymentLocked useMemo`(tender-cash:107-115)+`disabled`(:462-498) 적용 | agilo-medusa-pos-fork/app/checkout/tender-cash/[draftOrderId].tsx:107-115 · 462-498 (paymentLocked · fork#312) · pos-cd-sync.yaml PAY-OCC-NEXT-CART-LOCK-01 · 시작 = c3c5c89 | sequential.spec.ts beforeEach 에 `next-customer` POST(또는 신 `release-cd` POST) 로 register_session 강제 초기화 — m1-1129-e-success-buttons.spec.ts:33-39 패턴 그대로 복제. 수정자: fork#312 저자 |
| 6 | sequential.spec.ts:196 (line 62 실패 · 3-6c payOneOrderCash 안) | `checkout-pay-cash.click` TimeoutError 5s · 같은 패턴 | 동일 (3-6c · payOneOrderCash 헬퍼 안에서 실패) | **d 타이밍 (혹은 c 세션 잔류)** — 건 5 와 같은 뿌리 (앞 테스트 3-5 잔류) | 동일 근거 | 동일 수정 (beforeEach 에 세션 초기화) · 수정자: fork#312 저자 |

## 집계

- 실패 6건 · 제품 버그 **1** (건 2) · 테스트 낡음 **2** (건 1·4) · 환경·데이터 **0** · 타이밍 **3** (건 3·5·6)
- 공통 시작 커밋: **c3c5c89** (fork#312 · M1-1129-H · 2026-11-30 06:18 +0700). 건 1 만 그보다 앞선 storeport **a278e5dc**/**368b0dc7**/**78816f65**(2026-11-29 M0-1129-F/H).
- 마지막 초록 fork run: **46236075873** (2026-11-29T07:01:22Z · storeport 9f974d5d · 8 passed). m1-1129-e-success-buttons.spec.ts 는 그 뒤 신설.

## 결정·명세 추적 (낡은 기대 근거)

- `relay/ledger/decision-cd-occupancy-20261129.md` + `-addendum.md` — Kyu 2026-11-29 12:21/12:25/12:31 WIB 결정. 규칙 6/7/10 · addendum 규칙 11/12. "earned-panel 유지 5초 · 끝나면 다음 카트로 이양 · 자동 타이머 삭제".
- `relay/specs/flows/pos-cd-sync.yaml` PAY-OCC-HANDOVER-PROG-01 / PAY-OCC-HANDOVER-FIN-01 / PAY-OCC-RESET-ICON-01 (status=결정됨 · changed_by=M2-1130-Q · verify="실기 필요") 가 신 규칙 반영. **그러나 fork e2e 3건 (handover · success-buttons · sequential 3-5) 은 이 verify 구문 전제와 어긋나는 즉시-main-screen 가정으로 작성됨** — spec 과 테스트 간 어긋남이 뿌리.
- `relay/ledger/decision-success-buttons-20261129.md` 는 "Next customer 삭제" 그대로 유지 · "Hand over → Sell + 손님 화면 자동 초기화" 는 **-cd-occupancy addendum 이 대체** (명시 overlap).

## 다음 허브가 알아야 할 것

1. e2e 6건은 PR#325 과 무관 — 상단 리포트 대사 그대로 "별도 수정 티켓 필요". fork#312 저자가 소유.
2. 건 2 (reset icon) 는 유일한 제품 버그 후보 — 아직 artifact trace.zip 로 확정 전. 다른 5건은 테스트/spec 보수로 해소 가능.
3. 머지 조건은 리뷰 + CI 초록 (Kyu 고정 규칙). e2e-cd-pos 는 PR CI 에 포함되나 **별도 workflow (e2e-cd-pos.yml · run id 뒤 4) 로 분리**되어 있고 PR 상 required check 포함 여부 확인 필요.
4. 수정 티켓 범위 권장: (A) fork#312 저자에게 sequential beforeEach 세션 초기화 · handover 5s wait 또는 서버 측 즉시-release 분기 · reset-icon artifact 분석 3건 묶음, (B) case1c 는 별도 (test rewrite + Kyu 재확인).
5. storeport 측 가능 보완: `request-cd-release` 가 confirmed_at 5s 도달 시 자동 승격 (현재 다음 폴링에서 finalizeReleaseRequestsForRegister 로 승격) — 테스트 timing 완화.
6. PR#325 자체는 testID 6개 추가 (동작 변경 없음) — e2e 통과 강제보다 non-blocking 처리 또는 require 목록에서 e2e-cd-pos 제외 검토가 Kyu 판단 대상.
7. 분기 참조: fork `feat/M1-1129-H-cd-occupancy-pos` / `feat/M1-1129-K-clean-slate-cd-tests` 가 이 지점 후속 작업 — 소유자 확인.

범위·보존: 운영 서버·DB 미접근 (CI 로그·코드만) · CI 재실행 0회 · iMac dispatch · 러너 폴더 변경 · /loop · 깨우기 모두 없음. 리포트 1회 저장.

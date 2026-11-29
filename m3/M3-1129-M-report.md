# M3-1129-M 리포트 — fork e2e-cd-pos 리허설 빨강 원인 2건 (진단 전용)

**A 원인 (확정)** `case1c-existing-customer.spec.ts:149-150` 는 적립 완료 후 `T.postEarnedWait=25s` 를 대기한 뒤 `earned-panel` 가 여전히 보일 것으로 기대하지만, 2026-11-29 점유 규칙(decision-cd-occupancy #495·#497 — rule 1: Points earned 5s 경과 = "끝남" → 자동 초기화)으로 earned-panel 는 5s 경과 시 다음 카트 또는 main-screen 으로 전환되는 것이 맞는 동작 — **(가) 테스트가 옛 규칙을 기대**.

**B 원인 (확정 · Hand over 는 미도달)** fork#312 run 46270447359 의 `m3-1129-c-handover.spec.ts:66` 는 3회 재시도 모두 **본 테스트 자신의 두 번째 카트에서 `checkout-pay-cash` 가 `[disabled]`** 로 click timeout — 앞 테스트(case1 등)가 남긴 `cd_occupant.state='in_progress'` 가 자동 해제되지 않아 M1-1129-I 의 `paymentLocked` 가드가 규칙 3 그대로 잠금. 테스트가 Hand over 단계까지 가지 못하므로 `request-cd-release` 발사 여부는 이 run 의 trace 로는 확정 불가 (기존 M1-1129-I 코드·유닛에서 호출 확인됨) — **(e) 앞 케이스 상태 오염**.

---

## 조사 범위 · 증거

- 아티팩트: `/tmp/M3-1129-M-evidence/run-46275522465` (master) · `/tmp/M3-1129-M-evidence/run-46270447359` (fork#312)
- 원장: `ledger/decision-cd-occupancy-20261129.md` · `-addendum.md` · `-k2k4.md`
- 선행 분석: `m1/M1-1129-I-report.md` · `m1/M1-1129-J-report.md`
- storeport 상관 커밋: `78816f658a` M0-1129-F P1 (#495) · `368b0dc730`/`e409e7e84a` M0-1129-H P2 (#497)

---

## A. master 리허설 빨강 — `case1c-existing-customer.spec.ts:49`

### 실패 지점 · 그 시각 손님 화면이 그린 것

run `46275522465` (2026-11-29 14:55 WIB · fork HEAD 4c7a7a07 · storeport 7c46cda7).
실패: `e2e/cd-pos/case1c-existing-customer.spec.ts:150` — `expect(getByTestId('earned-panel')).toBeVisible` 8s timeout · element not found.

`error-context.md` Page snapshot (case1c retry0 — 유일 attempt):

```yaml
- text: "#3 Your order 1× Medusa Sweatshirt Rp 10 Subtotal Rp 10 TOTAL Rp 10 + Earn loyalty points"
- button "Enter phone number →" [disabled]
- text: Earn points on every purchase
```

즉 25s 대기 뒤 CD 는 **earned-panel 가 아니라 "#3 주문 요약 · Enter phone number [disabled]"** — 손님 화면이 규칙 1 에 따라 "released" 로 넘어간 뒤 그린 pos-waiting(또는 cart preview) 뷰. "#3" 는 case1c 가 직접 결제한 Order #3 의 요약.

### 시간순 표 (case1c:49 테스트 내부)

| 흐름 | 테스트 줄 | 코드 상 기대 | 실제 (run 46275522465) |
|------|-----------|--------------|------------------------|
| 결제 성공 | :86 `payment-success` | `T.settle=15s` 내 노출 | 노출 ✓ (log 상 통과) |
| CD keypad | :90 | 노출 | 노출 ✓ |
| 번호 입력 · OK · Correct | :92-129 | confirming → earned | 통과 ✓ (earned-panel 등장 로그) |
| earned-amount `+Rp…` | :135-138 | `T.visible=8s` 내 포맷 확인 | 통과 ✓ |
| `waitForTimeout(25s)` | :149 | 25s 대기 | 25s 대기 완료 |
| **`earned-panel` 재검증** | :150 | 여전히 visible | **element not found (8s timeout)** → **FAIL** |
| `main-screen` 부재 | :152 | not visible | (도달 못 함) |

(trace 를 Playwright trace viewer 없이 직접 열지 못해 snapshot 요청/응답의 `cd_occupancy_state`·`customer_flow_state` 시간순 추적은 **미확인**. 테스트 수준 증거는 위 표로 충분.)

### 판정 — (가) 테스트가 옛 규칙을 기대 (확정)

- 규칙상 맞는 화면: Points earned 노출 **5s 경과 → "끝남" → 즉시 초기화**(rule 1·9·15). 대기 중인 다음 카트가 있으면 그 카트로, 없으면 main-screen. 25s 뒤에는 당연히 earned-panel 아님.
- 테스트는 2026-11-28 storeport #480 `isPostSettlementStale 'confirmed' 가드` 회귀를 막기 위한 것으로 작성됨 (코멘트 :11-15). #495·#497 로 점유 규칙 자체가 교체된 지금은 **그 가드 자체를 재해석**(earned-panel 유지 ≠ 올바른 동작).
- 실패 화면의 "Enter phone number [disabled]" 는 `paymentLocked` 가 없는 fork master 에서도 CD 측 pos-waiting 패널 — 규칙에 부합.

### 언제부터 빨간가 · 그 전 storeport 커밋

master 최근 runs (CuriocityDevAi/agilo-medusa-pos-fork, workflow `e2e-cd-pos`):

| databaseId | createdAt (UTC) | 결과 | fork HEAD | storeport |
|---|---|---|---|---|
| 46275522465 | 2026-11-29T14:55Z | **FAIL** | 4c7a7a0 | 7c46cda7 (M0-1129-J · 위에 H·I·F 포함) |
| 46241974360 | 2026-11-29T08:18Z | cancelled | 01e9b78 | a278e5dc (M0-1129-H 테스트 커밋 포함) |
| 46241962264 | 2026-11-29T08:18Z | **FAIL** | 01e9b78 | a278e5dc (parent=`368b0dc730` M0-1129-H P2 "서버 자동 넘김") |
| 46236075873 | 2026-11-29T07:01Z | **success** | 01e9b78 | 9f974d5d (M0-1129-F pickBestSnapshot rank 1.5 · P2 전) |
| 46235382569 | 2026-11-29T06:51Z | success | 01e9b78 | 60ef61a0 (P1 머지 전) |
| 46234238639 | 2026-11-29T06:36Z | FAIL | 01e9b78 | f504154d (중간 상태 · 별건) |

- **master 첫 빨강(점유 규칙 전환 때문)**: run `46241962264` at 08:18 (storeport parent = `368b0dc730` M0-1129-H P2 · 2026-11-29 08:14) · 로그 확인: `case1c-existing-customer.spec.ts:49 earned-panel not found` 동일 오류.
- **그 직전 녹색**: run `46236075873` at 07:01 (storeport `9f974d5d` M0-1129-F pickBestSnapshot rank 1.5 · P2 전).
- **원인 커밋**: storeport `368b0dc73045749646fe87527ec570bebecff85a` — "feat(cd): M0-1129-H — 손님 화면 점유 P2 (서버 자동 넘김 · 타이머 삭제 · 이어쓰기 · 영수증 머리)" · 2026-11-29 08:14:22Z. 이 커밋이 PR#497 로 머지된 **e409e7e84a** 가 master 를 깎은 시점.

---

## B. fork#312 리허설 빨강 — `m3-1129-c-handover.spec.ts:56`

run `46270447359` (2026-11-29 14:05 WIB · 브랜치 `feat/M1-1129-H-cd-occupancy-pos` HEAD 846c65e · storeport `e409e7e84a` M0-1129-H P2).

### 테스트가 실제로 어디서 멎었는가 (3회 attempt 전원 동일)

| attempt | 디렉토리 | 멎은 줄 | 오류 |
|---|---|---|---|
| retry0 | `…chromium-retry2` | `m3-1129-c-handover.spec.ts:66` | `getByTestId('checkout-pay-cash').click` timeout 5s · 버튼 `[disabled]` |
| retry1 | `…chromium-retry1` | 동일 :66 | 동일 · `[disabled]` |
| final  | `…chromium` (suffix 없음) | 동일 :66 | 동일 · `[disabled]` |

`error-context.md` Page snapshot (세 attempt 모두 거의 동일):

```yaml
- "Order #6"   # 앞 테스트가 남긴 수신 영수증 — 이 테스트 전 결제 번호
- "Thank you"
- Enter your phone number · "08"
- button "OK" [disabled]       # CD keypad — 숫자 미입력 상태
- button "Skip"
```

즉 **본 테스트가 두 번째 카트 결제를 시도하는 시점**(`checkout-pay-cash` click)에, CD 는 **앞 테스트의 Order #6 영수증 + 번호 입력 중** 상태를 그대로 그리고 있음. POS 는 `paymentLocked` 로 결제 버튼을 잠그고 있어 click 이 5s timeout.

### 시간순 표 (run 46270447359)

run log (`gh run view --log-failed`):

| 시각 (UTC) | 이벤트 | 결과 |
|------------|--------|------|
| 14:05:29 | `Running 9 tests using 1 worker` | — |
| 14:05:41 | case1.spec.ts 완료 (12.3s) | ✓ earned-panel 통과 로그 |
| 14:05:51 | case1b.spec.ts 완료 (9.0s) | **✘ `checkout-pay-cash` [disabled]** — case1 종료 10s 뒤 |
| 14:06:36 | case1c-existing-customer.spec.ts (44.0s) | ✘ 동일 `checkout-pay-cash` [disabled] |
| 14:06:41 | m1-1129-e-success-buttons retry0 (4.5s) | ✘ `resetBox.width 18 < 32` (별건 — M1-1129-I 에서 `846c65e` 로 수정했지만 run 당시엔 SuccessReceiptAnim 겹침으로 여전히 width 18) |
| 14:06:46 · 14:06:51 | m1-1129-e retry1·2 | ✘ 동일 |
| 14:07:01 | m3-1129-c-handover.spec.ts retry0 (9.2s) | **✘ `checkout-pay-cash` [disabled]** |
| 14:07:11 | retry1 (9.2s) | ✘ 동일 |
| 14:07:20 | retry2 (9.2s) | ✘ 동일 |
| 14:07:30 | sequential :79 "Order A hand-over" (9.2s) | ✘ 동일 cascade |
| 14:07:32 | sequential :148 3-6(a) | ✓ (CD 새로고침 대기 화면만 보면 됨 — 서버 점유 무관) |
| 14:07:41 · 14:07:51 | sequential :160 · :196 (9.0s·9.2s) | ✘ 동일 cascade |

**관찰**: case1 종료(14:05:41) 와 case1b `pay-cash` click retry 종료(14:05:51) 사이 간격 ~10s. 규칙 1 ("Points earned 5s 경과 → 끝남") 대로라면 서버 occupant.state 는 이 시점에 'finished' 여야 하고 `paymentLocked` 는 해제되어야 함. 그러나 click 은 5s retry 내내 `[disabled]` 유지 → **P2 "서버 자동 넘김" 이 fork#312 run 의 storeport build 에서 10s 지나도 발동하지 않았거나, POS 가 받는 `cdOccupancy` 스냅샷에 반영되지 않음** (미확인 가설 2개 중 하나).

### 원인 후보 중 하나로 확정

| 후보 (큐 선택지) | 판정 | 근거 |
|---|---|---|
| (a) 적립 5s 뒤 `deriveCdOccupancy` 가 finished 안 돌려줌 | **가능성 있음 · 미확인** | 위 10s 관찰. 서버 유닛·snapshot API 로그 미수집. |
| (b) finished 인데 release 요청이 released 로 안 바뀜 | 해당 run 에서 확인 불가 | Hand over 호출 자체가 도달 못 함 |
| (c) released 인데 CD 가 earned 계속 그림 | 해당 run 에서 확인 불가 | 동상 |
| (d) POS 가 잘못된 id 로 보냄 | 해당 run 에서 확인 불가 | 동상 · 코드상으로는 `requestCdRelease.mutate(orderId)` (success/[orderId].tsx:199-201) — orderId 는 route param, 올바름 |
| **(e) 테스트가 5s 전에 다음 주문으로 감 / 앞 케이스 상태 오염** | **확정 (일차 원인)** | signIn 이 open register-session 을 재사용 (`e2e/cd-pos/helpers/pos-auth.ts:70-74`) → case1 의 cd_occupant 가 case1b/c, m3-1129-c 까지 지속. m1-1129-e 만 beforeEach 에서 `/next-customer` POST 로 clean (`:36-39`). m3-1129-c-handover 의 beforeEach 는 clean 호출 없음. |

**확정 원인(파일:줄)**: `e2e/cd-pos/m3-1129-c-handover.spec.ts:38-54` beforeEach 에 앞 테스트 상태 초기화가 없음. 보조 요인(미확인) = storeport P2 (`368b0dc730`) 의 5s 자동 전환이 실제 발동하는지 서버 유닛 수준 재검증 필요.

**POS 코드는 이 run 에서 Hand over 를 호출하지 않음** — `request-cd-release` URL·본문·응답은 이 trace 로 확정 불가. 코드 경로(`fulfillOrder.mutateAsync` → `requestCdRelease.mutate(orderId)` → `router.replace('/products')`)는 M1-1129-I 에서 branch 소스(`app/checkout/success/[orderId].tsx:199-212`) + unit test 로 확인됨.

---

## C. 수정 제안

| # | 대상 | 리포 · 파일 · 줄 | 어떻게 (의사코드) | 허브 | 테스트를 고치는 제안이면 왜 버그가 가리지 않는가 |
|---|------|-------------------|--------------------|------|----------------------------------------------|
| A-1 | case1c 기대값 교체 | fork · `e2e/cd-pos/case1c-existing-customer.spec.ts:149-152` | `waitForTimeout(25s)` 후 `expect(earned-panel).toBeVisible` → `expect(earned-panel).toHaveCount(0)` + `expect(main-screen).toBeVisible` (대기 카트 없으면). 테스트 코멘트 11-15 의 "#480 회귀 가드" 설명을 새 규칙 1 ("5s 뒤 끝남 = 자동 초기화") 로 갱신. | M1 (e2e 스펙) | 테스트 자체가 옛 규칙(#480 당시 `'confirmed' guard` 로 earned-panel 유지)을 재현하도록 작성된 것. 새 규칙(#495·#497)이 earned-panel 유지를 명시적으로 폐기하고 5s 뒤 "끝남" 전환을 강제 — 새 기대값 쪽이 규칙에 부합. 바꾸는 쪽은 "earned-panel 5s 유지 → 전환" 흐름을 그대로 어설션하면 서버 전환 미동작도 잡힘. |
| A-2 | 20b824c 당시 방어하던 "Welcome 회귀" 를 새 경로로 재가드 | fork · `e2e/cd-pos/case1c-existing-customer.spec.ts` 새 섹션 | earned-panel 노출 **직후 0-4s 윈도우** 안에서 earned-panel visible · main-screen not visible 어설션 1건 추가 → #480 회귀(즉시 Welcome 튐)만 걸러내도록 좁힘. 그 뒤 5s+ 윈도우에서 main-screen 전환을 요구. | M1 | 새 규칙도 "진행 중(=5s 이내)" 에는 earned-panel 유지를 요구 — 그 창에서 Welcome 튐은 여전히 버그. 좁은 윈도우 어설션으로 보존. |
| B-1 (주) | 테스트 상태 격리 | fork · `e2e/cd-pos/m3-1129-c-handover.spec.ts:38-54` · (case1b·case1c·sequential 도 동일 패턴) | beforeEach 에 `fetch(MEDUSA_URL() + '/admin/pos/registers/{register_session_id}/release-cd' or '/next-customer' POST)` 를 넣어 앞 테스트의 occupant 를 명시 해제 (m1-1129-e-success-buttons.spec.ts:36-39 패턴 그대로). | M1 (e2e 스펙) | 매장 현실(앞 손님 끝났고 5s+ 경과)을 재현하는 것이 테스트 격리의 역할. POS 판정식(M1-1129-I) 자체는 규칙 3 그대로 두고, 테스트가 "finished" 상태에서 시작하도록 해 실매장 흐름을 반영. 만약 서버 자동 전환(B-2)이 깨져 있으면 release-cd 호출이 그 버그를 숨길 수 있음 → B-2 와 함께 처리. |
| B-2 (서버) | P2 자동 전환 서버 재검증 | storeport · `commerce-core` (`368b0dc73045749646fe87527ec570bebecff85a` · M0-1129-H 변경 범위 — `deriveCdOccupancy` · `pickBestSnapshot` · timer 삭제 관련) | 유닛: snapshot `customer_flow_state='confirmed' + earned_at + now>earned_at+5s` → `occupant.state='finished'` 반환 + `release-cd` 호출 없이 **자동으로** released 로 전이되는지 확인. run 46270447359 에서 10s 간격에도 state='in_progress' 유지된 관찰을 재현 테스트로. | M0 | (서버 수정 — 테스트 수정 아님) |
| B-3 | request-cd-release 왕복 trace 캡처 | fork · CI workflow | `Playwright · 리허설 케이스` 스텝에 `PWDEBUG=1` 또는 `page.on('request'/'response')` 래퍼로 `/admin/pos/registers/*/release-cd` 호출 로그를 아티팩트로 저장. 이후 리허설에서 실제 호출 URL · 본문 · 응답을 저장. | M3 (CI · 관측) | (관측 추가 — 테스트 변경 아님) |

---

## 보존 조항 준수

- storeport · fork 코드 수정 없음 · PR 없음 · 열린 PR 브랜치 커밋 없음 · 운영 서버 데이터 변경 없음 · Kyu 실기 폴더 미사용 · 러너 재시작 없음.
- 작업 중 로컬 `pos-m3` 에 실수로 체크아웃한 `app/checkout/[draftOrderId].tsx` 는 바로 `git restore` 로 되돌림 (status 클린).
- 러너 폴더(`~/projects/curiocity-relay`) 에서 브랜치 생성·커밋·rebase 없음. 리포트는 이 파일 1회만 작성.
- 머지 금지 · /loop · 예약 깨우기 호출 없음 · 커밋 메시지에 느낌표 없음.

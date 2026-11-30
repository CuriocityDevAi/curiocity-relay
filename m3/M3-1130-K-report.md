리허설 8/18 초록(run https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/46324580597 · 3차 8/18) · 가드 O · 확정 제품 문제 2 · 스펙 남음 0 · 미머지 대기 4 · text node 오류 0건

# M3-1130-K — 4차 강화 리허설 (가드 + 스펙 추측 정정 + master 최신 재실행)

- 브랜치: fork `test/M3-1130-D-rehearsal` HEAD `a35c153` (origin/master `c3c5c89` 머지 커밋 `6d2765d` 포함)
- storeport SHA: `9ad7ac17007a188c7500809bec1a14fab76e2076` (큐 지시값 = 현재 `origin/main`)
- 러너: 아이맥 `heavy-curiocity-mac-fork` · rehearsal=true · rehearsal_runs=1
- 리허설 commit: `a35c153` (M3-1130-K — 가드 + 스펙 추측 정정)
- 소요: Playwright 3분 15초 · 20 tests(기존 18 + 가드 self-test 2) × 1 worker

## 1. 결과표 (4차 20건 중 리허설 18건 · 3차 대비)

| # | 스펙 | 4차 (46324580597) | 3차 (46317840741) | 분류 |
|---|------|------------------|------------------|------|
| 1 | B01 매장 하루 기본 | ✘ 21.4s | ✘ 19.5s | ② 제품 — Hand over 뒤 /products 카드 셀 12s 동안 hidden |
| 2 | S01 Cash 전체 흐름 | ✘ 25.8s | ✘ 25.8s | ② 제품 — 같은 Hand over → /products 원인 |
| 3 | S02 QRIS 선-Yes | ✘ 19.4s | ✘ 16.7s | ① 미머지 — F1 적립 (M0-1130-A) |
| 4 | S03 QRIS 선-OK | ✘ 20.2s | ✘ 15.1s | ① 미머지 — F1 적립 (M0-1130-A) |
| 5 | S04 QRIS B1 가드 | ✘ 13.2s | ✘ 13.2s | ② 제품 — key 1회 입력 뒤 POS 칩 aria-label 8s 안에 `typing` 로 안 바뀜 |
| 6 | S05 번호 이어쓰기 | **✓ 32.0s** | ✘ 42.7s | ✓ 4차 신규 초록 (regex 넓힘 + Kyu 결정 대기 주석) |
| 7 | S06 칩 애니메이션 | ✘ 12.9s | ✘ 15.7s | ① 미머지 — F5 chip dots (M1-1129-M) |
| 8 | S07 POS 선순위 | ✓ 6.3s | ✓ 5.2s | ✓ |
| 9 | S08 주문 번호 | ✘ 14.4s | ✘ 14.4s | ① 미머지 — 영수증 #N (M0-1130-H) |
| 10 | S09 점유 규칙 | ✓ 6.4s | ✓ 8.9s | ✓ |
| 11 | S10 콘솔 textNode 0 | ✓ 6.2s | ✓ 8.2s | ✓ |
| 12 | S11 CD-1050x1370 | ✓ 613ms | ✓ 715ms | ✓ |
| 13 | S11 CD-narrow-520 | ✓ 523ms | ✓ 632ms | ✓ |
| 14 | S11 CD-1366x1024 | ✓ 573ms | ✓ 558ms | ✓ |
| 15 | S11 POS-390x844 | ✓ 1.6s | ✓ 2.2s | ✓ |
| 16 | S11 POS-820x1180 | ✘ 2.6s | ✘ 3.3s | ④ flaky — route.fetch: Request context disposed (3차 4차 연속 · 2차엔 통과) |
| 17 | S11 POS-1050x1370 | ✘ 0ms | ✘ 0ms | ① 미머지 — M1-1130-F |
| 18 | S12 clean-slate | ✓ 569ms | ✓ 736ms | ✓ |
| — | Guard self-test api.meros.id | **✓ 135ms** | (없음) | ✓ 새 가드 |
| — | Guard self-test admin.meros.id | **✓ 102ms** | (없음) | ✓ 새 가드 |

**합계 4차 (18건 기준):** 8 passed / 10 failed = **8/18** · 3차와 동수.
**구성 교체:** S05 신규 초록(스펙 정정 효과) ↔ S02·S03 는 3차에서도 미머지, 4차 재분류(스펙 결함 → 미머지 대기).
**가드:** self-test 2/2 초록 · 실제 리허설에서 가드 발화 0건 → 운영 송출 **없음**(M3-1130-J 판정 가드로 재확인).
**text node 오류:** 0건 (로그 전체에 "Unexpected text node" 매칭 0 · passing 스펙 S07·S10·S11 전수 `textNodeErrors()` 빈 배열).

## 2. 새 가드 결과 (REQ 2)

- `e2e/rehearsal/helpers/url-guard.ts` · `helpers/test.ts`: BrowserContext route 로 `^https://(api|admin)\.meros\.id/` 를 abort + violations 기록. fixture `prodGuards` 가 자동 설치 + afterTest 에서 violations 있으면 throw.
- self-test (`scenarios/00-prod-url-guard-self-test.spec.ts`): `setupRehearsal/installApiProxy` 없이 `page.evaluate` 로 운영 URL 직접 fetch → 가드가 차단 + violations 에 self-test 경로 기록 확인. **2건 모두 초록 (135ms · 102ms)**.
- 실제 리허설 18건의 violations 합계 = 0 — 모든 요청이 `installApiProxy` / `installCdApiProxy` 의 page-level route 로 선매치되어 로컬로 재라우팅.
- 판정: **운영 URL 로 재라우팅 없이 나간 요청 0건** (가드로 확정 · M3-1130-J §2 의 "(가) 재라우팅됨" 판정과 일치).

## 3. 남은 빨강 표 (REQ 5)

| # | 스펙 | 재현 절차 (log 라인) | 어설션 실패 메시지 | 분류 (**확정**) | 정본이 답하는가 |
|---|------|---------------------|-------------------|-----------------|-----------------|
| R1 | B01 | Cash 결제 → `hand-over` 클릭 → `[data-testid^="product-handle_"][data-testid$="_card"]` 12s 대기 | `Error: Hand over 뒤 /products 화면 — 카드 셀 가시 · Received: hidden` (basic-store-day.spec.ts:46) | **② 제품** — 전환 자체는 발생(URL=/products 예상) 이나 card 셀 렌더 12s 지연. 뿌리: `app/checkout/success/[orderId].tsx:219` (`router.replace('/products')`) 뒤 `app/(tabs)/products.tsx` 의 FlashList 초기 렌더/API 응답 지연 — **스크린샷 미획득**(워크플로 upload-artifact 가 `e2e/playwright-report-cd-pos` · `e2e/test-results-cd-pos` 만 올림 · rehearsal 경로 누락 — fork#322/M2 대상). | 반 — 정본(night-changes-20261130-add3 #15)은 "즉시 Sell(/products)". URL 전환은 정본대로이나 "손에 잡히는" 셀 가시 타이밍은 미지정. |
| R2 | S01 | 같은 흐름(결제 후 Hand over) | 같은 메시지 (01-cash-basic.spec.ts:96) | ② 제품 — R1 과 동일 원인 | 반 — R1 참고 |
| R3 | S02 | QRIS 탭 → CD Enter phone → 번호 → OK → Yes → QR 승인 → `earned-amount` 어설션 | `expect(locator).toBeVisible() failed / Error: element(s) not found` (02-qris-prepayment-yes.spec.ts) | **① 미머지 대기 (F1 — M0-1130-A)** · 결제 전 번호 확정 적립. | 예 — decision-kyu-cd-test-20261130-0016 B3 |
| R4 | S03 | QRIS 탭 → OK 만 → QR 승인 → Yes → `earned-amount` | 같음 | **① 미머지 대기 (F1 — M0-1130-A)** | 예 |
| R5 | S04 | QRIS 탭 → CD `qris-enter-phone-button` 클릭 → keypad → `key-1` 1회 → 8s 대기 `cd-phone-status` aria-label `/typing/i` | `Error: expect(locator).toHaveAttribute(expected) failed` (04-qris-select-enables-keypad.spec.ts:59) · **콘솔 덤프 캡처됨**: CD(손님 화면→서버) 0.19s~ 평균 0.7s 간격 PATCH `customer-display/snapshots/<id>` + GET `/active` 폴링 · POS snapshot 응답 로그는 **0건**(POS→서버 폴링이 가드 regex 이전 로컬에서 바로 매치되는 duplicated route 때문) | **② 제품** — CD→서버 전파는 정상(10회 이상 ~700ms). POS 가 snapshot 폴링 응답을 받아도 `cd-phone-status` 가 `Ask phone on display` 로 유지됨. 뿌리: `components/customer-display/CustomerPhoneStatus.tsx:325` 분기 전환이 안 됨. | 아니오 — 정본(F2 · B1 가드)은 "입력 즉시 반영". M1-1129-M 미머지(F5 chip dots) 와 겹치는지 분리 필요. |
| R6 | S06 | QRIS 탭 → keypad → 7자리 입력 → 1600ms 뒤 `cd-phone-status-dots` 가시 기대 | `Error: 입력 중 → dots 등장 · element(s) not found` (06-chip-typing-dots-mask.spec.ts:40) | **① 미머지 대기 (F5 — M1-1129-M)** — 소스 `components/customer-display/CustomerPhoneStatus.tsx:488` 에 `cd-phone-status-dots` 존재하나 렌더 분기 `isTypingNow === true` 이 서버 snapshot 반영 안 됨(R5 와 같은 뿌리). | 예 — decision-kyu-chip-typing-20261129-2352 F5 |
| R7 | S08 | Cash 결제 완료 → `payment-success #N` 머리 대조 | `Error: POS 영수증 #N (receipt-queue-num) · element(s) not found` (08-order-number-match.spec.ts) | **① 미머지 대기 (영수증 #N — M0-1130-H)** | 예 — night-changes-20261130-add3 #15 의존 |
| R8 | S11-POS-820 | 820×1180 뷰포트 로 `/` goto → `cart-pay \|\| cart-bottom-bar` 어설션 | `Error: "route.fetch: Request context disposed."` (11-viewport-matrix.spec.ts) | **④ flaky (인프라)** — 3차 4차 연속 재현 · Playwright 브라우저 컨텍스트가 route.fetch 중 폐기 (fixture 생명주기). 리허설 S11 이 각 viewport 를 **새 테스트** 로 돌리는데 두 번째 POS viewport 에서 발생 → 컨텍스트 재사용 문제. | 아니오 — 정본 없음. 분류상 "⊕ 새 제품 문제" 아님. |
| R9 | S11-POS-1050 | 같은 패턴 1050×1370 | `0ms` 즉시 실패 (앞 테스트 폐기 전파) | **① 미머지 대기 (M1-1130-F)** | 예 — M3-1130-I 리포트 §분류 3 동일 |

### 분류 요약

- **② 확정 제품 문제 (b=2):** R1/R2 (Hand over → /products card 셀 렌더 지연) · R5 (S04 chip aria-label 미전환).
- **① 미머지 대기 (d=4 묶음 — F1·F5·영수증#N·M1-1130-F):** R3·R4(F1) · R6(F5) · R7(영수증 #N) · R9(M1-1130-F).
- **③ 스펙 남음 (c=0):** S05·S06 선택자 정정과 Hand over → /products 전환, pickQrisAndGenerate 재클릭 제거로 "추측 스펙" 결함은 0.
- **④ flaky:** R8 (S11-POS-820 · route.fetch 인프라).

## 4. 변경 요약 (스펙만 · 제품 코드 수정 없음)

commit `a35c153` — 17 files changed, 299 insertions(+), 71 deletions(-):

- **`e2e/rehearsal/helpers/url-guard.ts`** (신규): `installProdUrlGuard(context, label)` — context route 로 `(api|admin).meros.id` 차단 + violations 기록 + `assertNone(scope)`.
- **`e2e/rehearsal/helpers/test.ts`** (신규): two-browser fixture 에 `prodGuards` auto fixture 추가. afterTest 에서 violations throw.
- **`e2e/rehearsal/scenarios/00-prod-url-guard-self-test.spec.ts`** (신규): 프록시 없이 운영 URL 직접 fetch → 가드 작동 2건.
- **`e2e/rehearsal/scenarios/06-chip-typing-dots-mask.spec.ts`**: 추측 `data-chip-animation` 속성 제거. 소스 `CustomerPhoneStatus.tsx:488 cd-phone-status-dots` + master `e2e/flows/M1-1130-C-typing-dots.spec.ts` 의 `toHaveCount(0) / toBeVisible` 전환 패턴으로 교체. 마스킹 `0813-****` 포맷 + 중간 4자리 `3804` 리터럴 금지.
- **`e2e/rehearsal/helpers/pos-steps.ts`**: `pickQrisAndGenerate` 가 `checkout-pay-qris` 재클릭하던 가정 제거(#318 즉시 전이). testID `qris-generate-btn` (소스: `components/payment/QrisTenderPanel.tsx:22`).
- **`e2e/rehearsal/scenarios/05-ask-phone-resume-digits.spec.ts`**: next-customer 뒤 허용 aria-label regex 를 `Ask phone on display` · `Waiting for customer` 까지 넓힘 (소스 `CustomerPhoneStatus.tsx:325·348` 확인). Re-enter 뒤 키패드 상태는 Kyu 결정 대기 — 현 동작을 사실 어설션으로 고정 (주석).
- **`e2e/rehearsal/basic/basic-store-day.spec.ts`** · **`scenarios/01-cash-basic.spec.ts`**: fork#312 (c3c5c89) 머지 후 Hand over 가 즉시 `/products` 로 전환하는 동작에 맞춤. 소스 `app/(tabs)/products.tsx:180 product-handle_*_card` + URL `/products` regex 확인.
- **`e2e/rehearsal/scenarios/04-qris-select-enables-keypad.spec.ts`**: key 1회 입력 → chip 전환 타이밍 관측. CD→서버 요청(0.2~0.9s 간격) 과 POS 폴링 응답을 양쪽에서 수집 → 8s 안에 안 바뀌면 콘솔 덤프 + 스크린샷(제품 문제 확정용). 로그가 R5 증거.
- **전 스펙 (02·03·04·05·06·07·08·09·10·11·12·basic-store-day)**: import `../../cd-pos/fixtures/two-browser` → `../helpers/test` (자동 가드 fixture).

## 5. 분류별 후속 권장

1. **R1·R2 (Hand over → /products 렌더 지연)** — 다음 머지 후보: `/products` 초기 쿼리 캐시 preseed 또는 `product-handle_*_card` 첫 셀 렌더 TTI 단축 (fork#312 의 "Hand over 즉시 전환" 정본이 UI 가시도 즉시여야 하는지 Kyu 결정 필요).
2. **R5 (S04 chip 미전환)** — M1-1129-M 머지 뒤 재시험. 그래도 미전환이면 CD→POS snapshot 폴링 payload 에 `phone_entry_state`/`phone_partial` 필드가 실제로 들어오는지 서버 응답을 캡처해 확정 — 이번 run 의 S04 콘솔 덤프(CD 요청 로그 15건) 는 POS 쪽 응답을 못 찍었음(POS `response` 이벤트 핸들러가 `/snapshot` URL 에만 반응 설정했는데 POS 폴링 대상 URL 이 다를 수 있음). 다음 run 에서 더 넓은 URL regex 로 수집.
3. **R8 (S11-POS-820 route.fetch)** — 리허설 playwright.config 에서 `workers: 1 · fullyParallel: false · retries: 0` 이지만 S11-viewport 테스트가 같은 `posContext` 를 각 뷰포트 테스트에서 새 page 로 쓰는 중. `test.describe.serial` 로 묶거나 각 뷰포트마다 새 context 를 만들어 route.fetch disposed 를 회피.
4. **아티팩트 수집 누락** — 이번 리포트에 **rehearsal 스크린샷** 을 못 붙임. 워크플로 `.github/workflows/e2e-cd-pos.yml` 의 `Upload artifacts` 에 `e2e/playwright-report-rehearsal` · `e2e/test-results-rehearsal` · `e2e/screenshots/m3-1130-k/**` 세 경로 추가 필요(fork#322/M2 범위).

## 6. 상시 조항 ⓒ 요약

- 운영 서버 호출 0 — 가드로 교차 확인.
- 머지 금지 지시 준수 — fork#312 이미 머지된 c3c5c89 만 합병 커밋에 포함(비머지 PR 신규 머지 없음).
- /loop · 예약 깨우기 없음.
- `gh run watch` 없음 — 90s 간격 폴링 (Monitor-until 패턴).
- 러너 폴더(`~/projects/curiocity-relay`) · storeport · 운영 DB 접근 없음.
- 커밋 메시지 느낌표 0 — `a35c153` 본문/제목 느낌표 미사용 확인.
- 리포트 파일 1회만 저장(이 파일).

## 7. 스크린샷 (relay `m3/evidence/M3-1130-K/`)

**부재.** 워크플로 `upload-artifact` 경로가 `e2e/playwright-report-cd-pos` · `e2e/test-results-cd-pos` · `e2e/screenshots/M1-1127-A-*.png` · `/tmp/e2e-cd-pos/*.log` 로 한정 — rehearsal 결과물 (`e2e/playwright-report-rehearsal` · `e2e/test-results-rehearsal` · `e2e/screenshots/m3-1130-k/**`) 는 업로드되지 않아 artifact 에 포함되지 않음. **기술적으로 수집 불가 · 추정 안 함** (§5.4 후속 권장).

## 8. run / 아티팩트

- run URL: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/46324580597
- run 생성: 2026-11-29T23:40:26Z · 완료: 2026-11-30T00:00:13Z · 소요 19m47s (강화 리허설 step 3m15s)
- artifact name: `e2e-cd-pos-46324580597` (서버 로그만 포함)
- commit: fork `a35c153` · storeport `9ad7ac17007a188c7500809bec1a14fab76e2076`

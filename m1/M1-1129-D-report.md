# M1-1129-D · R0-1129-E CHANGES 해소 — PARTIAL

**PR #490 head**: `1f119e3c092de90b1ecc5d7444eb638393a41707` (`fix(cd): M1-1129-D — R0 CHANGES · 2단계 전이 테스트 + 영수증 "Cash" 폴백 제거`)

**PARTIAL** — 요구 항목 1·2 모두 완료 (로컬 초록 + main 빨강 확인 · 검증의 검증 통과 · PR 본문 갱신 · push 완료). CI `heavy-mac` 가 push 후 15분+ 러닝 중 (`in_progress`) — 완료 대기 시 40분 상한 초과 우려로 미확인 상태로 리포트 마감. 필수 체크 (check · route · markers-and-forbidden · changes-filter · heavy-cloud(skip)) 는 모두 PASS. `fork e2e-cd-pos 트리거` 는 R0 보고된 CI 툴링 문제 (`curl: option --fail-with-body: is unknown`) 로 PR 과 무관.

## 항목별 결과

### 1) 실 `app/index.tsx` 경로 2단계 전이 테스트 추가

- 파일: `apps/customer-display/e2e/m1-1129-d-skipped-to-main-transition.spec.ts`
- `/cd-sync` 목업이 아니라 live `/` 라우트 + `page.route` API mocking 으로 **실 LiveIndexRoute** 가 polled snapshot 을 받아 `cdFallbackMain` · `setSkippedDismissed(false)` · `setLocalCustomerFlow(null)` 을 경유하는 경로를 커버.
- 시나리오:
  - Stage 1: `paid+skipped+phone_entry_open=true+tender=qris` · items>0 → `phone-flow-screen` + `skipped-panel`.
  - +5s (clock.fastForward) → `skippedDismissed=true` → flow override `none` → `cdView.kind=receipt-full` → `payment-complete-panel` + `left-receipt-mini`.
  - +3s (clock.fastForward) → `receipt→start_entry` POST (mocked → customer_flow=entering) → `keypad-panel`. `left-receipt-mini` 유지 확인.
  - Stage 2: 서버 응답을 `makeEmptyBuildingSnapshot` (`id` 바뀜 · `building+none+items=0`) 로 교체 + 2.5s 폴링 → `main-screen` **visible** · `order-list-screen` · `left-receipt-mini` · `phone-flow-screen` 모두 **hidden**.
- **main 빨강** 확인 방법: `app/index.tsx:289-291` 의 `setLocalCustomerFlow(null);` 을 주석 처리 → rebuild → run spec → `expect(main-screen).toBeVisible()` 15000ms 타임아웃으로 fail. Stage 2 에서 localCustomerFlow="entering" 가 남아 `flowState !== "none"` → `cdFallbackMain` 미발동 → `phone-flow-screen` + `keypad-panel` 로 올라와 welcome 미노출. 로그:
  ```
  Error: expect(locator).toBeVisible() failed
    Locator: getByTestId('main-screen')
    Expected: visible
  ```
  스샷: `screenshots/verify/transition-verify-red-override-broken.png`. 그 뒤 원복 → 초록.
- **브랜치 초록** 1/1.

### 2) 손님 화면 영수증 결제수단 "Cash" 오표시 제거 (V4-5 "값 없으면 줄 숨김")

- 원인: `apps/customer-display/src/screens/ReceiptScreen.tsx:165` `if (!first) return "Cash"` 하드코딩 폴백 (M0-1129-B 진단 a).
- 수정:
  - `ReceiptScreen.tsx`: `badgeLabel` memo 를 `string | null` 타입으로 바꿔 `tenders` 가 비면 `null` 반환 · 결제수단 배지 JSX 를 `badgeLabel != null` 조건부 렌더로 전환.
  - `receipt.payment_method` 단일 필드 경로 (QRIS subscriber) 는 `@storeport/receipt-view-model` V4-5 fallback 이 `tenders=[{method:"qris",amount:grand_total}]` 를 넣어 주므로 그대로 "QRIS" 라벨로 표시 (기존 로직 보존).
- 새 spec: `apps/customer-display/e2e/m1-1129-d-receipt-method-badge.spec.ts` (4 테스트)
  1. `qris-no-list` · `receipt.payment_method=qris` + `tenders=[]` → `method-badge` **visible** · 텍스트 **"QRIS"**.
  2. `none` · payment_method 와 tenders 둘 다 없음 → `method-badge` **hidden** (1.5s timeout). `page.clock.install()` 로 ReceiptScreen 5s 자동전이 고정.
  3. `qris` · 일반 경로 (tenders 있음) → "QRIS" 유지 (회귀 안전).
  4. `cash` · 일반 경로 (tenders 있음) → "Cash" 유지 (회귀 안전).
- Mock 어댑터 (`src/mocks/adapter.ts`): `TenderVariant` 에 `qris-no-list` · `none` 추가. `none` 변형은 `receipt.payment_method` 키를 **아예 넣지 않아** view-model 의 `receipt?.payment_method` 분기를 falsy 로 평가시킴 (`payment_method: undefined` 는 다름).
- **main 빨강**: 수정 전 ReceiptScreen 을 복원 (adapter 는 그대로) 상태로 run → `none` 테스트가 `method-badge` 에 "Cash" 텍스트 visible 로 fail. 로그:
  ```
  Expected: hidden
  Received: visible
  ... <div ... data-testid="method-badge" ...>Cash</div>
  ```
  스샷: `screenshots/main-red/receipt-main-red-cash-fallback.png`.
- **브랜치 초록** 4/4.

### 3) precheck · push · PR

- `npm run check:pr` (rebased onto `origin/main`=`74324d2`):
  ```
  ════════════════════════════════════════
   precheck 요약  PASS=5  FAIL=0
  ════════════════════════════════════════
    PASS: 머지 여부 (현재 브랜치는 미머지)
    PASS: origin/main 충돌 없음 · 최신 상태
    PASS: lint (바뀐 패키지 1개)
    PASS: typecheck
    PASS: 단위 테스트 (356/356)
  ════════════════════════════════════════
  ```
- `git push --force-with-lease` 성공 (rebase 로 M1-1129-B 커밋 SHA 재작성 — 기존 `fc74643` → `3922da7` · M1-1129-D 커밋 `1f119e3`).
- PR #490 본문에 M1-1129-D 블록 append (요구사항 · 테스트 결과 · 스샷 경로 · precheck 요약).

### 4) 스샷 (hub-runner reports/m1/M1-1129-D/screenshots/)

- `main-red/receipt-main-red-cash-fallback.png` — main 에서 `tenders=none` 케이스 배지 "Cash" visible 로 어서션 실패.
- `branch-green/receipt-none-no-badge.png` — 브랜치: 배지 숨김 상태.
- `branch-green/receipt-qris-no-list-badge-qris.png` — 브랜치: `payment_method=qris` + 빈 tenders → 배지 "QRIS".
- `branch-green/transition-stage1-receipt-with-keypad.png` — Stage 1 끝 (`keypad-panel` + `left-receipt-mini`).
- `branch-green/transition-stage2-main-welcome.png` — Stage 2 끝 (`main-screen` only).
- `verify/transition-verify-red-override-broken.png` — 검증의 검증 (override 리셋 깨뜨렸을 때 빨강).
- `m1-1129-b/{A-qris-building,B-skipped-qris,C-bar-ge-paper}-{800,1194}.png` — M1-1129-B A·B·C 원본 스샷 (M1-1129-D 소급 포함).

## CI 상태 (push 후 약 20분)

- `check` ✅ PASS (1m25s)
- `markers-and-forbidden` ✅ PASS (21s)
- `route` ✅ PASS (22s)
- `changes-filter` ✅ PASS (18s)
- `heavy-cloud` ⏭ SKIPPED (조건 미충족)
- `heavy-mac` ⏳ `in_progress` (23:28:29Z 시작 · 완료 미확인)
- `fork e2e-cd-pos 트리거` ❌ FAIL (39s) — R0-1129-E 에 기록된 `curl --fail-with-body` 툴링 문제로 PR 과 무관 (수동 리허설 run 46196853480 head=642e19e **success** 선례).

## 보존 요소 확인

- #490 의 A·B·C 동작 (`cd-screen-selector.ts` QRIS 즉시 활성 · `SkippedPanel` 재입력 버튼 · `miniSlotWrap` 92% 폭) **미수정** — 기존 커밋 (`3922da7`) 에 그대로 보존.
- Cash/Card/QRIS 결제수단이 **정상으로 올 때** (tenders 1건 이상 포함) 의 배지 표시: 회귀 안전 테스트 2건 (`qris` · `cash`) 로 확인.

## 상시 조항

- 머지 금지 — Kyu 확인 대기.
- 러너 폴더 `~/projects/curiocity-relay` 에는 변경 없음 (worktree `~/projects/curiocity-relay-wts/M1-1129-D` 전용 작업).
- 리포트는 `~/.hub-runner/reports/m1/M1-1129-D/report.md` 에만 저장 · git 리포에 commit/push 하지 않음.

## 미완 / 다음 단계

- `heavy-mac` CI 결과 확인 (40분 상한 접근으로 중단 — 러너 후속 tick 또는 Kyu 가 PR 페이지에서 확인 가능).
- heavy-mac 이 FAIL 할 경우 디버깅 후 follow-up PR 로 처리.

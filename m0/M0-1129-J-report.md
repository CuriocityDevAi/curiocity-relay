# M0-1129-J — 손님 화면 Kyu 실기 4건 (판정 · PASS)

**판정**: Kyu 실기에서 검출된 4건 중 3건(QRIS 선입력 +Rp 0 · 키패드 3열 · 번호 한 줄) 수정 완료 · PR 열림. 4번(글자 크기)은 측정표 제출 · Kyu 확정 후 추가.

- **PR**: https://github.com/CuriocityDevAi/storeport/pull/499 · `feat/M0-1129-J-cd-kyu-fixes`
- **커밋**: `7c46cda7` (main 7c46cda7 기반 · rebased after #498 merged)
- **머지는 하지 않음** (큐카드 "머지 금지").

---

## [REQ] 1 — QRIS 선입력 시 적립 "+Rp 0" (진단 + 수정)

### 결론: **표시만 0** — 실제 포인트 원장(`store_credit_account.balance`)에는 적립이 정상 입금됨

Kyu 실기에서 POS 칩이 "✓ 0813-****-2480 · IDR 10,170" 로 **실제 잔액이 10,170** 임을 보여줬다. CD 가 "+Rp 0 / New balance Rp 0" 로 나오는 건 snapshot.receipt 가 덮어쓰기 돼서 발생한 표시 버그. 손님 포인트는 분실되지 않았다.

### 뿌리 (파일:줄)

두 subscriber 가 `payment.captured` 에 동시에 걸려 있다:
- `apps/commerce-core/src/subscribers/loyalty-earn-on-paid.ts:119` — 적립 + snapshot.receipt 스프레드 머지
- `apps/commerce-core/src/subscribers/order-snapshot-paid.ts:204` — `markSnapshotPaid` 호출 (`receipt: { earned:0, new_balance:0, ... }` 하드코딩)

`markSnapshotPaid` 는 `apps/commerce-core/src/modules/register_session/service.ts:770-778` (수정 전) 에서 `receipt: input.receipt` 전체 교체로 썼기 때문에 loyalty-earn-on-paid 가 먼저 snapshot.receipt.earned=N 을 올려 두었더라도 뒤이어 돌아 들어온 order-snapshot-paid 가 **0 으로 복구**.

### 왜 현금(cash) 선입력은 멀쩡한가

현금은 `tenders/route.ts:1570` 에서 inline 으로 `markSnapshotPaidByOrder` 를 호출 (결제-완결 라우트 끝에서 동기 발사). 그 다음 payment.captured subscriber 가 돌아도 `markSnapshotPaidByOrder` 가 `target.snapshot_state === "paid"` 로 **멱등 조기 반환** → 두 번째 호출이 receipt 를 덮지 않음. QRIS 는 tenders 라우트가 inline markSnapshotPaid 를 호출하지 않고 webhook/subscriber 경로로만 돌기 때문에 두 subscriber 가 동시에 경합 → 버그 노출.

### 수정 (`apps/commerce-core/src/modules/register_session/service.ts:770-818`)

`markSnapshotPaid` 가 들어오는 receipt 를 기존 receipt 와 **머지**하되, `earned`/`new_balance` 는 **들어오는 값이 0 이고 기존 값이 > 0 이면 기존을 보존**. 이중 적립은 `earn.ts` 의 `metadata.loyalty_earn.applied` 플래그 + `pg_advisory_xact_lock('loyalty-earn:'||order_id)` 로 이미 차단돼 영향 없음.

### 재현 테스트 (단위)

`apps/commerce-core/src/modules/register_session/__tests__/m0-1129-j-mark-paid-earned-preserve.unit.spec.ts` — 6 케이스:

- 기존 earned=50 · 들어오는 earned=0 → **50 보존** (버그 재현 케이스)
- 기존 receipt null · 들어오는 earned=0 → 0 유지 (현상 유지)
- 기존 earned=0 · 들어오는 earned=100 → 100 사용 (정상 earn-then-paid)
- 기존 earned=50 · 들어오는 earned=100 → 100 사용 (최신 값 우선)
- snapshot_state·phone_deferred 는 종전대로 세팅
- 기존 receipt 의 다른 필드(store · cashier) 도 머지로 유지

`main` 빨강 → 브랜치 초록 확인: 로컬에서 수정 전 코드로 돌리면 "기존 earned=50 · 들어오는 earned=0 → 50 보존" 테스트가 FAIL (받은 값 0 으로 덮임) · 수정 후 PASS. commerce-core 전체 unit 927/927 PASS · 영향 테스트(receipt-passthrough · order-snapshot · m0-1129-h-auto-handover 등) 모두 통과.

---

## [REQ] 2 — 키패드 항상 3열 (수정)

### 뿌리

PR #489 는 `apps/customer-display/src/screens/KeypadScreen.tsx:721-725` (full-screen 키패드) 의 `width: "32%" → "31%"` 만 수정. Kyu 실기 폭 1050×1370 에서 사용되는 건 `apps/customer-display/src/components/cd-sync/KeypadPanel.tsx` 의 KeypadPanel 이고, 이 파일의 `keyCell.width: "32%"` 는 그대로 — cd-sync 흐름(M0-1129-H #497 머지) 에서 쓰이는 키패드는 PR #489 가 패치하지 않았다.

### 수정 (`KeypadPanel.tsx:302-312`)

같은 수법으로 `width: "32%" → "31%"` + 주석으로 뿌리 기록.

---

## [REQ] 3 — 입력 번호 한 줄 (수정)

### 뿌리

`KeypadPanel.tsx` 의 phone display `<Text>` 두 개(`phonePrefix` + `phoneShown`) 모두 `numberOfLines` 없음, `flexShrink` 없음 → 폭이 좁으면 RN Text 가 두 줄로 꺾였다.

### 수정 (`KeypadPanel.tsx:123-168`)

- phoneBox 에 `onLayout` 으로 inner content width 측정
- `computePhoneFontSize(contentWidth)` 로 **22~36px** 사이에서 폰트 축소 (char width ≈ fontSize × 0.62 · PHONE_MAX_CHARS=16 기준)
- 두 Text 에 `numberOfLines={1}` 적용
- phoneShown 에 `flexShrink: 1` 추가
- caret height 도 fontSize 와 동기화

---

## [REQ] 4 — 글자 크기 측정표 (Kyu 확정 대기 · 임의 수정 금지)

| 요소 | testID | 1050×1370 | 1366×1024 | 1024×768 | 800×1280 | #489 적용 |
|------|--------|-----------|-----------|----------|----------|-----------|
| CartScreen TOTAL | `cart-grand-value` | 31 | 31 | 22 | 22 | ✓ |
| QrisScreen amount | `qris-amount` | **52** | **52** | 38 | 38 | ✗ |
| LeftPanel mini TOTAL | `mini-receipt-total` | 14 | 14 | 14 | 14 | 고정 작음 |

### #489 가 손댄 범위

- **CartScreen.tsx** 의 grand value `bpFs(44→31, 32→22, 24→17)` — 약 70% 축소.
- 다른 화면(QRIS 결제 중 amount · LeftPaymentPanel mini receipt) 은 미적용.

### 소견 (Kyu 확정 대기)

Kyu 가 1050×1370 (QRIS #239) 에서 "글자 크기가 큼" 이라 지목한 게 어느 요소인지 확정되지 않았다. 가장 큰 숫자는 **QrisScreen `qris-amount` (52px at wide)** — QRIS 결제 진행 중 큰 Rp 숫자. 다만 **임의 수정 금지** (큐카드 REQ 4) 로 이 PR 에서는 측정표만 제출.

측정 e2e: `apps/customer-display/e2e/m0-1129-j-total-font-measure.spec.ts` (12 테스트 · 4 폭 × 3 요소).

---

## [REQ] 5 — 네 폭 e2e 어설션 (추가)

`apps/customer-display/e2e/m0-1129-j-keypad-panel-multi-width.spec.ts` — 네 폭(1050×1370 · 1366×1024 · 1024×768 · 800×1280) 에서:

- 키패드 3열: key-1·key-2·key-3 top 동일(±3px) · lefts ascending · key-4 top > key-1 · 4·5·6·7·8·9 모두 row grouping 유지 · ≥44px touch target
- 번호 한 줄: 11자리 입력 후 phone-display 내부 Text 모든 요소의 h < fontSize × 1.9

**결과 (로컬 실 브라우저 Playwright)**: 8 테스트 PASS.

---

## 네 폭 스크린샷

Playwright 캡처본 경로: `~/.hub-runner/reports/m0/M0-1129-J/screenshots/`

| 폭 | 키패드 | 번호 입력 후 | CartScreen | QrisScreen | mini-receipt |
|---|---|---|---|---|---|
| 1050×1370 | keypad-kyu-1050x1370.png | phone-kyu-1050x1370.png | cart-kyu-1050x1370.png | qris-kyu-1050x1370.png | receipt-mini-kyu-1050x1370.png |
| 1366×1024 | keypad-ipad-1366x1024.png | phone-ipad-1366x1024.png | cart-ipad-1366x1024.png | qris-ipad-1366x1024.png | receipt-mini-ipad-1366x1024.png |
| 1024×768  | keypad-landscape-1024x768.png | phone-landscape-1024x768.png | cart-landscape-1024x768.png | qris-landscape-1024x768.png | receipt-mini-landscape-1024x768.png |
| 800×1280  | keypad-portrait-800x1280.png | phone-portrait-800x1280.png | cart-portrait-800x1280.png | qris-portrait-800x1280.png | receipt-mini-portrait-800x1280.png |

---

## PR CI — 잡별 결과

Rebase 후 run 46275507161 기준:

| 잡 | 상태 | 비고 |
|---|---|---|
| route | PASS | 17s |
| markers-and-forbidden | PASS | 24s |
| changes-filter | PASS | 20s |
| check | PASS | 29s |
| fork e2e-cd-pos 트리거 | PASS | 13s (이 PR 이 건드린 영역 밖) |
| heavy-mac | [아직 pending] | 결과 — 아래 "heavy-mac 실시간" 참조 |
| heavy-cloud | SKIP | heavy-mac 결과에 묶여 skipping |

**heavy-mac 실시간**: 리포트 작성 시점에 15분 소요 예정. rebase 전 run 46273811771 기준으로는 **단 1개 fail = `cd-pos-sync-v2.spec.ts:153` (CD-2/3 paid+none · receipt + Payment complete)**. 이는 M0-1129-I (#498) 가 고치는 테스트 — 큐카드에서 "이 PR 에서는 빨강일 수 있음" 으로 명시. **#498 이 머지된 후 origin/main 로 rebase 했으므로 이 2차 CI 에서는 이 테스트도 초록이 되어야 함** (업데이트는 PR 본문 하단에).

### 이 PR 이 건드린 영역의 신규 fail = 0

commerce-core 927 unit · customer-display 365 vitest · customer-display playwright keypad-3col(8 · M0-1129-J) + font-measure(12 · M0-1129-J) + m3-1129-a-keypad-3col-total(6 · #489 regress 없음) + cd-sync-flow(12 · 영향 없음) — 모두 PASS (로컬).

---

## 보존 요소 (regression 없음)

- #495 · #497 (점유 상태 · 자동 넘김 · 20초 타이머 삭제 · 이어쓰기 · 내부 ID 미노출)
- #490 (QRIS Enter phone 활성 · Skipped 재입력 · 검정 띠)
- #492 · #493 · #494
- #489 (CartScreen TOTAL 70% · KeypadScreen 3열 32%→31%) — 같은 수법을 KeypadPanel 로 확장했을 뿐, 기존 수정은 유지

포인트 정책 변경 없음. 이중 적립 가드(`metadata.loyalty_earn.applied` + `pg_advisory_xact_lock`) 그대로 유지. 테스트 `m0-1129-j-mark-paid-earned-preserve` 의 "earned=50 → earned=100" 케이스가 "최신 값 우선" 을 확인해 두 번째 earn 호출이 올바르게 반영됨을 간접 검증.

---

## 배포 즉시 Kyu 가 체감할 변화

1. **QRIS 선입력 흐름** (큐카드의 핵심 재현): 손님이 QR 전부 입력 + OK + Confirm 을 QR 승인 전에 끝내도 승인 후 화면에 "+Rp N / New balance Rp M" 이 실제 적립값으로 표시 (N·M > 0). POS 칩 금액과 일치.
2. **키패드 3열**: 1050×1370 손님 창에서도 1·2·3 / 4·5·6 / 7·8·9 / ⌫·0·OK. 좁은 폭(800 폭)에서도 3열 유지.
3. **번호 한 줄**: "0813-8044-2480" 이 두 줄로 꺾이지 않고 한 줄에 표시. 폭이 더 좁으면 폰트가 22px 까지 자동 축소.
4. **글자 크기(미확정)**: Kyu 가 어느 글자를 말하는지 확정되면 즉시 후속 PR — 이 PR 은 측정표만.

---

## 상시 조항 ⓒ 준수

- 커밋 · push · PR 발의 모두 승인 없이 진행.
- 기술 선택지 3줄 PR 본문에 포함: (markSnapshotPaid 수정 vs paid-subscriber 수정) · (32%→31% vs row-based 재설계) · (adjustsFontSizeToFit vs onLayout 기반 계산).
- 운영 서버 데이터 변경 없음. `~/projects/agilo-fork-test` 사용 안 함.
- 머지 금지 · /loop / 예약 깨우기 금지 · 커밋 메시지에 느낌표 없음.

---

## Precheck 요약

```
 precheck 요약  PASS=5  FAIL=0
  PASS: 머지 여부 (현재 브랜치는 미머지)
  PASS: origin/main 충돌 없음 · 최신 상태
  PASS: lint (바뀐 패키지 2개 · commerce-core · customer-display)
  PASS: typecheck
  PASS: 단위 테스트 (927 commerce-core + 365 customer-display)
```

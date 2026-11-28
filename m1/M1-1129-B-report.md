# M1-1129-B — PASS · PR #490

손님 화면 — QRIS 번호 입력 버튼(A) · Skipped 재입력(B) · 영수증 위 검정 바(C) · D 진단만. Kyu 2026-11-29 05:01 AB 확정 (`ledger/decision-qris-phone-ab-20261129.md`) · 원문 `ledger/decision-kyu-qris-phone-20261129-0456.md` · 보조 `ledger/decision-success-buttons-20261129.md`.

## PR

- storeport → https://github.com/CuriocityDevAi/storeport/pull/490 (base=main · head=`feat/M1-1129-B-cd-qris-skipped` @ `642e19e` · 스택: `fix/M3-1129-A-cd-total-keypad` (#489) head 위 · #489 머지 뒤 자동 정리)
- relay docs → `docs/M1-1129-B-cd-qris-skipped` 푸시 완료 · `specs/screens/customer-display.md` CD-ENTER-PHONE-BTN · CD-SKIPPED 갱신 (결정 파일 인용)

## 리허설 (fork `e2e-cd-pos.yml`)

- run 46196853480 — `storeport_sha=642e19eab903ea7351e76d6c6110e2cc3eff7916` — **conclusion: success** (`e2e · case 1 (실서버)` success) — https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/46196853480

## 항목별

### A. QRIS 선택 즉시(Generate QR 전) Enter phone number 버튼 활성 — PASS

**원인 파일:줄 (main 에서 꺼지던 이유)**
- `apps/customer-display/src/lib/cd-screen-selector.ts:102` — qris-full 분기가 `phase === "tendering"` 을 요구. POS 가 Generate QR 전까지 `payment_phase='building'` 을 유지하는 경로에서 조건 미충족 → order-list 로 떨어짐.
- `apps/customer-display/src/lib/cd-screen-selector.ts:110` — order-list `enterPhoneEnabled` 도 `phase === "tendering"` 요구 → 결국 버튼 disabled.

**수정**: flow=none 분기에서 `tender.method === "qris"` 면 phase 무관 (failed/cancelled 제외) `qris-full` + `enterPhoneEnabled=true`. `cd-sync.tsx` 목업 경로에도 qris-full 분기 추가.

**e2e 2건 (800·1194)** — main 빨강 → 브랜치 초록
- main-red: `/Users/kyu.lee/.hub-runner/reports/m1/M1-1129-B/screenshots/main-red/A-qris-building-800.png` · `.../A-qris-building-1194.png`
- branch-green: `/Users/kyu.lee/.hub-runner/reports/m1/M1-1129-B/screenshots/branch-green/A-qris-building-800.png` · `.../A-qris-building-1194.png`

### B. Skipped 패널 5초 + Enter phone 재입력 버튼 · paid 뒤 영수증 + 버튼 유지 — PASS

**원인 파일:줄**
- `apps/customer-display/src/components/cd-sync/SkippedPanel.tsx:8-24` — 재입력 버튼 없음.
- `apps/customer-display/app/index.tsx` — `skippedDismissed && skipped && paid` → `cdSnapshot=null`+`cdFallbackMain=true` → MainScreen(Welcome) 로 떨어뜨림. 타이머 3초.

**수정**:
- `SkippedPanel`: `onEnterPhone` prop + `skipped-enter-phone-button` 렌더.
- `PhoneFlowScreen`: skipped 분기에서 `start_entry` 전달.
- `app/index.tsx`: `SKIPPED_DISMISS_MS = 5000` (기존 3000) · paid+skipped dismiss 시 Welcome 대신 `flow=none` override (영수증 + 재입력 유지). POS 가 그 주문 화면에 있는 동안 유지.

**e2e 3건 (skipped-panel+button 800·1194 · button click → keypad)** — main 빨강 → 브랜치 초록
- main-red: `.../screenshots/main-red/B-skipped-qris-800.png` · `.../B-skipped-qris-1194.png`
- branch-green: `.../screenshots/branch-green/B-skipped-qris-800.png` · `.../B-skipped-qris-1194.png`

### C. 영수증 위 검정 바 폭 ≥ 영수증 폭 — PASS

**원인 파일:줄**
- `apps/customer-display/src/components/cd-sync/LeftPaymentPanel.tsx` miniSlotWrap width `"90%"` + miniSlot width `"80%"` → bar = 72% of screen · paper = 90% of screen → bar < paper.

**수정**: miniSlotWrap `"92%"` + miniSlot `"100%"`(wrap 기준) → bar 폭 = 92% ≥ paper 폭 90%.

**e2e 2건 (800·1194)** — `getBoundingClientRect` 비교 `bar.width >= paper.width - 1` — main 빨강 → 브랜치 초록
- main-red: `.../screenshots/main-red/C-bar-ge-paper-800.png` · `.../C-bar-ge-paper-1194.png`
- branch-green: `.../screenshots/branch-green/C-bar-ge-paper-800.png` · `.../C-bar-ge-paper-1194.png`

### D. 진단만 (QRIS 결제 주문의 CD 영수증 결제수단 "Cash" · 로고/PIM 없음 · 품목가 세금 포함) — 서버 원인

CD 코드 패스는 서버 스냅샷을 그대로 표시 (하드코딩 폴백 없음 · M0-1126-J V4-5 에서 "값 없으면 줄 숨김" 원칙 확정됨):
- `packages/receipt-view-model/src/receipt-view.ts:138-176` — tenders mapping: `receipt.tenders[].method` 를 그대로 읽어 Cash/Card/QRIS 라벨 출력. QRIS 주문에 `method: 'cash'` 가 섞여 오면 손님 화면에 Cash 라고 찍힌다.
- `packages/receipt-view-model/src/receipt-view.ts:92` — `storeLogoUrl = receipt?.store?.logo_url` · 값 없으면 LeftPaymentPanel 이 로고 줄 숨김.
- `packages/receipt-view-model/src/receipt-view.ts:97-114` — items: `receipt?.items[].total` 서버 값 그대로. 서버가 세금 포함(gross)으로 집계하면 손님 영수증 품목가도 세금 포함.

→ **서버 필요 (M0-1129-B 범위)**: QRIS 결제 주문의 receipt builder 가 (1) 결제수단 cash 섞임 (2) store.logo_url · order_custom_display_id 누락 (3) items[].total gross 집계 — 세 가지 패치. 화면 쪽 코드 수정 없음.

## check:pr 요약

```
════════════════════════════════════════
 precheck 요약  PASS=5  FAIL=0
════════════════════════════════════════
  PASS: 머지 여부 (현재 브랜치는 미머지)
  PASS: origin/main 충돌 없음 · 최신 상태
  PASS: lint (바뀐 패키지 1개)
  PASS: typecheck
  PASS: 단위 테스트
════════════════════════════════════════
```

단위 테스트: 356 passed (19 files) · 로컬 playwright `m1-1129-b-qris-skipped-button.spec.ts` 8/8 PASS · 기존 회귀 `cd-pos-sync-v4-qris-none.spec.ts` 2/2 PASS · `cd-sync-flow.spec.ts` 12/12 PASS.

## PR 본문 Kyu 확인 항목 (PR #490 body 에 체크박스로 포함)

- [ ] POS → QRIS 선택 (Generate QR 전) → CD 손님 화면 Enter phone number 버튼 활성 (A)
- [ ] 번호 입력 Skip 후 Skipped 화면 약 5초 + "Enter phone number" 버튼 (B)
- [ ] 결제 완료 뒤 Skip → 5초 뒤 영수증 + 버튼 화면 유지 (Welcome 아님) (B)
- [ ] 영수증 위 검정 바 폭이 영수증 폭 이상 (C)

## 상시 조항

- 머지 금지 · 상시 조항 ⓒ (리허설 완료 후 Kyu 확인) · 50분 상한 · /loop · 예약 깨우기 금지 — 모두 준수.

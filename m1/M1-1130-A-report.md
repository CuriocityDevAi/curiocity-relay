PR-1 #N(정본 찾음 O) · PR-2 #N · PR-3 #N

# M1-1130-A 착지 보고

착지 시각: 2026-11-30 (약 01:13 WIB)
PR 순서: PR-2 → PR-3 → PR-1 (지시대로)

---

## 정본 대사표 (PR-1 B6)

| 항목 | 정본 출처 | 정의 | 현황 → 수정 후 |
|------|----------|------|----------------|
| pos_order_num | specs/domain/order-number.md §2.2 | 계산대 세션 내 손님 순번 (#N) — 영수증 TOP · 모든 POS 화면 · CD 코너 | 수정 전: Queue 블록 ✓ / 프린터 ✗ (Medusa) / ReceiptCard Order 행 ✗ |
| Medusa display_id | specs/domain/order-number.md §2.2 | 금지 — 화면 어디에도 표시 불가 | 수정 전: 프린터 Order #247 ✗ / ReceiptCard Order #247 ✗ |
| order_custom_display_id | specs/domain/order-number.md §2.3 | PIM-26B1060 — 영수증 하단만 | 변경 없음 |
| Receipt No. | §3 | R-YYMMDD-NNNN | 변경 없음 |

정본: `specs/domain/order-number.md` + `ledger/decision-kyu-pos-test-20261127-1301.md` (14:13 "보이는 Order #211 전부 #N으로")

---

## PR-2 — QRIS 탭 선택 즉시 payment_qris 신호 (B1)

**PR**: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/318
**브랜치**: fix/M1-1130-A-pr2-qris-cd-signal
**커밋**: 93c6894

### 변경 파일
- `app/checkout/tender-cash/[draftOrderId].tsx:141`: `checkout_review` → `payment_qris` (method=qris 선택 시)
- `__tests__/m3-1125-m-qris-cd-flow.test.ts`: Q1 describe/assertion 갱신

### 근본 원인
M3-1125-M Q1 결정으로 QRIS 탭 선택 시 의도적으로 `checkout_review`를 유지했으나, CD가 `tender.method === 'qris'`일 때만 Enter phone 활성화하는 구조여서 B1 버그 발생. 이제 QRIS 탭 선택 즉시 `payment_qris` emit.

### precheck
PASS=5 FAIL=0

---

## PR-3 — QRIS 결제 대기 폴링 10s→1s (B5)

**PR**: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/319
**브랜치**: fix/M1-1130-A-pr3-qris-poll-1s
**커밋**: b82afd8

### 변경 파일
- `app/checkout/tender-qris/[draftOrderId].tsx`: import AppState, interval 10_000→1_000, AppState.currentState==='active' 가드
- `__tests__/m3-1125-d-qris-qr-on-pos.test.ts`: (E) assertion 1s 폴링 + AppState 가드 갱신

### 서버 부하
- pending 상태(대기 화면 1개)에서만 1초 간격
- AppState.currentState !== 'active' (백그라운드)이면 요청 차단
- 화면 이탈 / qrisStatus !== 'pending' 시 clearInterval cleanup 기존 패턴 유지

### precheck
PASS=5 FAIL=0

---

## PR-1 — 영수증 주문 번호 #N 통일 (B6)

**PR**: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/320
**브랜치**: fix/M1-1130-A-pr1-receipt-order-num
**커밋**: feebbea

### 변경 파일
- `lib/printer/receipt-escpos.ts forkReceiptToArgs`: `order_display_id: snap.order_display_id ?? null` → `order_display_id: snap.pos_order_num != null ? snap.pos_order_num : null`
- `components/receipt/ReceiptCard.tsx:284`: `order_display_id` 기반 "Order #N" 행 제거
- `__tests__/m2-1123-e-receipt-queue-num.test.ts`: pos_order_num 기준으로 갱신
- `__tests__/m1-1127-h-receipt-escpos-r2.test.ts`: pos_order_num 기준으로 갱신

### 설계 선택
storeport vendored 파일(`lib/receipt-lines/*.ts`) 무수정 — parity 검사(`m1-1127-m-receipt-lines-sync.test.ts`) 통과 유지.
대신 `forkReceiptToArgs` 어댑터에서 `pos_order_num`→`order_display_id` 매핑으로 동일 결과.

### 프린터 출력 변화
- 이전: Queue #247 (Medusa display_id) + Order #247
- 이후: Queue #1 (pos_order_num) + Order #1
- pos_order_num=null(구 주문): Queue 없음, Order 없음 (회귀 0)

### precheck
PASS=5 FAIL=0 (테스트 1292개 통과)

---

## 미검증 사항

실 브라우저 실행 불가 (UI 테스트 환경 없음) — 단위 테스트로 확인.

| 항목 | 단위 테스트 | 실기 |
|------|------------|------|
| QRIS 탭 선택 → CD Enter phone 활성 | ✓ (m3-1125-m) | 미검증 |
| QRIS 결제 1s 폴링 간격 | ✓ (m3-1125-d) | 미검증 |
| 프린터 Queue #N · Order #N | ✓ (m2-1123-e · m1-1127-h) | 미검증 |
| ReceiptCard Order 행 없음 | ✓ (소스 어설션 없음 — UI) | 미검증 |

---

## 되돌리기 준비

각 PR은 독립적으로 revert 가능:
- PR-2 revert: B1 버그 복귀 (Enter phone 비활성)
- PR-3 revert: B5 버그 복귀 (10s 폴링)
- PR-1 revert: B6 버그 복귀 (Medusa display_id 표시)

의존 없음 — 3개 모두 개별 squash revert 가능.

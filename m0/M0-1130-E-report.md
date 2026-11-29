fork#319 REQUEST_CHANGES(타이머 정리 O · 매초 외부 호출 O) · fork#320 APPROVE(과거 결정 일치 O) · CI #319 playwright✅/e2e❌(기존) #320 playwright✅/e2e없음

---

# M0-1130-E 리뷰 보고

날짜: 2026-11-30  
대상: agilo-medusa-pos-fork PR#319 · PR#320  
작성 허브: M0 (눈으로만 — 코드 수정 없음)

---

## fork#319 — QRIS 폴링 10s→1s

**판정: REQUEST_CHANGES**

### 체크 항목

| 항목 | 결과 | 근거(파일:줄) |
|------|------|--------------|
| ① 타이머 정리 | ✅ O | `app/checkout/tender-qris/[draftOrderId].tsx:270` — `clearInterval(id)` cleanup 존재. `qrisStatus !== 'pending'` 조기 반환으로 미노출 상태에서 interval 미생성. AppState 가드 올바름. |
| ② in-flight guard | ⚠️ 없음 | `checkStatus`(`:211-262`) 에 guard 없음. 서버 응답 >1 s 시 동시 요청 가능. |
| ③ 외부 Xendit API | ⚠️ 매초 호출 O | `apps/commerce-core/src/api/admin/pos/orders/[id]/qris-status/route.ts:162-180` — pending 상태(DB에 captured_at/EXPIRED 없는 구간) 전체에서 `paymentModule.getPaymentStatus()` 호출. 10s 대비 10배. |
| ④ B5 증거 | ✅ | M1-1130-D Round F — Playwright headless + `page.route` 모킹: captured → success 화면 전환 376 ms. 1s 폴링으로 POS–CD 격차 max ~1 s 이내 → B5 해소 근거 충분. |

### REQUEST_CHANGES 사유

1. `checkStatus` in-flight guard 없음 — `useRef` boolean 플래그로 단순 해결 가능.
2. Xendit 외부 API 매초 호출 — guard 추가 시 사실상 동시 발화 차단 + 호출 빈도 감소. 또는 PR 본문에 "guard가 rate limiter 역할" 명시 필요.

현재 소규모(단일 매장)에서 Xendit 한도 초과 가능성은 낮으나, 10배 증가 사실 자체를 명시적으로 문서화해야 함.

### 직접 실행 근거

- storeport `qris-status/route.ts` 전체 읽음 — 외부 호출 경로 직접 확인.
- agilo-fork-test 에서 `git diff b10ce29...origin/fix/M1-1130-A-pr3-qris-poll-1s` 직접 실행.
- `gh pr checks 319` 직접 실행.
- master e2e run 46297529333 / PR#319 e2e run 46304760808 — 동일 단계 실패 직접 확인.

---

## fork#320 — 영수증 주문 번호 #N 통일

**판정: APPROVE**

### 체크 항목

| 위치 | 이전 | 이후 | 결과 |
|------|------|------|------|
| 화면 영수증 Queue 블록 (`ReceiptCard.tsx:251`) | `#{pos_order_num}` | 그대로 | ✅ |
| 화면 영수증 Order 행 (`ReceiptCard.tsx:281`) | `#{order_display_id}` ✗ Medusa | **제거** | ✅ §2.2 |
| ESC/POS Queue 블록 (`receipt-escpos.ts:128`) | `#{order_display_id}` ✗ Medusa | `#{pos_order_num}` ✓ | ✅ §2.2 |
| ESC/POS Order 메타 줄 (`receipt-escpos.ts:128`) | `#{order_display_id}` ✗ Medusa | `#{pos_order_num}` ✓ | ✅ §2.2 |
| 재인쇄 | 스냅샷 보존 | 그대로 | ✅ |
| Orders 상세 (`orders/[orderId].tsx:894`) | ReceiptCard 공용 | 위와 동일 | ✅ |

### 과거 결정 대조

`specs/domain/order-number.md §2.2` 정본 인용:
> "Medusa `display_id`(`Order #211`)는 화면·영수증에 노출 금지 — Kyu 11-27 14:13"
> "보이는 `Order #…` 은 전부 `#N`"

PR#320 가 그 결정을 그대로 구현. ✅ 일치.

### 프린터 덤프 번호 세 번 (Queue #42 / Order #42 / Order 42)

- **Queue #42** (상단 블록) = pos_order_num ✓
- **Order #42** (메타 줄) = storeport 메타 출력(어댑터가 pos_order_num→order_display_id 전달) ✓
- **Order 42** (하단 · `#` 없음) = storeport `resolveCustomDisplayId` → 픽스처에서 order_display_id=42 이 pos_order_num 과 우연히 동일. 프로덕션에서는 `Order PIM-26B1001` 형태 → **세 번 같은 번호 아님** · 결정대로.
- `No. R-261107-0001` 두 번 = `receipt_no` 필드(영수증 일련번호). 헤더+푸터. 주문번호 체계와 별개.

### pos_order_num 없는 옛 주문

`pos_order_num=null` → `forkReceiptToArgs` 가 `order_display_id: null` 전달 → Queue/Order #N 미노출. §2.2 "기존 주문 백필 없음" 규칙과 일치.

### Kyu 확인 필요

1. **ReceiptCard 하단 "Order 247" Medusa 폴백 범위** (`lib/receipt-custom-id.ts:9`): 닉네임 미설정 주문에서 `snap.order_display_id`(Medusa display_id)가 하단 "Order 247"(# 없음)으로 노출됨. §3 "닉네임 없는 매장 display_id 폴백 허용" vs §2.2 "Medusa display_id 화면·영수증 노출 금지"의 하단 긴 번호 영역 적용 범위. **PR#320 범위 밖·기존 동작 그대로** — 별도 판단 필요하면 후속 티켓.

---

## CI 잡별 표

### fork#319

| 잡 | 결과 | 시간 |
|----|------|------|
| route | ✅ pass | 50s |
| route (lint run) | ✅ pass | 32s |
| unit-tests | ✅ pass | 47s |
| flow-tests | ✅ pass | 50s |
| assertions | ✅ pass | 2m10s |
| playwright | ✅ pass | 6m59s |
| lint | ✅ pass | 57s |
| heavy-cloud | ⏭ skip | — |
| e2e · case 1 (실서버) | ❌ fail | 6m35s |

`e2e · case 1 (실서버)`: master run 46297529333 에서도 동일 단계("Playwright · 리허설 케이스") 실패 → **기존 실패 · 이 PR 무관**.

### fork#320

| 잡 | 결과 | 시간 |
|----|------|------|
| route | ✅ pass | 41s |
| route (lint run) | ✅ pass | 24s |
| unit-tests | ✅ pass | 37s |
| flow-tests | ✅ pass | 44s |
| assertions | ✅ pass | 1m17s |
| playwright | ✅ pass | 6m55s |
| lint | ✅ pass | 55s |
| heavy-cloud | ⏭ skip | — |

e2e case 1 job 없음.

### master 기준 여부

두 PR 모두 `baseRefOid = a8e37d4` — master `b10ce29` 보다 1 commit 뒤 (`fix(ui): jsx-no-leaked-render #316`). merge 전 rebase 권장.

---

## 증거

`m0/evidence/M0-1130-E/ci-checks.txt` — CI 잡 원본 출력.

## 미검증

- 실기기·운영 서버 접근 없음 (지시대로).
- PR#320 playwright: 보고 시점 완료 확인 (pass 6m55s).

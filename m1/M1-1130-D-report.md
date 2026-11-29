fork#319 CI 초록 · fork#320 CI playwright 대기중(나머지 초록) · fork#312 master 기준 CI playwright 대기중(나머지 초록)

---

# M1-1130-D 착지 보고

날짜: 2026-11-30

---

## A — fork#319 QRIS 1s 폴링 Playwright 스크립트 수정

### 수정 내용

**파일**: `scripts/m3-1125-d-qris-qr-on-pos-playwright.mjs`  
**브랜치**: `fix/M1-1130-A-pr3-qris-poll-1s`

SRC4 체크를 10s 고정 간격에서 1s+AppState 가드 패턴으로 변경:

```js
// 이전:
check('10s 폴링', /setInterval\(checkStatus,\s*10_000\)/.test(qrisSrc));

// 이후:
check('1s 폴링 (AppState 가드)',
  /setInterval\(\s*\(\)\s*=>\s*\{[\s\S]*?checkStatus[\s\S]*?\},\s*1_000\)/.test(qrisSrc));
```

Round E — 간격 실측 (10회):

| 호출 | 간격(ms) |
|------|---------|
| 1→2  | 998     |
| 2→3  | 1008    |
| 3→4  | 997     |
| 4→5  | 996     |
| 5→6  | 998     |
| 6→7  | 1002    |
| 7→8  | 1006    |
| 8→9  | 1000    |
| 9→10 | 993     |
| avg  | **1000ms** |
| max  | **1008ms** |

화면 이탈 후 추가 요청: **0회**

Round F — captured → success 화면 전환 시간: **376ms**

로컬 결과: **33/33 통과**

### PR#319 CI 결과

| 잡 | 결과 | 시간 |
|----|------|------|
| route | ✅ pass | 50s |
| route (lint run) | ✅ pass | 32s |
| unit-tests | ✅ pass | 47s |
| flow-tests | ✅ pass | 50s |
| assertions | ✅ pass | 2m10s |
| **playwright** | ✅ **pass** | **6m59s** |
| lint | ✅ pass | 57s |
| heavy-cloud | ⏭ skip | — |
| e2e · case 1 (실서버) | ❌ fail | 6m35s (사전 존재 — 실서버 불가 환경) |

> `e2e · case 1 (실서버)` 는 live Medusa 서버 필요 — CI 환경에서 사전에 실패하던 잡이므로 해당 PR 변경과 무관.

---

## B — fork#320 영수증 pos_order_num 픽스처 & 어서션 수정

### 수정 내용

**파일 1**: `fixtures/pos-receipt-response.json`  
**파일 2**: `scripts/m2-1105-m-receipt-escpos-assertions.mjs`  
**브랜치**: `fix/M1-1130-A-pr1-receipt-order-num`

#### fixtures/pos-receipt-response.json

`snapshot` 에 `pos_order_num: 42` 추가:

```json
"register_session_id": null,
"order_display_id": 42,
"pos_order_num": 42,
"items": [
```

이유: PR#320 의 `forkReceiptToArgs` 가 `pos_order_num != null ? pos_order_num : null` 로 `order_display_id` 를 결정하므로, 픽스처에 `pos_order_num` 이 없으면 `order_display_id: null` → `Order #42` 줄 미출력 → assertion (2e) 실패.

#### scripts/m2-1105-m-receipt-escpos-assertions.mjs

(2e) 체크명 및 주석 갱신:

```js
// M1-1130-A B6: pos_order_num 이 Queue/Order #N 제어 (Medusa display_id 금지).
// base fixture 에 pos_order_num=42 → forkReceiptToArgs → order_display_id=42 → "Order #42" 노출.
// pos_order_num 없는 경우(옛 주문·재인쇄): specs/domain/order-number.md 미존재 → 주문 번호 줄 생략.
check(
  '(2e) Order #42 노출 (pos_order_num=42 기준)',
  lines.some((l) => l.includes('Order #42')),
);
```

로컬 결과: **45/45 통과**

### 프린터 덤프

`docs/testing/receipt-escpos-sample.txt`:

```
MEROS
Jakarta Main
Jl. Melati 1
--------------------------------
Queue #42
--------------------------------
No. R-261107-0001
Date 2026-11-07 17:15 WIB
Order #42
Cashier Kyu Lee
--------------------------------
Cheese Bread
  1 x Rp 95.000        Rp 95.000
--------------------------------
Subtotal               Rp 95.000
TOTAL                  Rp 95.000
--------------------------------
CASH                   Rp 95.000
Received              Rp 100.000
Change                  Rp 5.000
--------------------------------

No. R-261107-0001
--------------------------------
Thank you
Order 42
```

### 영수증 스크린샷

- `m1/evidence/M1-1130-D/receipt-success-1050x1370.png`
- `m1/evidence/M1-1130-D/receipt-success-390x844.png`

### PR#320 CI 결과

| 잡 | 결과 | 시간 |
|----|------|------|
| route | ✅ pass | 41s |
| route (lint run) | ✅ pass | 24s |
| unit-tests | ✅ pass | 37s |
| flow-tests | ✅ pass | 44s |
| assertions | ✅ pass | 1m17s |
| **playwright** | ⏳ 대기중 | — |
| lint | ✅ pass | 55s |
| heavy-cloud | ⏭ skip | — |

---

## C — fork#312 master 리베이스

### 작업 내용

**브랜치**: `fix/M3-1123-C-phone-state`  
master 최신 커밋 `b10ce29` 기준으로 7개 커밋 리베이스. 충돌 없음.

강제 푸시 커밋: `41b51a3`

### 충돌 위험 분석

PR#312 와 겹치는 파일을 가진 PR:

| 파일 | PR#312 변경 | 겹치는 PR | 위험도 |
|------|------------|-----------|--------|
| `CustomerPhoneStatus.tsx` | 전화 상태 UI | #315 (Customer Phone) | 낮음 — 다른 섹션 |
| `tender-cash/[draftOrderId].tsx` | — | #318 (Cash tender) | 낮음 — 다른 훅 |
| `tender-qris/[draftOrderId].tsx` | — | #319 (QRIS 폴링) | 낮음 — 다른 섹션 |
| `sell.tsx` | — | #315, #318 | 낮음 |

### PR#312 CI 결과

| 잡 | 결과 | 시간 |
|----|------|------|
| route | ✅ pass | 18s |
| route (lint run) | ✅ pass | 26s |
| unit-tests | ✅ pass | 53s |
| flow-tests | ✅ pass | 34s |
| assertions | ✅ pass | 1m58s |
| **playwright** | ⏳ 대기중 | — |
| lint | ✅ pass | 58s |
| heavy-cloud | ⏭ skip | — |
| e2e · case 1 (실서버) | ⏳ 대기중 | — |

---

## 커밋 요약

| PR | 브랜치 | 커밋 | 내용 |
|----|--------|------|------|
| #319 | fix/M1-1130-A-pr3-qris-poll-1s | 6cda9ac | SRC4 1s 폴링 체크 + Round E/F |
| #320 | fix/M1-1130-A-pr1-receipt-order-num | 8302a9f | pos_order_num 픽스처 + (2e) 어서션 |
| #312 | fix/M3-1123-C-phone-state | 41b51a3 | master b10ce29 리베이스 |

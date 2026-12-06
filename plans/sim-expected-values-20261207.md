# 설계심 정답 값 확인 — 계획서 (M0-1207-F · 2026-12-07)

**배경**: Kyu 01:06 결정 (`ledger/decision-sim-purpose-20261207.md`) — "AI가 모르는 게 무엇이 정답인지를 모른다. 경로도 남기고, 입력한 값도 남기고." 지금 대본은 버튼 순서만 확인하고 금액·결제 상태·손님 화면 단계가 맞는지는 판단하지 않는다. 이 계획서는 그 공백을 닫는다.

---

## 1. 화면별 정답 값 후보 표

경로 범위 = CONTRACT §2 (기본 판매 · 번호 입력 · QRIS). 아래 모든 값은 `expected.json` 한 파일에 단계별로 묶인다.

| # | 화면 | 값 이름 (key) | testid | 앱 | assert_type | 서버 교차확인 | 비고 |
|---|------|--------------|--------|-----|------------|--------------|------|
| 1 | POS · Sell (장바구니 진입 후) | cart_items | `order-chips` 자식 수 | pos | exact | - | 같은 시드 → 고정 |
| 2 | POS · Sell | total_amount | `cart-pay` 버튼 텍스트 | pos | regex `^Rp[\d.,]+$` | - | 금액 형식 판정 |
| 3 | POS · Checkout | subtotal | `checkout-subtotal` | pos | exact | - | 세금 0% 시드 → subtotal = grand total |
| 4 | POS · Checkout | grand_total | `checkout-grand-total` | pos | exact | - | 고정 시드 → 고정 금액 |
| 5 | POS · QRIS 대기 | qris_amount | `qris-summary` | pos | exact | ✓ payment.amount | 서버 pending 금액과 일치 필수 |
| 6 | POS · QRIS 대기 | qr_svg_present | `qris-qr-svg` 또는 `qris-qr-placeholder` | pos | truthy | - | QR 렌더 여부 |
| 7 | POS · QRIS 대기 | cd_qris_visible | `qris-screen` | cd | truthy | - | CD도 QRIS 화면 전환 확인 |
| 8 | POS · QRIS 대기 | cd_qris_amount | `qris-amount` | cd | exact | - | CD 금액 = POS 금액 |
| 9 | POS · 결제 완료 (현금) | payment_method | `payment-complete-method` 또는 slip 내 결제수단 텍스트 | pos | exact `"현금"` | ✓ order.payment_status=paid | |
| 10 | POS · 결제 완료 (현금) | success_screen | `checkout-success-screen` | pos | truthy | - | 결제 완료 화면 뜸 |
| 11 | POS · 결제 완료 (QRIS) | payment_method | `payment-complete-method` | pos | exact `"QRIS"` | ✓ order.payment_status=paid | |
| 12 | POS · 영수증 | order_no_format | `slip-sequence` | pos | regex `^\d+$` | - | 숫자만 (매번 바뀜 → 형식만) |
| 13 | POS · 영수증 | receipt_visible | `payment-slip-card` | pos | truthy | - | |
| 14 | CD · 장바구니 | cd_cart_total | `cart-grand-value` | cd | exact | - | POS checkout-grand-total 과 일치해야 함 |
| 15 | CD · 번호 입력 | keypad_visible | `keypad-screen` | cd | truthy | - | |
| 16 | CD · 번호 입력 | countdown_running | `keypad-countdown-number` | cd | truthy | - | 타임아웃 카운터 표시됨 |
| 17 | CD · 적립 완료 | earned_panel | `earned-panel` | cd | truthy | ✓ loyalty.earn_id | |
| 18 | CD · 적립 완료 | earned_amount | `earned-amount` 또는 `earn-amount` | cd | regex `^Rp[\d.,]+$` | - | 금액 형식 판정 |
| 19 | CD · 결제 완료 | complete_panel | `payment-complete-panel` | cd | truthy | - | |

**총 후보 19개. 형식만 판정**: 주문 번호(`slip-sequence`) · 날짜·시각 포함 텍스트. 시드 고정 시 exact 판정 가능: cart_items · grand_total · qris_amount · cd_cart_total.

---

## 2. expected.json 형식 (채널 저장 구조)

채널 저장소 위치: `paths/<path_id>/expected.json` (PR #202 `paths/<id>/` 구조에 추가).

```json
{
  "version": 1,
  "path_id": "<id>",
  "app_id": "meros-pos-cd",
  "locked_at": "<ISO>",
  "payment_mode": "sandbox",
  "seed": "seed/default.json",
  "steps": [
    {
      "n": 4,
      "screen": "POS · Checkout",
      "values": [
        {
          "key": "grand_total",
          "testid": "checkout-grand-total",
          "app": "pos",
          "label_ko": "합계",
          "assert_type": "exact",
          "expected": "Rp 50.000"
        }
      ]
    }
  ]
}
```

버전 규칙: `version` 필드. 앱 의도 변경 → Kyu가 "정답 갱신" 클릭 → `version` 1 증가, 이전 버전은 `expected.v1.json` 으로 보관 (덮어쓰기 금지). `approvals.jsonl` 에 `{"type":"expected_bump","from":1,"to":2,"at":"<ISO>"}` 한 줄 추가.

---

## 3. 정답 값 확인 패널 — 화면 구성 (R2에서 구현)

승인 버튼 클릭 → 서버에 POST 전에 패널 열림.

```
┌─────────────────────────────────────────────────────────────┐
│  이 경로를 정답으로 승인하기 전에 값을 확인해 주세요.          │
├──────────────────────────────────────────────────────────────│
│  단계 4 · POS · Checkout                                     │
│  ✓  checkout-grand-total   합계      "Rp 50.000"             │
│  ✕  checkout-subtotal      소계      (값 없음 — 미입력)  [💬] │
│                                                              │
│  단계 6 · POS · 결제 완료                                     │
│  ✓  checkout-success-screen 결제 완료 화면 — visible          │
│  ...                                                         │
├──────────────────────────────────────────────────────────────│
│           [취소]      [전부 ✓ → 최종 승인]                    │
└─────────────────────────────────────────────────────────────┘
```

- ✕ 줄의 `[💬]` → 해당 단계로 이동 + 말풍선 대상 선택 모드 자동 진입.
- 모두 ✓ 여야 "최종 승인" 활성화.
- 화면 시안 상세는 오케가 아침에 별도 아티팩트로.

---

## 4. 말풍선 → 실패 케이스 단언 추가 규칙

말풍선이 해결(코드 수정 후 같은 경로 재생 → ✓) 되면:

1. 해당 말풍선 단계에 반대 단언 추가 가능 버튼 노출.  
2. 예: "QRIS 대기 단계에서 현금 결제 완료가 뜨면 안 됨" 말풍선 해결 → "이 단계에서 `checkout-success-screen` 이 보이면 실패" 단언 추가.  
3. expected.json 의 해당 step에 `{"key":"...", "assert_type":"absent", ...}` 항목 추가.  
4. 추가는 반드시 Kyu 클릭(자동 추가 금지).

---

## 5. 고정 테스트 데이터

| 항목 | 값 | 비고 |
|------|----|------|
| 상품 시드 | `seed/default.json` (Croissant 25,000 · Brownie 25,000 등) | PR#202 이후 고정됨 |
| 세금 | `pb1_pct: 0 · sc_pct: 0` | Checkout 소계 = 합계로 단순화 |
| 결제 테스트 모드 | `payment_mode: "sandbox"` — 가짜 서버가 100% 가로채므로 외부 연결 없음 | QRIS도 외부 API 호출 없음 |
| 흔들리는 값 | 주문 번호(매 세션 증가) · 날짜·시각 · QR 토큰 | `assert_type: "regex"` 또는 `"truthy"` 로 처리 |
| 번호 입력 케이스 | 고정 번호 `08123456789` (10자리) · 첫 방문 케이스 | 시드에 기존 고객 미등록 → 항상 첫 방문 |

---

## 6. 라운드 나누기

### R1 · 서버 (담당: M0 또는 M1)
**건드릴 파일**:
- `sim/core/store/channel.mjs` — `saveExpected({ pathId, expectedJson })` 함수 추가 (`paths/<id>/expected.json` 커밋·push). `loadExpected(pathId)` 함수 추가 (값 반환).  
- `sim/core/server/serve.mjs` — `/sim/approvals` POST 핸들러에 `expectedValues` 필드 수신 → `channel.saveExpected` 호출. `/sim/expected/:pathId` GET 핸들러 신설 (셸 패널이 현재 expected 조회용).

**없는 파일 신설**: 없음. 기존 channel.mjs 확장만.

**QC**: `sim/core/store/__tests__/channel-expected.test.mjs` 신설 (savePath 테스트 패턴 그대로).

---

### R2 · 셸 UI (담당: M2 또는 오케)
**건드릴 파일**:
- `sim/core/shell/app.js` — 승인 버튼 클릭 → `showExpectedPanel(steps)` 함수 호출. 패널 DOM 생성·표시. ✕ 행 → 말풍선 모드 진입. 최종 승인 클릭 → `expectedValues` 를 approval POST body에 포함.

**없는 파일 신설**: 없음.

**의존**: R1 완료 후 `/sim/expected/:pathId` GET 사용 가능.

---

### R3 · 대본 생성기 (담당: M0)
**건드릴 파일**:
- `scripts/sim-trace-to-playwright.mjs` — `--expected <path>` 옵션 추가. `generate()` 에 `expectedPath` 인자. 각 step에서 expected.json의 values 조회 → `expect(locator).toHaveText(...)` / `toBeVisible()` 단언 삽입. `assert_type: "regex"` → `toMatch(...)`.

**없는 파일 신설**: 없음.

**의존**: R1에서 expected.json 형식 확정 필요.

---

## 7. Kyu 결정 질문 (3개 · 권장안 포함)

**Q1. expected.json 버전 올리기 기준**  
앱 UI가 의도적으로 바뀔 때 (예: 금액 표시 단위 변경, 화면 추가) 이전 정답은 틀린 게 된다. 버전 올리기를 어떻게 할까?  
→ **권장**: "정답 갱신" 버튼을 패널에 별도 배치. Kyu가 클릭해야만 version+1 · 이전 버전 보관. 자동 갱신 금지.  
→ 대안: 매 승인마다 무조건 덮어씀 (이력 없어짐 · 비권장).

**Q2. 말풍선 → 반대 단언 전환 타이밍**  
말풍선이 해결됐을 때 "이렇게 되면 안 됨" 반대 단언을 expected.json에 넣는 흐름 — Kyu가 클릭해야 추가할지, 아니면 말풍선 해결 확인 순간 자동 추가할지?  
→ **권장**: Kyu 클릭으로만 추가. 자동 추가 금지 (Kyu가 반대 케이스의 적절성을 판단).  
→ 대안: 말풍선 resolve 시 자동 추가 + "이 단언 삭제" 버튼 (실수 가능성 있음).

**Q3. QRIS 외부 연결 표시**  
QRIS 는 가짜 서버가 100% 가로채므로 실제 외부 API 없이 재생 가능하다. 그래도 expected.json 에 `payment_mode: "sandbox"` 필드를 명시해 "이 경로는 샌드박스 전용" 임을 대본에서 경고할지?  
→ **권장**: 명시. `payment_mode: "sandbox"` 추가. 나중에 실서버 연결 경로가 생기면 `"live"` 로 구분.  
→ 대안: 필드 없이 묵시적으로 샌드박스로 간주 (문서 의존).

---

## 8. 계획서 체크리스트

- [x] 화면별 정답 값 후보 표 (19개)  
- [x] expected.json 채널 저장 형식  
- [x] 승인 패널 화면 구성  
- [x] 말풍선 → 반대 단언 규칙  
- [x] 고정 테스트 데이터  
- [x] 라운드 3개 · 건드릴 파일  
- [x] Kyu 결정 질문 3개 (권장안 포함)

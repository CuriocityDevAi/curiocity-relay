# pos-qris-failure-20261207 — QRIS 결제 실패·만료 시 POS 화면 설계

**작성일**: 2026-12-07  
**원장 대사**: decision-kyu-sim-test-20261207-0030 §B P-QF · decision-qris-20261112 (QR 15분 · 자동 재발행 OFF)  
**담당**: M3-1207-B

---

## §1 현재 동작 지도

### POS 흐름 (fork 파일:줄)

```
결제 탭 선택 (QRIS)
  → "Generate QR" 버튼 클릭
  → POST /admin/pos/orders/:id/tenders
      (fork) app/checkout/[orderId].tsx
      (server) storeport: tenders/route.ts → xendit-qris-provider.ts:initiatePayment
              Xendit POST /v3/payment_requests (channel_code=QRIS, expires=15분)
      ← {qr_string, expires_at, payment_request_id, test_mode}
  → navigate → app/checkout/tender-qris/[draftOrderId].tsx  (fork)
      1초 폴링 → GET /admin/pos/orders/:id/qris-status?payment_request_id=…
```

| 폴링 응답 `status` | POS가 현재 보여 주는 것 | 위치 (fork:줄) |
|---|---|---|
| `pending` | 카운트다운 타이머 + "Awaiting payment" | tender-qris/[draftOrderId].tsx:~L190 |
| `paid` / `captured` | `navigateToSuccess()` → 영수증 화면 | :~L155 |
| `expired` | "QR expired" 텍스트 + **[New QR] 버튼 하나** | :~L195 |
| `failed` | `checkError` 텍스트 "Payment failed — please try another method" **버튼 없음** | :~L174 |
| 클라이언트 HTTP 오류 ×3 | `checkError` 텍스트 "Can't check payment status" **버튼 없음** | :~L183 |

> **핵심 갭**: `failed` · 네트워크 오류 상태는 텍스트 에러만 노출되고 다음 행동(New QR · 다른 결제 · 취소) 버튼이 전혀 없다.

### 서버 상태 → qris-status 응답 표

| DB `xendit_status` | 트리거 | qris-status 응답 | 경로 (storeport) |
|---|---|---|---|
| `null` / `PENDING` | QR 생성 직후 | `{status:"pending"}` | qris-status/route.ts:L52 |
| `CAPTURED` | Xendit 웹훅 `payment_request.payment.paid` | `{status:"captured"}` | route.ts:L82 |
| `EXPIRED` | Xendit 15분 만료 | `{status:"expired"}` | route.ts:L91 |
| `FAILED` | 고객 결제 실패 (은행 거절 · 금액 불일치 등) | `{status:"failed"}` | route.ts:L91 |
| `CANCELED` | qris-cancel 엔드포인트 호출 | `{status:"expired"}` ※CANCELED→expired 매핑 | route.ts:L91 |
| (없음·webhook 지연) | Xendit 원격 조회로 보정 | `{status:"captured"}` | route.ts:L117 |
| (없음·세션 없음) | payment_request_id 불일치 | 404 → pollingErrCount++ | route.ts:L62 |

### 손님 화면(CD) 현재 동작

- POS가 `payment_qris` 스냅샷을 발행하면 CD `QrisScreen.tsx`(storeport)에 대형 QR + 금액 표시.
- 실패/만료 시 POS unmount cleanup이 `checkout_review` 힌트를 전송 → CD는 주문 요약으로 조용히 복귀.
- **실패 전용 CD 화면 없음.**

---

## §2 실패 종류별 캐시어 문구 초안 (영어)

| # | 실패 종류 | 1줄 이유 | 버튼 |
|---|---|---|---|
| F1 | QR 만료 (15분) | "QR expired — customer didn't scan in time." | [New QR] · [Pay another way] · [Cancel order] |
| F2 | 고객 결제 실패 / 은행 거절 | "Payment declined — customer's bank or app rejected the payment." | [New QR] · [Pay another way] · [Cancel order] |
| F3 | 고객이 앱에서 취소 | "Customer canceled in their QRIS app." | [New QR] · [Pay another way] · [Cancel order] |
| F4 | 상태 확인 불가 (네트워크) | "Can't reach server — check your internet connection." | [Check again] · [Pay another way] · [Cancel order] |
| F5 | 금액 불일치 | "Amount mismatch — please use another payment method." | [Pay another way] · [Cancel order] |

> **참고 F3**: 현재 서버는 `CANCELED`를 `expired`로 매핑. 앱에서 "고객 취소"와 "만료"를 구분하려면 서버 응답에 `canceled` status 추가 필요 (§4 신규 대사표 참조).

---

## §3 다음 행동 설계

### 버튼 동작

| 버튼 | 동작 | 현재 존재 여부 |
|---|---|---|
| **[New QR]** | `onNewQr()` 호출 — 기존 pending session cancel 후 `qris-regenerate` → 새 QR 발행 | 만료 화면에만 있음 (`qris-new-qr-btn`) |
| **[Pay another way]** | 먼저 `qris-cancel` 호출(이중 결제 방지) → `router.back()` → 결제 탭 복귀 | **없음** (router.back()은 Cancel 버튼) |
| **[Check again]** | `onCheckPayment()` 재호출 — 네트워크 오류 복구 후 수동 재시도 | 비만료 상태에서만 (`qris-check-btn`) |
| **[Cancel order]** | 확인 alert → 주문 취소 플로우 → Orders 탭 | **없음** |

### [Pay another way] 연결 (M2-1207-A 연동)

- M2-1207-A 진단 결과(현금·EDC 가용 여부)가 나오면 "Pay another way" 화면에서 가용 수단만 표시해야 한다.
- 이번 계획서 범위에서는 "결제 탭 복귀 + QRIS session cancel" 로 선구현 → M2-1207-A 완료 후 수단 필터를 추가한다.

### 손님 화면(CD)

- **단기(이번 라운드)**: 현재 unmount cleanup(`checkout_review` 복귀) 그대로 유지. 실패 전용 CD 화면 없음 — 캐시어가 구두 안내.
- **후속 라운드**: storeport CD에 `payment_qris_failed` 스냅샷 상태 추가 → "Payment unsuccessful · Please use another method" 메시지 표시.
  - 이유: CD 배포가 별도 릴리즈 필요 → 이번 라운드 scope 초과.

---

## §4 대사표 — 코어 있음 / 우회 / 신규

### 코어(Medusa / Xendit)에 이미 있음

| 항목 | 위치 | 설명 |
|---|---|---|
| `qris-regenerate` 엔드포인트 | storeport: `api/admin/pos/orders/[id]/qris-regenerate/route.ts` | New QR 발행 완성 |
| `qris-cancel` 엔드포인트 | storeport: `api/admin/pos/orders/[id]/qris-cancel/route.ts` | pending session 취소 — 완성·미연결 |
| `useQrisCancel` hook | fork: `api/hooks/pos-qris.ts` | UI 주석 처리 상태 |
| `onNewQr()` 함수 | fork: `tender-qris/[draftOrderId].tsx` | 만료 시만 노출 |
| `checkError` 텍스트 렌더 | fork: `tender-qris/[draftOrderId].tsx` | 버튼 없이 텍스트만 |

### 우회(현재 workaround 또는 미연결)

| 항목 | 현재 | 필요 변경 |
|---|---|---|
| `CANCELED` → `expired` 매핑 | storeport: `qris-status/route.ts:L91` | "고객 취소"를 F1 만료와 구분하려면 `canceled` status 추가 (옵션) |
| CD 실패 화면 | 없음 (checkout_review 복귀) | 후속 라운드에서 `payment_qris_failed` 추가 |

### 신규 필요 (이번 구현 대상)

| 항목 | 파일 | 작업 |
|---|---|---|
| 실패 UI 블록 (`failed` 상태) | fork: `tender-qris/[draftOrderId].tsx` | `failed` 분기에 F2/F3 메시지 + [New QR] [Pay another way] [Cancel order] 버튼 추가 |
| 네트워크 오류 UI 블록 | fork: `tender-qris/[draftOrderId].tsx` | `checkError` 렌더 블록에 [Check again] [Pay another way] [Cancel order] 버튼 추가 |
| [Pay another way] 로직 | fork: `tender-qris/[draftOrderId].tsx` | `useQrisCancel` 활성화 → cancel 후 `router.back()` |
| [Cancel order] 로직 | fork: `tender-qris/[draftOrderId].tsx` | confirm alert → 주문 취소 API → `router.dismissAll()` |
| 만료 화면 버튼 추가 | fork: `tender-qris/[draftOrderId].tsx` | 기존 [New QR] 옆에 [Pay another way] [Cancel order] 추가 |

#### 건드릴 파일 목록

| # | 파일 | 레포 | 변경 규모 |
|---|---|---|---|
| 1 | `app/checkout/tender-qris/[draftOrderId].tsx` | fork | 주요 변경 (UI 분기·버튼 추가) |
| 2 | `api/hooks/pos-qris.ts` | fork | `useQrisCancel` 주석 해제 |
| 3 | `apps/commerce-core/src/api/admin/pos/orders/[id]/qris-status/route.ts` | storeport | (옵션) `canceled` status 추가 |

#### 라운드 나누기

| 라운드 | 범위 | 선결 조건 |
|---|---|---|
| R1-서버 | storeport: `qris-status` 에 `canceled` status 추가 (옵션) | 없음 |
| R2-앱 | fork: 실패 UI 블록 + [Pay another way] + [Cancel order] + 만료 버튼 보강 | R1 옵션 완료 후 또는 독립 가능 |
| R3-CD (후속) | storeport CD: `payment_qris_failed` 스냅샷 상태 추가 | R2 완료 후 |

#### 자동 테스트 기대값 (경우별)

| 시나리오 | testID 존재 | 버튼 클릭 결과 |
|---|---|---|
| `status:"expired"` → 화면 | `qris-expired-block` visible · `qris-new-qr-btn` enabled · `qris-pay-another-btn` enabled · `qris-cancel-order-btn` enabled | - |
| `status:"failed"` → 화면 | `qris-failed-block` visible · 에러 문구 `qris-failed-label` · 3개 버튼 | - |
| `checkError` (network ×3) → 화면 | `qris-check-error` visible · `qris-check-again-btn` enabled · `qris-pay-another-btn` enabled | - |
| [New QR] 클릭 | `qris-screen` 여전히 visible · 카운트다운 리셋 · `qris-awaiting-block` visible | regenerate 호출 성공 |
| [Pay another way] 클릭 | qris-cancel 호출 → `router.back()` → 결제 탭 화면 | tender screen visible |
| [Cancel order] 클릭 | confirm alert → 주문 취소 → orders 탭 | order status `canceled` |

---

## §5 Kyu 결정 질문

### Q1 · [Pay another way] — qris-cancel 호출 여부

**질문**: "Pay another way" 버튼을 눌렀을 때, 먼저 `qris-cancel` 엔드포인트를 호출해서 미결제 QR을 무효화해야 하나요, 아니면 그냥 `router.back()`으로 복귀해도 되나요?

**권장안**: **qris-cancel 먼저 호출**. 이미 만료된 QR은 멱등으로 처리되므로 추가 비용 없음. 호출 없이 복귀하면 고객이 화면을 나간 뒤에도 15분 안에 구 QR로 결제할 수 있어 이중 결제 위험이 생깁니다.

---

### Q2 · [Cancel order] 확인 모달

**질문**: "Cancel order" 버튼에 확인 절차가 필요한가요? (1) 간단한 "Are you sure?" 알림 · (2) 매니저 PIN 필요 · (3) 확인 없이 바로 취소

**권장안**: **(1) 간단한 알림**("Cancel this order?") 1회. 매니저 PIN은 현금 인출·환불 등 금전 흐름이 있을 때만 (decision-p6 계열 대사 기준). 단순 미결제 주문 취소는 PIN 불필요.

---

### Q3 · 고객 화면 실패 메시지 — 이번 라운드 포함 여부

**질문**: QRIS 실패 시 고객 화면(CD)에 "Payment unsuccessful" 메시지를 이번 라운드에 포함할까요, 아니면 후속 라운드로 미룰까요?

**권장안**: **후속 라운드**. CD 변경은 storeport 별도 배포가 필요하고, 현재 unmount cleanup이 `checkout_review`로 되돌리는 것으로 충분합니다. 이번 라운드는 POS(캐시어) 화면만 개선해 가장 빠르게 "당황하는 캐시어" 문제를 해결합니다.

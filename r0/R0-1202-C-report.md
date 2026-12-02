PR #526 APPROVE · 구멍 해소 ✓ · 멱등 범위 적정 ✓(minor) · Xendit 호출 2회(happy) · 회귀 ✓ · 스펙 6/6 · QRIS 33/33

## 개요
- 리뷰 대상: storeport PR #526 · fix/m2-1202-b-qris-cancel-metadata · head d457cce9.
- 커밋: `3804423d fix(pos): M2-1202-B — QRIS 취소 결과 주문 metadata 기록 + 거절 경보` + `d457cce9 fix(pos): M2-1202-D — QRIS 취소 거절 (Xendit 5xx) 경보 구멍 메움`.
- 이전 리뷰 (R0-1202-B) 의 필수 3: "provider.cancelPayment 가 Xendit 5xx 를 흡수 → metadata CANCELED → 경보 0 → 손님이 살아있는 QR 로 결제 (돈 사고)".

## [REQ1] 멱등 범위 적정성 ✓ (minor follow-up)
- `xendit-qris-provider.ts:68-87` · `IDEMPOTENT_ERROR_CODE_RE = /^(ALREADY_|PAYMENT_REQUEST_ALREADY_|DATA_NOT_FOUND|RESOURCE_NOT_FOUND|INVALID_STATE)/i`, `IDEMPOTENT_MESSAGE_RE = /already[_\s-]?(canceled|expired|completed|settled|paid|refunded)|not[_\s-]?found|already in a terminal/i`.
- 404 + `ALREADY_*` + `*NOT_FOUND` 는 모두 안전 (이미 종단 상태). 5xx · `SERVER_ERROR` · 기타 4xx 는 `xendit_status: "error"` 로 흘러나와 route/steps 가 `QRIS_CANCEL_REJECTED` 로그 + metadata.error_message 기록.
- 유일한 걸림 포인트: bare `INVALID_STATE`. Xendit v3 payment_requests 공식 코드는 보통 더 구체적 (`PAYMENT_REQUEST_ALREADY_PAID`, `PAYMENT_REQUEST_NOT_IN_CANCELABLE_STATE` 등) 이라 `INVALID_STATE` 만으로 "결제 진행 중이라 취소 불가" 를 돌려주는 사례는 근거 재현 못함. 돈 안전은 이중 가드: (a) route.ts:122-132 가 호출 전에 DB `payments.captures` 를 보고 paid 면 cancel skip, (b) route.ts:307-331 이 호출 후 webhook capture 를 재확인해 `paid` 로 뒤집음. 그래도 whitelist 를 더 좁히거나 Xendit sandbox 로 실제 `INVALID_STATE` 회신 사례를 확인하는 follow-up 권장.

## [REQ2] Xendit `/cancel` 이중 호출 (설계 상 2회 · 테스트 수용) ✓
- route.ts:222 (steps.ts:162) 가 `provider.cancelPayment` 를 **먼저 직접 호출** → `xendit_status` 로 CANCELED/error 판정.
- 성공 시 `paymentModule.deletePaymentSession(session_id)` 호출 → `provider.deletePayment` (xendit-qris-provider.ts:280-289) 가 Stripe 패턴대로 다시 `cancelPayment` 로 위임.
- happy path 당 Xendit `/cancel` 가 **2회** 발생. 2번째는 Xendit 쪽에서 이미 CANCELED → `PAYMENT_REQUEST_ALREADY_CANCELED` (400) → provider 멱등 흡수.
- 테스트가 명시적으로 수용: `m2-1201-g spec:267, 558` 는 `cancelCalls.length` 를 `1 ≤ n ≤ 2` 로 허용 (주석까지 "happy path 는 2회").
- 돈 안전/정합성은 유효 (멱등 흡수) 지만 Xendit API 호출·로그·비용 측면에서 비효율. Follow-up: `provider.deletePayment` 가 `data.xendit_status === "CANCELED"` 또는 `data.xendit_canceled_at` 이 있으면 `cancelPayment` 를 skip 하는 가드.

## [REQ3] 회귀 ✓
- 응답 계약 불변: `{ ok, order_id, status: 'paid'|'expired'|'not_found', canceled: [...] }` · spec 의 cancel 1회 · 2회 멱등 · 5xx 경보 · 이미 취소 분기 모두 응답 계약 확인.
- paid 우선: 사전 `payments.captures` 체크 + 사후 webhook 경합 재확인.
- non-fatal metadata: route.ts:300-302, steps.ts:268-270 의 try/catch · 실패해도 응답 성공.
- 다른 주문 오염 0: body `payment_collection_id`/`payment_request_id` 로 좁히고, 모든 쿼리를 `filters: { id: order_id }` 로 scope.

## [REQ4] 실 테스트 결과
- 환경: 로컬 Postgres · `bash scripts/it.sh` (PORT=22088 auto 할당).
- `bash scripts/it.sh m2-1201-g` → **6/6 PASS** (106.1s)
  - qris-cancel · (a) 세션 DB 삭제·canceled · (b) Xendit /cancel 1회 · (c) qris-pending=none ✓ (2235 ms)
  - qris-cancel · 2회 호출 멱등 (수정 후 재취소 skip) ✓ (2650 ms)
  - qris-cancel · deletePaymentSession 거절 시뮬레이션 → metadata xendit_status=error · 응답 계약 불변 ✓ (23963 ms)
  - qris-cancel · Xendit /cancel 5xx → metadata xendit_status=error · 경보 1건 (M2-1202-D) ✓ (19302 ms)
  - qris-cancel · 이미 취소된 QR (멱등 흡수) → metadata CANCELED · 경보 0 (M2-1202-D) ✓ (22670 ms)
  - pos-void · pending QRIS 세션 포함된 draft 주문 void → Xendit /cancel 1회 · 세션 canceled ✓ (13520 ms)
- `bash scripts/it.sh qris` → **6 suites · 33/33 PASS** (전체 QRIS 회귀)
  - m2-1201-g-qris-cancel-void-session.spec.ts: 6/6
  - m2-1201-h-qris-status-remote.spec.ts: 2/2
  - pos-qris-simulate.spec.ts: 12/12
  - qris-receipt-parity.spec.ts: 2/2
  - refund-qris-tender.spec.ts: 4/4
  - refund-retry-qris.spec.ts: 7/7
- `jest src/modules/payment_xendit/__tests__/qris-xendit-bd.unit.spec.ts` → **22/22 PASS** (3.2s)
  - provider.cancelPayment 4분기 (정상 CANCELED · pr_id 결여 no-op · 멱등 흡수 CANCELED · 5xx error)
  - cancelPaymentRequest 호출 1건 · refund + webhook 스펙 포함.

## PR 액션
- APPROVE 코멘트 게시: https://github.com/CuriocityDevAi/storeport/pull/526#issuecomment-7342658056
- 수정·머지 없음.

## 결론
PR #526 **APPROVE**. R0-1202-B 가 지적한 "Xendit 거절 흡수 구멍" 은 provider 레벨에서 멱등/비-멱등 분기 + caller (route/steps) 가 `xendit_status === "error"` 를 읽어 경보 + metadata 기록으로 완전히 메워졌다. 돈 사고 재현 경로 (Xendit 5xx → 손님이 살아있는 QR 로 결제) 는 차단. 따라올 follow-up 두 건은 blocker 가 아님:
1. `INVALID_STATE` 광범 매칭을 Xendit sandbox 실 응답 근거로 좁히기.
2. `provider.deletePayment` 가 이미 CANCELED 인 session 에 대해 cancelPayment 2차 호출을 skip 하는 가드.

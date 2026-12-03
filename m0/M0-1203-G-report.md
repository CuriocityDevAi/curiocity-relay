#534 0b6bfc69 · 통합 2/2 ✓ · PIN 규칙 유지 ✓ · 앱 PIN 흐름 없음 · CI 전부 초록 ✓

# M0-1203-G — PR #534 통합 2건 초록

## 결과
- 최종 SHA: `0b6bfc69` (PR #534 `feat/M0-1203-F-qris-item-refund`)
- 통합 테스트 2/2: m0-1203-f-return-split-qris · store-day-rehearsal 모두 ✓
- CI 전체 초록 (run 47041470513)
  - heavy-mac-pos ✓ (15m46s)
  - heavy-mac-cd ✓ (1m44s)
  - check / route / markers-and-forbidden / changes-filter ✓
  - heavy-cloud skipping

## 변경 (2 commits, 3 files)
1. `997f305e test(pos-return): M0-1203-G — 통합 2건 초록 (BigNumber 변환 · QRIS PIN)`
   - `apps/commerce-core/integration-tests/pos/m0-1203-f-return-split-qris.spec.ts`
     - `sumRefund` 헬퍼: `Number(r?.raw_amount ?? 0)` → Medusa query 가 `raw_amount` 를
       `{value, precision}` JSONB 로 반환 → `Number({...})` = NaN.
     - 프로덕션 shared `toNum`(`apps/commerce-core/src/workflows/_shared/payment-utils.ts`)
       을 임포트, admin widget 패턴(`order-pos-timeline.tsx:121`) 과 동일한
       `toNum(r?.raw_amount?.value ?? r?.raw_amount)` 로 교체.
   - `apps/commerce-core/integration-tests/pos/store-day-rehearsal.spec.ts`
     - `"d. 반품 1건 — QRIS 주문"` 에 `computePin(seed.stock_location_id)` 결과를
       `manager_pin` 으로 전달. 주석에 `decision-p6-20261110 / M0-1203-F` 기록.
     - 서버 PIN 규칙은 변경하지 않음. 테스트가 결정에 맞춰진 것.
2. `0b6bfc69 fix(pos-return): M0-1203-G — split-tender 환불의 Xendit 영수 ID metadata 반영`
   - `apps/commerce-core/src/workflows/pos-return/steps/persist-returns.ts:91-99`
   - 기존: `method === "qris" && qris_refund_meta` 일 때만
     `metadata.returns[].xendit` 에 `refund_id · status · reference_id · payment_request_id` 저장.
   - split-tender 환불(`method='cash'` + QRIS pack Xendit 성공)에서 `refund_id` 가
     metadata 에 유실 → `#SF-1` `expect(lastRet.xendit?.refund_id).toBeTruthy()` 실패.
   - 변경: 조건을 `qris_refund_meta` 존재 여부로만 — QRIS pack 환불이 실제 발생한
     모든 경로에서 Xendit 영수 ID 가 저장되도록 보정. 분배 응답 · `xendit_refund`
     output · tender_results · status 는 변동 없음.

## PIN 규칙 — 유지 ✓
- 서버(`/admin/pos/orders/:id/return` route.ts:228-269) 는 M0-1203-F 로 세운 규칙
  (`hasCashTender || hasQrisTender` → PIN 필수) 그대로. 약화 없음.
- `decision-p6-20261110`: 실패·CASH·QRIS 환불 = 매니저 PIN. 이 PR 이 QRIS 몫을
  실 환불하도록 바꾼 이상 QRIS 환불에도 PIN 이 걸리는 게 맞다.

## 변경 전 QRIS-only 환불 PIN 상태 조사
- b3e59b40 **이전**(= b3e59b40~1): `return/route.ts` 의 `if (method === 'qris')`
  분기에 PIN 검증이 없음. `else` (method='cash') 에서만 PIN 요구 — 즉 **QRIS 단일
  환불은 매니저 PIN 없이 통과**했음.
  근거: `git show b3e59b40~1:apps/commerce-core/src/api/admin/pos/orders/[id]/return/route.ts`
  의 180~195 (method='qris' 분기, PIN 검증 없음) · 216~223 (else, PIN 요구).
- b3e59b40 **이후**: `hasCashTender || hasQrisTender` 로 PIN 범위 확장 →
  QRIS 환불에도 매니저 PIN 필수가 됨. store-day-rehearsal 테스트가 PIN 미전달이던
  이유가 과거 단일 QRIS 환불에 PIN 이 필요 없었기 때문.

## 앱 PIN 흐름 — 없음
- `apps/anchor/src/` (POS 프런트엔드 fork) 전수 조사 결과 `/admin/pos/orders/:id/return`
  또는 `/refund` 를 호출하는 UI 경로 **없음**. `apps/anchor/src/components/settings/preferences/manager-pin/`
  은 PIN 발급·검증 설정 화면, `apps/anchor/src/components/register/close-register-dialog/`
  는 교대 마감용. 반품/환불 전용 PIN 다이얼로그 UI 는 미구현.
- `apps/commerce-core/src/admin/` 측에도 반품/환불 호출 UI 없음 (`pos-settings/page.tsx`
  의 `refund` 는 영수 워터마크 설정 텍스트).
- 결론: 현재 PIN 규칙 변경은 서버 전용. 앱 측 다이얼로그 구현은 후속 티켓이 필요.
  fork(Agilo medusa-pos) 쪽 영향 없음 (fork 는 /return 직접 호출하지 않음).

## R0 지적 — 후속 제안
- `xendit-client.ts:277` refund-retry `reference_id` 가 랜덤 nonce 로 생성되는 건은
  이번 PR 범위 밖. **후속 티켓 제안**: Xendit refund idempotency 를 위해
  `${order_id}:${return_id}:retry-${n}` 처럼 결정론적 reference_id 로 교체 —
  네트워크 에러로 상태 미확정 시 동일 nonce 로 재시도해 Xendit 측 중복 환불 방지.

## 금기 준수
- Xendit 테스트 모드만 (`xnd_development_sf_test_*`) · 운영·개발 DB 쓰기 없음
- railway CLI 미사용 · /loop · 예약 자동 깨우기 없음 (CI 대기용 ScheduleWakeup 만)
- 커밋 메시지 느낌표 없음
- 러너 폴더(`~/projects/curiocity-relay`) 변경 없음 (리포트는 `~/.hub-runner/reports/m0/M0-1203-G/` 에만)

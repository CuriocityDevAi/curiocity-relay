계획서 commit `d5c18d38a` · 3건 대사 ✓ · 라운드 5개 (R0 docs · R1 서버 M0 · R2 테스트 M1 · R3 앱 M3 · R4 Kyu 실기) · Kyu 결정 3개 (D1 분배 표시 · D2 재시도 상한 · D3 drift 흡수 품목)

- 작업 worktree: `~/projects/curiocity-relay-wts/M0-1203-E`
- 첫 명령: `git -C ~/projects/curiocity-relay-wts/M0-1203-E remote -v` → `origin https://github.com/CuriocityDevAi/curiocity-relay.git (fetch/push)`
- push: `git push origin HEAD:main` → `41cb7b279..d5c18d38a` (fast-forward rebase after fetch)
- 산출물 1장: `plans/pay-backlog-20261203.md` (223 insertions · 코드 0)
- 조사 대상 (storeport 읽기만 · HEAD=2c6b08e5):
  - `apps/commerce-core/src/api/admin/pos/orders/[id]/tenders/route.ts` (:396-411 QRIS split 가드 · :761-848 다품목 할당 + CJ-3 마커)
  - `apps/commerce-core/src/api/admin/pos/orders/[id]/refund/route.ts` (:54-117 tenders[] 수용 · :417-469 QRIS preflight all-or-nothing)
  - `apps/commerce-core/src/api/admin/pos/orders/[id]/refund-retry/route.ts` (906줄 · retry + cash_fallback 두 모드 완비)
  - `apps/commerce-core/src/api/admin/pos/orders/[id]/return/route.ts` (:95-101 단일 method 수용 · :181-197 split+qris 가드)
  - `apps/commerce-core/src/workflows/pos-return/steps/compute-refund.ts` (:35-96 CASH→QRIS→CARD 분배)
  - `apps/commerce-core/src/workflows/pos-return/steps/execute-refunds.ts` (:216-263 **돈 구멍**: QRIS pack 에 Xendit 미호출)
  - `apps/commerce-core/src/api/hooks/payment/xendit/route.ts` (:1044-1069 늦은 SUCCEEDED → dup_refund_alerts)
  - `apps/commerce-core/integration-tests/pos/pos-tax-lines.spec.ts` (#AX-7 · #CJ-3 · #CJ-4 커버)
- 결정서 대사:
  - decision-p6-split-20261111 (S1~S4) — S1 상한 2 / S2 PIN / S3 CASH 먼저 / S4 preorder 배타 모두 서버 적용 확인.
  - decision-refund-failure-20261111 (A안) — 서버 멱등 + 마커 + 재시도 전부 구현됨 확인.
  - decision-qris-20261112 — 범위 외 (QR 수명/env). 참조만.
  - decision-qris-split-refund-20261113 (1=B · 2=C · Q1~Q7) — **1=B 입구 ✓ · 1=B 환불측 /return 미완 (R046 R1)** · 2=C 서버 완료 · 앱 UI 미완 (R047 R3).
- 핵심 발견 (돈 구멍):
  1. **R046**: `pos-return/steps/execute-refunds.ts` 가 모든 pack 에 Medusa `refundPaymentWorkflow` 만 호출 → QRIS pack 은 Xendit `/v3/refunds` 미호출 → 손님 QRIS 지갑에 돈이 돌아가지 않음. `/return` 라우트의 `method` 단일값 제약 때문에 split+QRIS 부분환불 경로가 Xendit 을 못 탐.
  2. **R047**: 서버 완료. 앱 anchor 에 반품 상세 화면 자체가 없어 "다시 시도 / 현금으로 돌려주기" 두 버튼 신설 필요.
  3. **R048**: 서버 CJ-3 마커 + CJ-4 drift-0 할당 둘 다 구현. 다품목 매장 롤아웃 전 (a) 마커 사후 조회 CLI 1개 + (b) 2/5 품목 매트릭스 테스트 3건 보강 권장.
- Kyu 결정 3건 (전부 보이는 금액 불변):
  - D1 R046 품목 환불 UI 에 분배 내역 (CASH/QRIS/CARD) 표시 여부 — 권장 = 표시.
  - D2 R047 /refund-retry 재시도 상한 — 권장 = 무제한 (현재 유지).
  - D3 R048 다품목 drift 흡수 품목 — 권장 = 마지막 품목 (현재 유지).
- 안전 가드 확인: 본 PR 은 docs-only (코드 0 변경) · Xendit 호출 0 · DB 쓰기 0 · railway CLI 0.
- 금지/권장 준수: `pnpm` / dev 서버 / 테스트 전혀 실행 안 함 (읽기 조사만). 결제 PR 특별주의 조항은 **후속 R1~R3** 에서 적용.

범위 밖 (명시 제외):
- 코드 변경 전부 (REQ "코드 0").
- Xendit 라이브 / KYC / 운영 데이터 접근.
- #246 (M0-1105-BQ) 과 연결된 서버 R1/R2 실제 구현 — 본 계획서는 "대사표" 까지만.

끝.

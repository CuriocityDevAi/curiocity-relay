PR #534 · QRIS 품목 환불 Xendit 호출 ✓ · 통합 2/2(로컬 신설 · CI 실행중) · 단위 19/19 pos-return · 전체 unit 979/980(1 skip) · CI pending

- PR: https://github.com/CuriocityDevAi/storeport/pull/534
- 브랜치: `feat/M0-1203-F-qris-item-refund` (worktree: `/Users/kyu.lee/projects/storeport-wts/M0-1203-F`)
- 베이스: `origin/main` @ `fe5f828b` · 커밋: `b3e59b4`
- `git remote -v`: origin https://github.com/CuriocityDevAi/storeport.git (fetch/push)

## 코어 변경 요약
- `execute-refunds.ts`: pack.method==='qris' 면 `tryXenditRefund` 를 `refundPaymentWorkflow` **앞**에서 호출 · 성공 시에만 Medusa refund 기록 · 실패 시 기존 partial-failure 흐름(tender_results 실패 · metadata.returns status='partial')으로 흘려 /refund-retry (retry · cash_fallback) 가 이어받게 함 (D2 재시도 무제한 유지). 첫 pack QRIS 실패용 `RefundFirstCallXenditRejectedError` 신설 → 400 `qris_refund_rejected` 하위 호환.
- `return/route.ts`: `:181-197` 단일 수단 QRIS 가드 제거 (split-tender 에서 method='qris' 허용) · PIN 규칙 = has_cash || has_qris 면 PIN · 라우트 preflight Xendit 선행 호출 삭제 · workflow output `qris_refund_meta` 를 `xendit_refund` 응답으로 조립 · body.method 하위 호환 유지.
- `workflow.ts` · `types.ts` · `index.ts`: `qris_refund_meta` 를 execute-refunds output → mint-receipt · persist-returns · workflow output 에 전파.
- D3 끝전 마지막 품목: 라인별 Math.round 유지 (compute-refund 는 읽기만) · drift 는 cross-tender plan 이 흡수.
- R048 결과물:
  - `scripts/cj3-marker-query.sh` (read-only psql · `metadata.pos_tax_lines_insert_failed` 조회)
  - `apps/commerce-core/src/workflows/pos-return/__tests__/multi-item-drift.unit.spec.ts` (4 케이스 — CASH-first 분배 · CASH 상한 초과 QRIS 전이 · 1 원 drift · S3 순서 가드)
- `docs/feature-map.yaml`: 신규 스크립트를 `infra.ledger-scripts` 에 등록.

## 테스트 결과 (로컬)
- `pnpm -C apps/commerce-core test` → **Test Suites: 83 passed** · **Tests: 979 passed · 1 skipped** (skip 은 기존).
- pos-return 범위만: 4 suites · **19/19 PASS**.
- 신설 통합 테스트(`m0-1203-f-return-split-qris.spec.ts`) 는 Medusa integration runner 가 필요 (실 DB) · 로컬 unit 환경에서는 실행 범위 밖. Xendit `/v3/refunds` 는 `globalThis.fetch` mock 전용 → 운영/개발 DB 쓰기 없음 · railway CLI 사용 없음 · 포트 8081/8082 접근 없음.
- `scripts/naming-check.sh` ✓ PASS.
- `node scripts/feature-map-check.mjs --pr` → 미분류 4 (모두 기존 · 내 신규 파일 매치됨).
- `pnpm -C apps/commerce-core typecheck` → 에러 0.

## CI (제출 직후)
- `markers-and-forbidden` ✓ pass (21s)
- `changes-filter` · `check` · `route` pending
- 지속 모니터링은 PR 코멘트/러너에 위임 (리포트는 1 회만 저장 · 60 분 상한 준수).

## 설계 선택 · 채택 · 이유 (PR 본문 요약)
- Xendit 호출 위치: ①라우트 preflight vs ②execute-refunds step → **②채택** (cross-pack 분배의 자연 지점).
- PIN 범위: ①method 별 vs ②has_cash||has_qris → **②채택** (QRIS 환불도 매니저 승인 대상 · 혼합 주문 일관).
- 실패 응답: ①신 code vs ②`qris_refund_rejected` 하위 호환 → **②채택** (POS 앱 변경 X).

## 확인 (실기)
- [ ] cash+QRIS 품목 환불 → 손님 Xendit 앱 환불 알림
- [ ] QRIS Xendit 실패 → /refund-retry retry · cash_fallback 두 경로 성공
- [ ] single-tender QRIS → 응답 shape · metadata 회귀 없음
- [ ] CARD 단일 → 승인번호만 (PIN 불필요) 회귀 없음
- [ ] 손님 화면 금액 변화 없음 (D1 분배 표시는 M3 라운드)

processes: [commerce-core.pos-void-refund, commerce-core.pos-tenders-fulfill, infra.ledger-scripts]

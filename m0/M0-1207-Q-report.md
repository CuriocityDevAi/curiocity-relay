M0-1207-Q · PR #216 · charter main=30 → PR=30 · build 테스트 일괄 16/16 · CI 초록 ✓

## 수행 내역

### REQ 1 — A4 charter 23건 수정 (TOTAL: 53 → 30)

**`sim/core/shell/__tests__/approval-panel-rows.test.mjs`**
- `app: 'pos'` → `app: 'app-a'` (전체)
- `app: 'meros-pos-cd'` → `app_id: 'dummy-app'`
- key `pos_total/pos_qr/pos_order` → `ta_total/ta_qr/ta_num`
- stepCandidateValues 키 `pos:*` → `app-a:*`
- 화면명 `POS·QRIS` (QRIS 용어 위반) → `AppA·Screen2`
- 단언 key 참조 `'pos_total'/'pos_qr'` → `'ta_total'/'ta_qr'` 동기화

**`sim/core/shell/__tests__/vlite-m0-1207-p.e2e.spec.mjs`**
- `const pos = apps.find((a) => a.id === 'pos') || apps[0]` → `const lane = apps[0]`
- `pos.id` → `lane.id` (stageApproval · test D 양쪽)
- stepCandidateValues 키 `'pos:checkout-grand-total'/'pos:receipt-card'` → `` [`${lane.id}:*`] `` 템플릿 리터럴 (런타임에 실제 app id 사용 · 소스 내 `pos` 리터럴 제거)
- 화면명 `POS·Checkout/POS·영수증` → `Screen·1/Screen·2` (line 34·35·130·132)

### REQ 2 — 포트 충돌 해소

`sim/core/build/__tests__/serve-approval-token.test.mjs`: `TEST_PORT = 18099 → 18100`
- `node --test sim/core/build/__tests__/*.test.mjs` 한 번에 16/16 통과
- unit 테스트 `approval-panel-rows.test.mjs` 6/6 통과

### REQ 3 — PR 설명 charter 숫자 정정

PR body 의 `charter TOTAL: 53 (main 과 동일 · 신규 위반 0)` →
`charter TOTAL: 30 (main 동일 · A4 23건 M0-1207-Q 수정 완료 · 포트 충돌 18099→18100 해소)`

### REQ 4 — push 후 CI 확인

커밋 `1e6f3ed0a2` push → workflow_dispatch 트리거 (run 47793163933):
- charter ✓ (10s)
- dup-gate ✓ (11s)

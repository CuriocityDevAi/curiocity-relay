M0-1207-F · PR #204 · 정답 값 후보 19개 · 라운드 3개 · Kyu 질문 3개

## 결과

- PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/204
- 브랜치: `docs/sim-expected-values-plan`
- 파일: `plans/sim-expected-values-20261207.md` (181줄)
- 커밋: 12f547b

## 계획서 요약

### 정답 값 후보 19개

| 화면 | 값 수 | assert_type |
|------|-------|-------------|
| POS Sell (장바구니) | 2 | exact · regex |
| POS Checkout | 2 | exact |
| POS QRIS 대기 | 4 | exact · truthy (서버 교차 1개) |
| POS 결제 완료 (현금/QRIS) | 3 | exact · truthy (서버 교차 1개) |
| POS 영수증 | 2 | regex · truthy |
| CD 장바구니 | 1 | exact |
| CD 번호 입력 | 2 | truthy |
| CD 적립 완료 | 2 | truthy · regex (서버 교차 1개) |
| CD 결제 완료 | 1 | truthy |

흔들리는 값(주문 번호·날짜·QR 토큰) → `regex` 또는 `truthy`. 시드 고정 시 금액은 `exact`.

### expected.json 형식 (채널 저장)

`paths/<id>/expected.json` — PR#202 paths/<id>/ 구조에 추가.  
필드: `version` · `payment_mode` · `seed` · `steps[].values[].assert_type`.  
버전 갱신: `expected.v{n}.json` 보관 · `approvals.jsonl`에 bump 이력 추가.

### 라운드 3개

| 라운드 | 담당 | 건드릴 파일 |
|--------|------|-------------|
| R1 서버 | M0 또는 M1 | `sim/core/store/channel.mjs` (saveExpected·loadExpected) · `sim/core/server/serve.mjs` (/sim/approvals · /sim/expected/:pathId) |
| R2 셸 UI | M2 또는 오케 | `sim/core/shell/app.js` (정답 값 확인 패널 · ✓/✕ · 말풍선 연결) |
| R3 대본 생성기 | M0 | `scripts/sim-trace-to-playwright.mjs` (--expected 옵션 · assert 삽입) |

### Kyu 결정 질문 3개

**Q1** expected.json 버전 올리기 기준 → 권장: "정답 갱신" 버튼 Kyu 클릭으로만  
**Q2** 말풍선 → 반대 단언 전환 타이밍 → 권장: Kyu 클릭으로만 (자동 추가 금지)  
**Q3** QRIS `payment_mode: "sandbox"` 필드 명시 → 권장: 명시

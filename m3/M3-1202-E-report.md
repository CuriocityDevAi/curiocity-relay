#122 커밋 b6f9e9f · verify 39/42(storeport 없음; storeport 시 41+fixme1/42) · #126 rebase aaf7c93 · verify 42/45(storeport 없음; storeport 시 44+fixme1/45) · 8093/8095 비움 ✓

## 수행 내역

### #122 fix (test/sim-v0-preserve, b6f9e9f)

**M-order-match (엄격화)**
- `cdNum === null` → `ok: false` + note `fixme:S5 — CD 번호 미노출` (기존: ok:true 소프트패스)
- run.sh: `FIXME_COUNT="$(grep -c '| ✕ |.*fixme:' ...)"` 1줄 추가 → `OK_COUNT + FIXME_COUNT >= REQUIRED_OK` 로 판정

**P-propver-back (스킵 제거)**
- `propCount < 2` 시 `window.__shell_state__.proposals` 에 스텁 2개 주입 후 반드시 검사 (기존: ok:true 스킵)

### #126 rebase (feat/sim-v1-map-merge, aaf7c93)
- test/sim-v0-preserve(b6f9e9f) 위에 V-1 커밋 1개 conflict-free rebase
- run.sh REQUIRED_OK=45 + FIXME_COUNT 규약 함께 적용됨

### 실측 결과 (storeport 미기동 · 8093 없음)

| 브랜치 | 커밋 | playwright | summary ✓+fixme/REQUIRED | run.sh 판정 |
|--------|------|-----------|--------------------------|------------|
| test/sim-v0-preserve | b6f9e9f | 18/18 pass | ✓38+fixme1/42 = 39 | ✕(storeport 3개) |
| feat/sim-v1-map-merge | aaf7c93 | 19/19 pass | ✓41+fixme1/45 = 42 | ✕(storeport 3개) |

**storeport 없이 실패한 3개**: B-qris · B-payment-successful · G-ask-phone (결제흐름 storeport 필요)
**fixme 1개**: M-order-match — `fixme:S5 — CD 번호 미노출` (우리 변경 의도대로 ✕ 처리됨)

storeport 기동 시 예상: V-0 → ✓41+fixme1/42 = 42 ≥ 42 (PASS), V-1 → ✓44+fixme1/45 = 45 ≥ 45 (PASS)

### 8093/8095 상태
run.sh가 띄운 serve.mjs 두 번 모두 정상 종료 · 8093/8095 비움 ✓

M0-1207-J · PR #207 · charter TOTAL main=42 → PR=30 · 테스트 12/12 · CI charter 초록 ✓

## 작업 요약

PR #207 (`feat/sim-expected-r1`) 의 `channel-expected.test.mjs` charter A4 위반 4건 수정.

## 위반 수정 내역

| 위치 | 이전 | 이후 |
|------|------|------|
| line 27 `app_id` | `'meros-pos-cd'` | `'demo-app'` |
| line 39 `app` | `'pos'` | `'anchor'` |
| line 180 `screen` | `'POS · QRIS 대기'` | `'checkout · qr-pending'` |
| line 185 `app` | `'pos'` | `'anchor'` |

## 검증 결과

- `sim-naming-check A4`: 4건 → 0건 (PASS)
- `sim-charter-check TOTAL`: 34 → 30 (≤42)
- `channel-expected.test.mjs`: 12/12 pass
- `channel-path.test.mjs`: 11/11 pass (회귀 없음)

## 커밋

`d30f3f04c4` — fix(sim-charter): M0-1207-J — channel-expected A4 위반 4건 중립 이름으로 교체

pushed to `feat/sim-expected-r1`

PR #157 · 3앱 선언 ✓ · report 0 ✓ · enforce ✓

## 작업 요약

- **브랜치**: `feat/sim-w3-callbacks-declare`
- **PR**: https://github.com/CuriocityDevAi/curiocity-relay/pull/157
- **커밋**: b4600cbb2

## 변경 파일

| 파일 | 변경 내용 |
|---|---|
| `sim/apps/meros-pos-cd/manifest.yaml` | `external_callbacks` Xendit payment webhook 선언 (worker_fanout) |
| `sim/apps/sample-toy/manifest.yaml` | `external_callbacks: []` — inbound webhook 없음 |
| `sim/apps/grownest-parent-child-mock/manifest.yaml` | `external_callbacks: []` — inbound webhook 없음 |

## 판정

- `bash scripts/sim-schema-check.sh` → 위반 0건
- `bash scripts/sim-schema-check.sh --mode enforce` → 통과 (exit 0)
- 코어·어댑터 미참조 — 기동 영향 0

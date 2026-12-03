PR #147 · 스키마 3앱 ✓ · 커머스 칸 0 ✓ · dry-run ✓

## 작업 요약

- PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/147
- 브랜치: `feat/sim-p7-grownest-mock`

## 생성 파일

| 파일 | 비고 |
|---|---|
| `sim/apps/grownest-parent-child-mock/manifest.yaml` | 부모·아이 2레인, 커머스 칸 0, data_source 선언 |
| `scripts/sim-boot-grownest-mock.sh` | 더미 어댑터 (echo READY 후 exit) |
| `sim/apps/grownest-parent-child-mock/flow/parent-child-sync.yaml` | 흐름 명세 |
| `sim/apps/grownest-parent-child-mock/names/ko.json` | 한국어 명칭표 |

## 판정

| 항목 | 결과 |
|---|---|
| `sim-schema-check` 3앱 (meros-pos-cd · sample-toy · grownest-parent-child-mock) | 위반 0건 ✓ |
| `sim-naming-check --mode report` A4 위반 | 0건 ✓ |
| `sim-boot.sh grownest-parent-child-mock --no-shell` READY 신호 | READY 8099 감지 ✓ |
| 공통 스키마 커머스 칸 (region·currency·store) | 0 ✓ — app_fixtures 미사용, data_source 공통 블록만 |

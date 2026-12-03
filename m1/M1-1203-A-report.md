PR #141 · 새 칸 3 ✓ · 샘플 3/3 · 기존 매니페스트 2/2 · 공통 칸 커머스 0 ✓

## 작업 요약

- **PR**: https://github.com/CuriocityDevAi/curiocity-relay/pull/141
- **브랜치**: `feat/sim-p1-schema`
- **커밋**: `50b9f08e9`

## 변경 파일 (3개)

| 파일 | 내용 |
|---|---|
| `specs/sim/manifest.schema.json` | v0.3 → v0.6: data_source · app_fixtures · proposal_run 추가 + $defs 2개(data_source · proposal_run) 신설 |
| `specs/sim/CHANGELOG.md` | v0.6 항목 추가 |
| `specs/sim/samples/devdb-copy.sample.json` | devdb_copy 모드 샘플 (신규) |
| `specs/sim/samples/fallback-seed.sample.json` | fallback_seed 모드 샘플 (신규) |
| `specs/sim/samples/grownest-mock.sample.json` | GrowNest 모의 샘플 (통화/매장 없음 · 신규) |

## 검증 결과

```
bash scripts/sim-schema-check.sh
[sim-schema-check] ④ B2 위반: 0 건 (스키마 검증 실패)

샘플 3/3 Node.js 간이 검증:
PASS: specs/sim/samples/devdb-copy.sample.json
PASS: specs/sim/samples/fallback-seed.sample.json
PASS: specs/sim/samples/grownest-mock.sample.json
3/3 passed
```

## 공통 칸 커머스 개념 확인

- `data_source` $def 에 region/currency/store 없음 ✓
- `proposal_run` $def 에 region/currency/store 없음 ✓
- GrowNest 샘플이 `app_fixtures` 없이 `data_source` 공통 칸만으로 붙음 증명 ✓

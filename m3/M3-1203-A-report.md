PR #142 · 스크립트 대조 11줄 · 스키마 ✓ · 기동 동작 변화 0 ✓ · 포트 비움 ✓

## 작업 요약

- **PR**: https://github.com/CuriocityDevAi/curiocity-relay/pull/142
- **브랜치**: `feat/sim-p2-meros-manifest` (base: `feat/sim-p1-schema`)
- **수정 파일**: `sim/apps/meros-pos-cd/manifest.yaml` 1개만

## 스크립트 대조표 (11항목)

| 선언 필드 | 스크립트 줄 | 동작 |
|---|---|---|
| `data_source.select.rule` | 163~177 | env_file 존재 → devdb_copy, 없으면 fallback_seed |
| `devdb_copy.env_file` | 157, 163~170 | `~/.curiocity/dev-db.env` · 권한 600 강제 |
| `devdb_copy.env_key` | 172 | `DEV_DATABASE_URL` 한 줄 safe-parse |
| `devdb_copy.dumper` | 234~248 | pg_dump_auto (M1-1202-G 서버 메이저 감지) |
| `devdb_copy.assert_counts` | 257~294 | [product, region] 행 수 복원 후 단언 |
| `devdb_copy.compat_filters` | 274~278 | `>= 17 → <= 16`: `SET transaction_timeout` 제거 |
| `fallback_seed.cmd` | 429~440 | `npx medusa exec ${app_dir}/seed/idr-seed.ts` |
| `fallback_seed.label` | 159 | "개발 DB 복사 아님 — 시험 상품" |
| `ephemeral_db.name_template` | 211 | `storeport_${db_tag}_${port}_${ts}` |
| `app_fixtures.region` | 541~563 | pick_by=currency_code · value=idr · fail_if_missing=true (exit 15) |
| `app_fixtures.store` | 계획서 §2.2 | id_template/name_template/default_currency_code 선언 |

## 체크 결과

- `bash scripts/sim-schema-check.sh` → **위반 0건 ✓**
- `bash scripts/sim-naming-check.sh --mode report` → **A4 위반 0건 ✓**
- `bash scripts/sim-try.sh feat/sim-p2-meros-manifest` → **READY 8093 97초 · devdb_copy · IDR ✓**
  - data source mode: `devdb_copy` ✓
  - seed 생략 (devdb_copy 모드) ✓
  - bootstrap 수집: region[idr] 선택 ✓
  - 포트 8093·8095 비움 ✓

## M2-1203-A 충돌 없음

`app_fixtures`는 `additionalProperties: true` 자유 객체. M2-1203-A가 `store.nickname` 필드를 추가해도 겹침 없음.

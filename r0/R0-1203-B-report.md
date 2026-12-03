#142 APPROVE · 대조 11/11 · 빠진 규칙 0 · 공통 칸 커머스 0 ✓

## 판정
자기 PR 제한으로 GitHub APPROVE 불가 → COMMENT에 판정 기재.

## 대조표 (11줄 재검증)

| 선언 필드 | 스크립트 줄 | 결과 |
|---|---|---|
| `data_source.select.rule` | 163~177 | ✓ |
| `devdb_copy.env_file` | 157, 163~170 | ✓ |
| `devdb_copy.env_key` | 172 | ✓ |
| `devdb_copy.dumper` | 234~248 | ✓ |
| `devdb_copy.assert_counts` | 257~294 | ✓ |
| `devdb_copy.compat_filters` | 274~278 | ✓ |
| `fallback_seed.cmd` | 429~440 | ✓ |
| `fallback_seed.label` | 159 | ✓ |
| `ephemeral_db.name_template` | 211 | ✓ |
| `app_fixtures.region` | 541~563 | ✓ |
| `app_fixtures.store` | 계획서 §2.2 (선언 전용) | ✓ |

## 체크

- 공통 칸 커머스(region/currency/store): 0 ✓
- `bash scripts/sim-schema-check.sh`: 위반 0 ✓
- 기동 실측: M3 보고 97초 · devdb_copy · IDR ✓ (포트 겹침 방지로 직접 기동 생략)

## 참고 (비차단)

`compat_filters.from: '>= 17'` 선언이 스크립트 실제 조건(`SRV_MAJOR > LOCAL_MAJOR`)보다 협소. 현 운영 PG17→16 기준에서는 정확. P-4 구현 시 일반화 검토 권장.

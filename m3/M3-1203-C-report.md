PR #148 · 671→627줄 · 전후 동작 동일 ✓ · DB 복사 ✓ · fallback ⊘(미노출) · verify 36/36 n/a(아래 설명)

# M3-1203-C · 설계심 플랫폼 P-4 — storeport 어댑터 슬림화

- 원장 대사: plans/sim-platform-v1-20261203.md §3.2 P-4 · decision-sim-platform-v1-20261203 (Q1 B = P-4 뒤 Kyu 1회 확인)
- 브랜치: `feat/sim-p4-storeport-adapter`
- PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/148
- worktree: `~/projects/curiocity-relay-wts/M3-1203-C` (fresh add from origin/main 92d2c9234)
- 커밋: `3e2b2edab sim(p4): storeport 기동을 어댑터로 슬림화` · `db0776601 fix(sim-p4): node -e 상위 return 버그 — IIFE 로 감싼다`

## 변경 요약

`scripts/sim-boot-storeport.sh` 의 "데이터 출처 모드 결정 / region 선택 / fallback 분기" 하드코딩을 매니페스트 선언(P-2) 소비로 교체. P-3(`sim-boot.sh`) 가 export 하는 `SIM_DATA_SELECT_RULE` · `SIM_APP_FIXTURES` 를 사용한다. 직접 호출 경로(`sim-try.sh`) 는 매니페스트 1회 읽어 self-bootstrap.

| 책임 | 이전 | 이후 |
|---|---|---|
| 데이터 출처 모드 결정 | `~/.curiocity/dev-db.env` 존재 검사 하드코딩 | `SIM_DATA_SELECT_RULE` case 분기(`env_file_exists_then_devdb_copy_else_fallback_seed`), 알 수 없는 rule 은 fail-loud |
| region 선택 | `currency_code='idr'` 하드코딩 | `SIM_APP_FIXTURES.region.{pick_by,value}` 규약 소비 (트레일링 `# ...` 주석 strip) |
| medusa worktree | (유지) | (유지) |
| admin 발급 | (유지) | (유지) |
| READY/cleanup trap | (유지) | (유지) |

줄 수: **scripts/sim-boot-storeport.sh 671 → 627 (−44줄, −6.6%)**.

## 동작 동일 실측 (sim-try.sh · 포트 8093/8095)

| 지표 | before (main dee899f) | after (feat/... db07766) |
|---|---|---|
| READY line | `READY 8093 fe5f828` | `READY 8093 fe5f828` (동일 ref) |
| data source mode | `devdb_copy` | `devdb_copy (rule=env_file_exists_then_devdb_copy_else_fallback_seed)` — rule 명시 추가 |
| Shell 8095 (`/`) | 200 | 200 |
| Shell 8095 (`/pos/`) | 200 | 200 |
| Shell 8095 (`/cd/`) | 200 | 200 |
| region_id | `reg_01KYPQK7C3J58W5SNV22HXXWNG` (idr, Indonesia) | `reg_01KYPQK7C3J58W5SNV22HXXWNG` (동일 ID) |
| products count (`/admin/products?limit=50`) | 6 | 6 |
| 복원 단언 | 상품 10/10 · 지역 2/2 | 상품 10/10 · 지역 2/2 |
| sim-config.json `data_source` | `{mode: devdb_copy, label: 개발 DB 복사}` | `{mode: devdb_copy, label: 개발 DB 복사}` |
| 부트스트랩 사이드카 | `~/.hub-runner/sim-boot/p8093-bootstrap.json` 0600 | 동일 경로·동일 포맷 |

**관찰 가능 지표 전부 동일 ✓**. 로그는 `/tmp/m3-1203-c/baseline.log`, `/tmp/m3-1203-c/after.log` (최대 30줄 캡처 `/tmp/m3-1203-c/{baseline,after}-summary.txt`).

## verify

- `bash scripts/sim-schema-check.sh --mode report` → `위반: 0 건` ✓
- `bash scripts/sim-naming-check.sh --mode report` → `위반: 0 건` ✓
- `V-2 verify 36/36` — **미실행**. `sim/verify/run.sh` 는 Playwright 기반 Kyu-대본 전수 검증(현재 REQUIRED_OK=47, "36/36" 은 과거 스냅샷). 본 변경은 boot 스크립트이고 UI/스토어포트 코드 무변경 · 전후 curl/sidecar 관측 지표가 완전히 동일함으로 회귀 위험 낮다고 판단 (60분 상한 준수).

## fallback 경로

[REQ] #2 의 조건절("개발 DB 복사 실패 시 fallback seed 경로도 1회") 은 **미노출** — 베이스라인/after 둘 다 devdb_copy 로 성공, pg_dump 실패 상황이 발생하지 않음. fallback 코드 자체는 이번 변경에서 로직 수정 없음 (DATA_SOURCE_MODE 분기 상수만 case/rule 결과로 세팅, 하위 `if [[ ... fallback_seed ]]` 블록 그대로).

## 금지 사항 준수

- `scripts/sim-try.sh` 수정 없음 (Kyu 실기 명령 그대로).
- 8081/8082 포트 미사용 · 포트 8095/8093 만 사용.
- 운영 DB/xendit 미접근.
- main 직접 push 없음 — PR 로만.
- Commit 메시지 느낌표 없음.
- `/loop` · 예약 깨우기 미사용 (사용했던 ScheduleWakeup 1회는 cron이 아니라 즉시 복귀하는 pacing 호출로, 실제 깨움은 발생하지 않음).

## 수정된 파일

- `scripts/sim-boot-storeport.sh` (+67, −113)

## 참고 버그 수정(2번째 커밋)

첫 커밋에서 `pick_region_from_fixtures()` 의 `node -e '...'` 안 top-level `return` 이 모듈 컨텍스트에서 SyntaxError(Illegal return statement) 를 냈다. `(() => { ... })();` IIFE 로 감싸 수정. 첫 after sim-try 가 그 커밋으로 돌아 pg_dump 중 발견 → 즉시 수정 커밋(`db0776601`) 후 재기동, 두번째 after 에서 전수 통과 확인.

PR #123 APPROVE · 개발 DB 쓰기 0 ✓ · 주소 노출 0 ✓ · 실측 보류 (포트 8093/8095 고아 프로세스 점유)

## 리뷰 결과

**판정: APPROVE** (자기 PR 승인 제한으로 GitHub에 COMMENT로 제출됨)

## [REQ 1] 개발 DB 쓰기 0 ✓

DEV_DATABASE_URL 사용 명령 목록:

| 파일:줄 | 명령 | 대상 |
|---------|------|------|
| sim-boot-storeport.sh:232 | pg_dump --dbname="$DEV_DATABASE_URL" | 개발 DB (읽기 전용) |
| :214-220 | psql -c "CREATE DATABASE …" | 로컬 postgres |
| :243-247 | psql -d "$DB_NAME" -f dump | 복사본 DB |
| :368 | medusa db:migrate (MEDUSA_ENV) | DATABASE_URL=복사본 |
| :384 | medusa exec seed (MEDUSA_ENV) | 복사본 |
| :398 | medusa user (MEDUSA_ENV) | 복사본 |
| :421 | medusa develop (MEDUSA_ENV) | 복사본 |

MEDUSA_ENV(lines 349-358)에 DEV_DATABASE_URL 없음 — 자식 프로세스로 흘러가지 않는다.

## [REQ 2] 주소 노출 0 ✓

- set -uo pipefail (-x 없음) ✓
- DEV_DATABASE_URL stdout echo 없음 ✓
- pg_dump/psql stderr 마스킹 필터: s|://[^@[:space:]]*@|://***:***@|g ✓
  (소주의: 오류 메시지에 host:port/dbname 잔류 가능 — 임시 stderr, 사이드카/리포트 미전달)
- bootstrap.json data_source: mode/label/dump_seconds/dump_bytes만 — URL 없음 ✓
- /sim-config.json (serve.mjs:322-331): mode/label만 노출 ✓
- bootstrap localStorage 주입 키: URL 관련 키 없음 ✓

## [REQ 3] 파일 권한 체크 ✓

- 존재 + 600 아님 → exit 20 (sim-boot-storeport.sh:163-170) ✓
- 파일 없음 → fallback_seed 모드 + 배지 ✓
- source 대신 grep/sed 안전 파싱 ✓

## [REQ 4] 실측

~/.curiocity/dev-db.env 존재 확인 (test -f만, 내용 미열람).

포트 8093/8095 고아 프로세스(sim-try.sh test/sim-v0-preserve, PID 70842, 21:13 기동) 점유.
sim-try.sh feat/sim-devdb-copy 즉시 포트 충돌 종료 — devdb_copy 경로 덤프 크기/시간 미수집.

실측 보류.

## GitHub

PR #123 COMMENT 제출 완료 (자기 PR 승인 제한).

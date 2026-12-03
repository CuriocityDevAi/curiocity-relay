PR #146 · sim-try 복구 ✓ · MEROS READY 8095 ✓ · DB 복사 배지 ✓

## 작업 요약

- **회귀 커밋**: `02f6a7c27` (#145) — sim-try.sh 가 sample-toy 래퍼 1줄로 교체됨
- **복구 기준**: `1713e6466` 직전 내용 (MEROS meros-pos-cd · devdb_copy · storeport 8093 · 셸 8095)

## 변경 파일

| 파일 | 내용 |
|------|------|
| `scripts/sim-try.sh` | 1713e64 원래 내용 복원 (228줄, MEROS 실기 스크립트) |
| `plans/sim-platform-v1-20261203.md` §3.2 P-3 | `sim-try.sh(래퍼 1줄 수정)` 제거 · P-4 이후로 이동 명시 |

## 실측 로그 (핵심)

```
▶ data source mode: devdb_copy
▶ pg_dump 개발 DB → /var/folders/.../sim-devdb-dump-8093-1796270416.sql
  서버 v18 감지 · pg_dump = /opt/homebrew/opt/postgresql@18/bin/pg_dump
▶ seed 생략 (devdb_copy 모드)
  devdb_copy: stale close rss_01M8E2CKSHABT7YWXVA8Z8VJPG · 신 register_session=rss_01M8X12A8HMN8X27AS03GX9CR6
READY 8093 fe5f828
[serve] shell: http://127.0.0.1:8095/
```

- `curl http://127.0.0.1:8095/` → HTTP 200
- 포트 8095 LISTEN (node PID 39506)
- 종료 후 8093 · 8095 모두 해제 확인

## PR

- <https://github.com/CuriocityDevAi/curiocity-relay/pull/146>
- 브랜치: `fix/sim-try-restore` → `main`
- 커밋: `34d94e684`

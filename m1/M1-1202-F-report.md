개발 DB 복사 실패 · 덤프 nMB n초 미달성 · 상품 n 미확인 · IDR ✗ · 배지 ✗ · verify -/- · 포트 비움 ✓

## dev-db.env
`~/.curiocity/dev-db.env` 존재 확인 ✓

## 기동 로그 발췌
```
▶ data source mode: devdb_copy
▶ pg_dump 개발 DB → (읽기 전용 · 평문 URL 로그 금지)
pg_dump: error: aborting because of server version mismatch
pg_dump: detail: server version: 18.7 (Debian 18.7-1.pgdg13+5); pg_dump version: 16.16 (Homebrew)
✗ pg_dump 실패 — 개발 DB 접근/권한 확인 (url 마스킹됨, 평문 노출 없음)
✗ storeport 비정상 종료
▶ 정리 완료
```

## 실패 원인
`scripts/sim-boot-storeport.sh:232` — `pg_dump --format=plain --dbname="$DEV_DATABASE_URL"` 호출 시 클라이언트(16.16 Homebrew)와 서버(18.7 Debian) 메이저 버전 불일치로 중단.  
pg_dump 는 서버 버전 ≤ 클라이언트 버전이어야 하나, 개발 DB 서버가 18.7로 로컬 pg_dump 16보다 높아 거부.

## 포트 상태
8093 · 8095 — LISTEN 없음 ✓ (스크립트 정리 완료)

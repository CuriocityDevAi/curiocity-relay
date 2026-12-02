# 설계심 — 개발 DB 복사 접속 설정 (1회)

Kyu Mac 로컬에만 두는 파일 **`~/.curiocity/dev-db.env`** 에 개발 DB 접속 URL 을 한 줄 넣어
두면, 설계심(`scripts/sim-try.sh` · `scripts/sim-boot-storeport.sh`)이 기동 때마다
개발 DB 를 `pg_dump` 로 읽어 **복사본**을 만들어 쓴다. 개발 DB 에는 쓰기/마이그레이션 금지 —
덤프만 읽는다.

파일이 없으면 깨끗한 로컬 DB + IDR 시험 상품 seed 로 뜬다 (지금 방식). 셸 머리에
"개발 DB 복사 아님 — 시험 상품" 배지가 뜬다.

---

## 1. Railway 에서 개발 DB URL 복사

1. Railway 콘솔 → 개발 환경 프로젝트 → Postgres 서비스.
2. **Variables** 탭에서 `DATABASE_URL` 복사. 형식: `postgresql://<user>:<pass>@<host>:<port>/<db>`.
3. 이 URL 은 로컬 설정에만 둔다 — relay 리포, 로그, PR, 리포트에 평문 노출 금지.

## 2. 파일 만들기

```
mkdir -p ~/.curiocity
chmod 700 ~/.curiocity
cat > ~/.curiocity/dev-db.env <<EOF
DEV_DATABASE_URL=postgresql://...PASTE_HERE...
EOF
chmod 600 ~/.curiocity/dev-db.env
```

권한 `600` 이 아니면 `sim-boot-storeport.sh` 가 거절한다.

## 3. pg_dump 버전 맞추기 (M1-1202-G)

스크립트가 기동 시 개발 DB 서버 메이저 버전을 자동 감지해 맞는 `pg_dump` 를 고른다.
개발 DB 가 PostgreSQL 18 이면 `postgresql@18` keg 가 필요하다.

```
# keg-only 설치 — 기존 postgresql@16 서비스·데이터에 영향 없음
brew install postgresql@18
```

해당 버전 keg 가 없으면 스크립트가 fail-loud 로 종료하고 위 명령을 안내한다.

덤프 버전이 로컬 PG 버전보다 높을 때(예: 개발 DB=18 · 로컬=16)는 호환 필터가
자동 적용되어 `SET transaction_timeout` 등 하위 버전 미지원 구문을 제거한 뒤 복원한다.

---

## 4. 확인

```
# 파일 권한 — 600 이어야 함
stat -f '%OLp' ~/.curiocity/dev-db.env

# 설계심 기동 (파일 감지 → devdb_copy 모드)
bash scripts/sim-try.sh
```

기동 로그에서 다음이 보이면 성공:

- `▶ data source mode: devdb_copy`
- `▶ pg_dump 개발 DB → /tmp/sim-devdb-dump-...` (평문 URL 로그 없음)
- `dump 완료 · N초 · N MB`
- `▶ 복사본 복원 → storeport_sim_...`
- `  devdb_copy: stale close ... · 신 register_session=...`

셸(http://127.0.0.1:8095/) 머리에 **"개발 DB 복사"** 녹색 배지.

파일을 지우고 다시 띄우면 `fallback_seed` 모드(주황 배지 "개발 DB 복사 아님 — 시험 상품").

## 5. 지역은 IDR

`sim-boot-storeport.sh` 부트스트랩이 `/admin/regions` 조회 결과에서 `currency_code='idr'`
인 지역을 고른다 (첫 번째 아님). 복사본에 EUR 등 다른 지역이 함께 있어도 IDR 만 쓴다.
없으면 fail-loud — 조용히 다른 통화로 넘어가지 않는다.

## 6. 보안·격리

- 개발 DB 에는 쓰기/마이그레이션/삭제 절대 없음 — `pg_dump` 로 읽기만.
- 설계심 안의 모든 주문·변경은 복사본(`storeport_sim_<port>_<ts>`) 에만 쌓이고,
  종료 시 복사본 DB 와 worktree 와 사이드카가 전부 삭제된다.
- `DEV_DATABASE_URL` 은 `sim-boot-storeport.sh` 자식 프로세스에만 흘러간다 —
  `echo`/로그/사이드카/`stderr` (에러 메시지 URL 마스킹됨) 어디에도 평문 노출 없음.
- 복사본에 함께 복사되는 기존 POS 페어링·register_session 은 재사용하지 않는다 —
  설계심 기기 전용으로 새 open 세션을 발행하고 새로 페어링.

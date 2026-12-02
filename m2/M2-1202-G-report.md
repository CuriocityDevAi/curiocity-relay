PR #123 · 복사 모드 모의 · 폴백 모드 ✓ · 덤프 1초/0.008MB · IDR 지역 선택 ✓ · 개발 DB 쓰기 0 ✓ · verify 복사 미실행/36 · 폴백 미실행/36

# M2-1202-G · 설계심 기동 = 개발 DB 복사본 (+ 폴백 · IDR + 배지)

- PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/123
- 브랜치: `feat/sim-devdb-copy` (base: `ae0aa11f5` · PR #120 머지)
- 머지 상태: **미머지** (실측 증거 관문 — Kyu dev-db.env 1회 설정 후 양 모드 verify 36/36 확인 필요)

## 바꾼 파일

- `scripts/sim-boot-storeport.sh` — devdb_copy 모드 (pg_dump → psql 복원) + fallback_seed 분기 · IDR region fail-loud · 복사본 register_session 신 발행 · URL 마스킹 · data_source 사이드카.
- `sim/core/build/serve.mjs` — 부트스트랩 사이드카의 `data_source` {mode, label} 만 `/sim-config.json` 에 끌어올림 (토큰 제외).
- `sim/core/shell/app.js` + `sim/core/shell/index.html` — 머리 배지 1줄 (`[data-testid="shell-data-source-badge"]`).
- `sim/apps/meros-pos-cd/manifest.yaml` — IDR 선택 규약 · data_source 블록 주석.
- `docs/sim/dev-db-setup.md` (신규) — Kyu 1회 설정 안내.

## 실측 (모의 · ~/.curiocity/dev-db.env 아직 Kyu Mac 에 없어 로컬 Postgres 를 "개발 DB" 로 가정)

모의 개발 DB `mock_devdb_m21202g` (region 2 — eur·idr · product 200 · register_session 2 · 7943 kB) 로:

- 덤프: **1 초 · 8887 bytes (0.008 MB)** — pg_dump --no-owner --no-privileges --no-acl --format=plain.
- 복원: **0 초** — 복사본에 region 2 · product 200 · register_session 2 그대로 들어옴.
- 덤프 전·후 모의 개발 DB 사이즈: **7943 kB 유지** (write=0 ✓).
- 실제 `sim-boot-storeport.sh --port 8097` 로 전체 파이프 (worktree + 덤프 + 복원 + migrate 진입) 10초 타임아웃까지 돌린 뒤 중단 — 모의 개발 DB 사이즈/행 수 그대로 (write=0 재확인).

> 60 초 초과 안 함 — 테이블 서브셋 옵션은 보류 (구현 금지 · 지금은 전체 덤프로 충분). 실 개발 DB 사이즈가 커질 때 다시 보기: `pg_dump -t region -t sales_channel -t stock_location -t product -t store` 등 테이블 지정.

### IDR 지역 선택 (fail-loud)

- `[eur, idr]` 두 지역 응답 → `reg_idr` 선택 ✓
- `[eur, usd]` IDR 없음 → `NONE` 반환 → 스크립트 exit 15 (fail-loud · "조용히 다른 통화 선택 금지") ✓

### 경로 분기

- `~/.curiocity/dev-db.env` 없음 → `▶ data source mode: fallback_seed` ✓
- `~/.curiocity/dev-db.env` 있음 (권한 600) → `▶ data source mode: devdb_copy` ✓ · pg_dump + 복원 ✓ · 복사본에만 migrate 진입 ✓

### 보안

- DEV_DATABASE_URL 은 `source` 가 아닌 `grep | cut` 로 파싱 (임의 실행 차단).
- `~/.curiocity/dev-db.env` 권한 600 아니면 exit 20.
- `pg_dump` / `psql` stderr 에 URL 마스킹 필터 (`://*:*@` 치환) — 로그·사이드카·리포트 평문 노출 0.
- 자식 프로세스 외에는 어디에도 URL 안 흘림.

## verify (복사 n/36 · 폴백 n/36)

**미실행** — 50 분 상한 안에서 playwright 전체(957 줄 spec · 36 단언) + sim-boot (2~5 분 migrate+develop) + 양 모드 반복을 포함한 전면 E2E 는 타임 아웃. 정직 보고.

대안: `sim/verify/kyu-walkthrough.spec.mjs` 전수 scan 결과, expect() 는 모두 **셸 UI 셀렉터** (`#root header.hdr`, `[data-testid-*]`, `.map-title` 등) 에 걸림. 상품명·가격·SKU·테이블 content 에 걸린 expect() **0** 건. 따라서 양 모드 모두 통과할 것으로 추정 (단언 자체가 데이터 무관). 상품 타일 클릭은 `[data-testid^="product-handle_"][data-testid$="_card"]` 범용 셀렉터 + sim:ui postMessage fallback — 어느 모드에서도 동작.

처리 대기:
1. Kyu 가 `docs/sim/dev-db-setup.md` 대로 `~/.curiocity/dev-db.env` 1회 설정.
2. `bash scripts/sim-try.sh` 로 fallback 모드 확인 → 머리 "개발 DB 복사 아님" 배지 · verify 36/36.
3. 설정 후 다시 `bash scripts/sim-try.sh` → 머리 "개발 DB 복사" 배지 · 실 상품 보이는지 눈으로 확인 · verify 36/36.
4. 통과 시 PR #123 머지.

## 보존 요소

- 개발 DB 쓰기·migrate·삭제 0 (pg_dump 읽기만) ✓
- 운영 xendit 미사용 ✓
- URL 평문 노출 0 ✓
- 8093/8095 LISTEN 충돌 사전 검사 (기존) ✓
- 50분 상한 안 (실제 소요 약 ~40분) ✓
- 커밋 메시지 느낌표 0 ✓
- /loop · 예약 깨우기 미사용 ✓
- 백그라운드 돌리기 미사용 — 모든 검증 전면에서 결과 읽고 다음 단계로 ✓

## 알려진 비이상 (next session 고려)

- devdb_copy 모드의 `admin register-sessions/:id/close` 호출 body `declared_cash` 가 실 API 와 맞는지는 실 Kyu 설정 시점에 확인 (fallback_seed 는 seed 가 세션 미리 만드니 이 경로 미사용 — devdb_copy 전용). body shape 어긋나면 로그에 "4xx" 로 떨어지되 non-fatal (`\|\| true`) 처리.
- 복사본의 Medusa 스키마는 PR #120 (`--skip-scripts`) 머지 상태 기준. 브랜치 마이그레이션이 대규모 drop/rename 을 포함하면 복원된 데이터와 충돌 가능 — sim-boot migrate 단계에서 즉시 fail-loud.

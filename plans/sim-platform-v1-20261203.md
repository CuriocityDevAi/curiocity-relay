# 설계심 플랫폼 계획서 v1 — 코어에서 MEROS 떼기 + 개발 DB 복사 매니페스트화 (M3-1202-H · 코드 0)

- 날짜: 2026-12-03 (WIB · 재고 시각 12-02 22:57~23:12 Kyu)
- 모델: opus · bg · relay `docs/sim-platform-v1` 브랜치 PR (main 직접 push 금지)
- 원장 대사:
  - `ledger/decision-sim-platform-vision-20261202.md` (Kyu 22:57 원문 · 22:59 "추천대로 가자" — V-2 뒤 플랫폼 라운드 끼움 · R-β 앞당김)
  - `plans/sim-platform-20261201.md` — 헌장 v0.2 대조 · A4 위반 11 파일 · M-α 8 라운드
  - `ledger/decision-sim-devdb-copy-20261202.md` — 개발 DB 복사(가) 채택 · 접속 정보는 Kyu Mac 로컬 1 파일(1회) · 프롬프트에 노출 금지
  - relay #129 · PR "feat(sim): 설계심 데이터 = 개발 DB 복사 (M2-1202-G)" — 복사 로직이 `scripts/sim-boot-storeport.sh` 안에 있음
  - PR #131 V-2 **머지**(2026-12-02 16:35Z · `5df55b57b`) — 두 모드·색 4단계·안 가본 길 완료
  - `plans/sim-ai-proposal-20261203.md` (M0-1202-H · relay #134) — R-β3 "AI 제안 = 진짜 코드 브랜치" · 매니페스트에 `proposal_run` 블록 추가 예정
  - 🔴 회귀 금지(Kyu 12-01 13:41 "되던게 안 되거나 하면 안 됨") · 보존 목록 CONTRACT v2 §9
- 지위: 본 계획서는 **M-α 재단** 이다. `plans/sim-platform-20261201.md` 와 어긋나면 **본 문서 §2·§5 가 기준** (사유: 12-02 V-2 머지·sample-toy 추가·data_source 코드 머지 로 재측정 필요). 헌장과 어긋나면 헌장이 이긴다.
- 전제: 본 라운드는 **계획서 1장**. 코드 0. 승인 아침에 받음.
- **재발방지**: 다른 앱을 예로 들 땐 그 앱 리포·원장을 먼저 확인하고 출처를 적는다.

---

## 0. 요약 한 줄

**지금:** V-2 머지(색 4단계·두 모드·안 가본 길 ✓) + sample-toy 견본 앱 ✓ + 매니페스트 스키마 v0.3 ✓ + 개발 DB 복사 로직 ✓ **단**, 복사 로직 전체가 `scripts/sim-boot-storeport.sh`(671줄) 안에 박혀 있고, 코어 `sim/core/**` 는 **매니페스트의 `data_source` 블록을 읽지 않는다**(파일:줄 아래). A4 위반은 **코어 소스 6 파일 · 실질 코드 2 · 주석/CLI 기본값 4** 로 20261201 (11 파일 · 139 회) 대비 약 45 % 감소.
**본 계획:** V-2 뒤·V-3 앞 사이에 **플랫폼 라운드 8 개 (P-1~P-8 · 각 30~45분 · 총 ≈4.5h)** 를 끼워 (a) 코어에서 MEROS 잔재 떼기 (b) 개발 DB 복사를 매니페스트 `data_source` 선언으로 끌어올리기 (c) `scripts/sim-boot.sh` 를 기본 기동기로 승격 — 를 수행. V-3~V-7 와의 겹침은 §5 표에서 선후로 해결(겹침 = `sim/core/shell/app.js` 공유 · 라운드 사이 머지로 정렬).
**Kyu 질문 3개 §7**. 권장안 전부 적어 뒀고 아침 1 분이면 답 가능.

---

## 1. [REQ] 1 — 지금 대사표 (재측정 · main 기준 · 12-02 16:40Z)

### 1.1 코어의 앱 이름·앱 전용 경로 잔재

`sim-naming-check.sh` (현재 `report` 모드) 와 raw grep 두 번 돌려 교차 확인:

| # | 파일:줄 | 종류 | 20261201 대비 | 의견 |
|---|---|---|---|---|
| 1 | `sim/core/bridge/test-host.html:137` | **실 코드** — `body: { store: { id: 'store_01', name: 'Meros Demo', default_currency_code: 'IDR' } }` · `:145 demo@meros.id` | 유지 | **A4 위반** — 목업 서버 응답 하드코드. 매니페스트 `fixtures.store` 블록 or 어댑터 쪽으로 이동 필요. |
| 2 | `sim/core/model/package.json:8` | **CLI 기본값** — `"generate": "node cli.mjs paths apps/meros-pos-cd"` | 유지 | **A4 위반** — CLI 기본 인자가 특정 앱. 인자 없으면 fail-loud 로 변경. |
| 3 | `sim/core/shell/app.js:1128` | 주석 — `// 어느 프레임을 anchor 로 할지 결정.` | 부분 해소 | **false-positive** (anchor = 영문 용어 · 앱 이름 아님). 유지 가능. |
| 4 | `sim/core/model/vitest.config.mjs:17` | 주석 — `// MEROS 경로 열거(@xstate/graph getSimplePaths)가 state 수가 많아 수십 초` | 유지 | 주석 1 줄 — "앱별 경로 열거" 로 치환. |
| 5 | `sim/core/build/serve.mjs:79` | 주석 — `// 미지정 = 전체 레인(현상 유지 — MEROS 는 이번 라운드에서 sim-boot.sh 를 안 쓰므로 영향 0).` | 신규 | 주석 1 줄 — "앱 매니페스트의 lanes 전부" 로 치환. |
| 6 | `sim/core/model/__tests__/fixtures/toy-app/model/machine.js:2` | fixture 주석 — `// 있는지만 검증하는 fixture. MEROS 이름 같은 제품 특화 어휘를 쓰지 않는다.` | 신규 | 주석 1 줄 — "앱별" 로 치환. |

**집계 (20261201 vs 지금)**

| 항목 | 20261201 | 지금(2026-12-02) | 변화 |
|---|---|---|---|
| A4 위반 파일 (실·주석 합) | 11 | **6** | − 5 |
| 코어 소스 (`sim/core/**/*.{js,mjs,html,ts}`) 에서 `meros\|pos-cd\|customer-display\|anchor\|wing\|care-agent\|qris\|xendit\|midtrans` 등장 회 | 139 | **≤ 10** (대부분 주석 · 실 코드 2 곳) | − ~92 % |
| 실질 코드(주석 제외) 위반 | 다수 | **2** (`test-host.html` fixture · `package.json` CLI 기본값) | 대폭 감소 |
| `APP_IDS=['pos','cd']` 하드코드 (`shell/app.js`) | 10+ 지점 | **0** | 전 삭제 |
| `apps/meros-pos-cd` import (코어 build) | 다수 | **0** | 전 삭제 |
| 프레임 폭 `pos=820/cd=520` 하드 (`shell/app.js`) | 있음 | **0** (매니페스트 presets 로 이동) | 삭제 |
| 브랜드 "MEROS · POS ↔ 손님 화면" (`shell/app.js`) | 있음 | **0** | 삭제 |

> **해석**: 20261201 M-α R-α4 (코어 청소) 는 **R-α 묶음과 V-1/V-2 를 지나며 사실상 완료**. 남은 건 (a) fixture 응답 1 곳 (b) CLI 기본 인자 1 곳 (c) 주석 3~4 줄. "코어에서 MEROS 떼기" 의 **엔지니어링 부분은 작아졌고**, 지금 남은 큰 작업은 **개발 DB 복사의 매니페스트화**(§1.2).

### 1.2 앱 전용 스크립트가 하는 일 — `scripts/sim-boot-storeport.sh` 671줄

20261201 플랜(§2.2)은 이 스크립트를 "앱 무관 기동기로 래핑" 만 목표로 뒀다. 그 뒤 12-02 M2-1202-G 로 **개발 DB 복사** 가 들어가면서 **스크립트가 더 두꺼워졌다**(≈ 212 → 671 줄). 다음 역할을 전부 직접 수행:

| # | 범위 (줄) | 하는 일 | 매니페스트화 가능? | 근거 |
|---|---|---|---|---|
| 1 | 7~33 | 설명/약속(일회성 DB · trap · develop 자식 종료) | ✓ (매니페스트 `teardown`) | 이미 부분 선언 |
| 2 | 50~90 | `--port`·`--ref`·`--db-tag` 파싱 · LOCK_DIR 포트 슬롯 | 부분 (매니페스트 `boot.concurrency_limit`) | 이미 반영 |
| 3 | 92~141 | 포트 선점·EADDRINUSE 재시도·stale 프로세스 정리 | ✗ 스크립트 범위 (OS 특화) | 유지 |
| 4 | 145~179 | **data_source 결정** — `~/.curiocity/dev-db.env` 존재 → `devdb_copy`, 없으면 `fallback_seed`. 권한 600 아니면 거절. URL 로그 금지 | **매니페스트 `data_source` 선언으로 끌어올림 (본 계획 핵심)** | 결정-devdb-copy |
| 5 | 182~195 | storeport worktree 생성 · node_modules symlink | 부분 (매니페스트 `boot.worktree: true`) | 신규 선언 가능 |
| 6 | 210~226 | 일회성 DB `storeport_<tag>_<port>_<ts>` 생성·drop | ✓ (매니페스트 `data_source.ephemeral_db.name_template`) | 신규 |
| 7 | 229~302 | **devdb_copy 구현** — pg_dump(서버 메이저 감지) → psql 복원 → 행 수 단언 → 호환 필터 (transaction_timeout 제거) | ✗ 상세 로직은 storeport 전용 어댑터에 남김, **매니페스트는 "이 어댑터로 복사" 지시만** | 설계 분리 |
| 8 | 303~411 | medusa 환경변수·admin 계정 발급·trap cleanup | 부분 (매니페스트 `admin` · `env_exported` 이미 있음) | 유지 |
| 9 | 420~560 | **fallback_seed 모드** 상품 seed · IDR region 선택 | `seed.cmd` = 매니페스트 `data_source.fallback_seed.cmd` · `region.currency` = 매니페스트 `app_fixtures.region.value` (앱 전용) | 신규 |
| 10 | 565~670 | 사이드카 bootstrap.json 작성 · `READY ${port} ${sha7}` 송출 | 이미 선언됨 | 유지 |

**결론**: (4)·(6)·(9) 3 구간이 "앱 안다/모른다" 의 **가장 큰 애매함**. **본 계획 §2 매니페스트 `data_source` 블록** 으로 이를 끌어올리면, `sim-boot-storeport.sh` 는 **storeport 전용 어댑터(≈ 300 줄로 줄어듦)** 가 되고, `scripts/sim-boot.sh` 가 매니페스트를 읽어 (a) data_source 모드 분기 (b) ephemeral DB 네이밍 (c) fixtures region 선택 을 **공통으로 지시** 한다. 다른 앱(§3 GrowNest 웹 모의)도 **매니페스트 1 장 추가 + 어댑터 스크립트 1 장 추가** 로 붙는다.

---

## 2. [REQ] 2 — 목표 구조: 코어 / 앱 어댑터 / 매니페스트

### 2.1 블록도 (지금 vs 목표)

```
지금                                     목표 (P-1 ~ P-8 뒤)
─────                                    ─────────────────
sim/core/**  ── 앱 이름 6 흔적           sim/core/**  ── 앱 이름 0 (sim-naming-check enforce ✓)
sim/apps/<app>/manifest.yaml ── 매니페   sim/apps/<app>/manifest.yaml ── 매니페스트
   (lanes · boot · clock · observe …)      (+ data_source · + fixtures · + proposal_run § AI 제안 §4 연결)
scripts/sim-boot-storeport.sh (671줄)    scripts/sim-boot.sh (매니페스트 로더 · 공통 ≈ 150줄)
   = 전부 storeport 전용 지식 혼재         scripts/sim-boot-storeport.sh (storeport 어댑터 · ≈ 300줄)
                                              = Medusa·pg_dump·region 선택 등 storeport 특화만
                                           scripts/sim-boot-<app>.sh (앱별 어댑터 · 신규 추가 지점)
```

### 2.2 매니페스트 선언 항목 초안

기존 v0.3 (`specs/sim/manifest.schema.json`) 에 **아래 3 블록을 추가**. 기존 필드는 그대로 유지.

> **공통 스키마 원칙 (Kyu 결정 12-03)**: 공통 스키마(`manifest.schema.json`)에는 **앱 무관 칸만** 넣는다. `region·currency·store` 같은 커머스/앱 전용 개념은 **공통에 넣지 않는다** — 코어가 해석하지 않는 자유 객체 `app_fixtures` 에만. 공통엔 "기동 뒤 필수 행 수 단언(`data_source.assert_counts`)" 처럼 앱 종류에 무관한 칸만.

```yaml
# ───── 신규 1: data_source ─────────────────────────────────────────────
data_source:
  # (가) 개발 DB 복사 모드 (선택) — Kyu 결정 12-02 17:32.
  devdb_copy:
    env_file: '${HOME}/.curiocity/dev-db.env'   # 권한 600 강제
    env_key: DEV_DATABASE_URL                   # 한 줄만 safe-parse
    # pg_dump 서버-메이저 자동 감지 (M1-1202-G). 로컬 하위면 호환 필터 적용.
    dumper: pg_dump_auto
    # 복원 후 단언 (행 수 ≠ 원본 → fail-loud). ← 앱 무관 공통 칸 (테이블명은 앱이 선언)
    assert_counts: [product, region]
    # 상위 → 하위 복원 시 제거할 미지원 구문 (server-major → local-major 라벨 매핑).
    compat_filters:
      - from: '>= 17'
        to:   '<= 16'
        remove_sql_prefix: ['SET transaction_timeout']
  # (나) fallback — 복사 못 할 때 앱 전용 시드 (cmd 는 앱이 선언).
  fallback_seed:
    cmd: 'tsx ${app_dir}/seed/idr-seed.ts --db ${db_name}'
    label: '개발 DB 복사 아님 — 시험 상품'
  # 선택 규칙 (현 sim-boot-storeport.sh 149-179 동치).
  select:
    rule: 'env_file_exists_then_devdb_copy_else_fallback_seed'
  # 매 실행 1회성 DB (D1).
  ephemeral_db:
    name_template: '${app_id}_${db_tag}_${port}_${ts}'
    teardown: drop

# ───── 신규 2: app_fixtures (앱 전용 · 코어 비해석 · 자유 객체) ────────
# region·currency·store 같은 커머스 개념은 여기에. 코어는 이 블록을 해석하지 않는다.
# 각 앱 어댑터 스크립트가 이 값을 읽어 자신의 seed/bootstrap 로직에 사용.
app_fixtures:
  region:
    pick_by: currency_code      # storeport 어댑터가 읽는 앱 전용 힌트
    value: idr
    fail_if_missing: true       # 조용히 다른 통화 금지 (M2-1202-G)
  store:
    id_template: 'store_01'     # test-host.html fixture 응답 해소 (§1.1 #1)
    name_template: '${title} Demo'
    default_currency_code: '${app_fixtures.region.value}'

# ───── 신규 3: proposal_run (R-β3 · sim-ai-proposal 연결 · §4) ─────────
# (plans/sim-ai-proposal-20261203.md §2.3 worktree 모드 · 본 계획은 "자리"만 잡음 · 실 구현은 R-β3)
proposal_run:
  mode: worktree                        # worktree | overlay(폐기) | preview_url(채택 ✕)
  base_cmd: 'scripts/sim-boot.sh ${manifest}'
  branch_env: SIM_BRANCH                # claude-code 가 설정하는 ref
  port_env: SIM_PORTS
  max_live: 2                           # 동시 N=2 상한 (집 iMac 자원)
  data_source: '${data_source}'         # 상동 블록 재사용 (공통)
  ttl_hours: 24
```

**추가 안 할 것**: `boot.cmd`, `clock`, `observe`, `flows`, `names`, `bootstrap`, `admin` — 이미 v0.3 에 있음 · 재선언 금지.

### 2.3 두 번째 가상 앱 (GrowNest 웹) — 매니페스트 1 장 모의 예시

> **출처 확인 (Kyu 12-03 지적 반영)**: 아래 내용은 `CuriocityDevAi/grownest` 리포 `README.md`·`package.json`·`src/domain/` 을 직접 확인 후 작성. 지어낸 사실 없음.
> - 리포: https://github.com/CuriocityDevAi/grownest (동면 중 · 설계심 붙임 = 미래 가정)
> - 스택: React 18 + Vite 4 (프론트) · Express 5 + server.cjs (백엔드) · PostgreSQL (pg ^8.20)
> - 화면: 부모(parent) · 아이(child) 모바일 웹 2개. 교사 포털 없음.
> - 도메인 모델: 미션(mission) · 활동 기록(activity) · 연속 달성(streak). 통화·지역·매장 개념 없음.

**가정**: `grownest` 앱을 설계심에 붙인다. 레인 2 개 (부모 화면 `parent` · 아이 화면 `child`). 개발 DB 는 별도 Railway 프로젝트.

```yaml
# sim/apps/grownest-parent-child/manifest.yaml (가상)
id: grownest-parent-child
title: GrowNest 부모·아이 화면 (설계심 어댑터)
version: '1'

lanes:
  - { id: parent, kind: web, label: '부모 화면',  mount: { url: 'http://127.0.0.1:${port}/' } }
  - { id: child,  kind: web, label: '아이 화면',  mount: { url: 'http://127.0.0.1:${port}/' } }

boot:
  cmd: 'bash scripts/sim-boot-grownest.sh --port ${port} --db-tag sim --ref ${ref:-origin/main}'
  ready_signal: 'READY ${port} ${sha7}'
  cold_time_sec: 90

teardown: { on: [SIGINT, SIGTERM, EXIT] }

# ★ 신규 블록 (본 계획 §2.2) — data_source 는 공통, app_fixtures 는 앱 전용
data_source:
  devdb_copy:
    env_file: '${HOME}/.curiocity/grownest-dev-db.env'
    env_key: DEV_DATABASE_URL
    dumper: pg_dump_auto
    assert_counts: [mission, activity]   # GrowNest 도메인 테이블 (src/domain/activities.ts 등)
  fallback_seed:
    cmd: 'node ${app_dir}/scripts/seed-demo.cjs --db ${db_name}'
    label: '개발 DB 복사 아님 — 데모 가족 1세트'
  select: { rule: 'env_file_exists_then_devdb_copy_else_fallback_seed' }
  ephemeral_db:
    name_template: '${app_id}_${db_tag}_${port}_${ts}'

# app_fixtures: GrowNest 는 통화·지역·매장 개념 없음 → 이 블록 생략 가능 (옵셔널)

# flows / names — grownest 전용 (clock 없음 — Express 서버에 sim-clock 없음)
flows:    [ { path: 'flow/parent-child-sync.yaml', scope: 'GrowNest 2-레인 전제' } ]
names:    [ 'names/parent.json', 'names/child.json' ]
```

**증명 포인트** (본 계획서가 다른 앱도 붙음을 증명하는 방식):
1. 새 파일 추가 = **매니페스트 1 장 + 어댑터 스크립트 1 장**. 코어 `sim/core/**` 는 **한 줄도 안 건드림** (A4 ✓).
2. `sim/apps/sample-toy/` (lightweight · 서버 어셈블리 코드 포함) 와 `sim/apps/meros-pos-cd/` (중급 · 외부 저장소 기동) 가 **같은 스키마** 를 따르면 세 번째도 동일.
3. GrowNest 가 `app_fixtures` 블록을 쓰지 않아도 `data_source` 공통 블록만으로 붙음 — 커머스 개념이 공통 스키마에 없기 때문 (Kyu 12-03 결정 ✓).
4. 새 매니페스트가 `scripts/sim-schema-check.sh` 를 통과하면 → `scripts/sim-boot.sh sim/apps/grownest-parent-child/manifest.yaml --lanes parent,child --port 8099` 1 줄로 기동 가능 (가정).

### 2.4 코어가 매니페스트를 "읽는 지점" (A4 ✓ 추가 보증)

| 코어 파일 | 지금 | 목표 (P-* 뒤) |
|---|---|---|
| `sim/core/build/serve.mjs` | `/sim-config.json` 응답에 `data_source` 끌어올림 (M2-1202-G) | 그대로 — 단 **스크립트 환경변수 경유 금지**, 매니페스트 → `sim-boot.sh` → serve 로만 흐름 (§2.1 블록도) |
| `sim/core/build/assemble.mjs` | 매니페스트의 `bootstrap` 블록 preload 삽입 | 동일 — `app_fixtures.store.*` 추가 참조 (test-host.html 해소 · 앱 전용 블록 경유) |
| `sim/core/shell/app.js` | lanes 선택·구성 자유 ✓ (R-α5 완료 효과) | 동일 — `data_source.label` 을 머리 배지 1 줄로 노출 (이미 M2-1202-G) |
| `scripts/sim-boot.sh` (신규) | — | 매니페스트 로더 · `data_source` 블록 해석 · 어댑터 스크립트 호출 · READY 대기 |

---

## 3. [REQ] 3 — 라운드 분할 (P-1 ~ P-8 · V-3~V-7 와의 겹침 표 포함)

### 3.1 원칙

- 단위: **30~45 분**. 넘치면 쪼갬.
- **한 파일 = 한 주인 · 라운드 간 교집합 금지** (sim-platform-20261201 §8.1 규칙 재사용).
- 허브: M0 (스키마·워크플로·docs) · M1~M3 (트랙 작업) · T0 (착지).
- 선후: → 완료 뒤 · ∥ 병렬 가능.
- Kyu 실기: 시각/UX 변경 포함 라운드는 ⬛ 승인 전 머지 금지.
- **보존 조건 (전 라운드)**: `bash sim/verify/run.sh` 36/36 이상 유지 · V-2 신규 ✓ 1 개 (color-palette) 포함 · sample-toy 세 구성 ✓ · 🔴 회귀 금지.

### 3.2 P-1 ~ P-8 라운드

| 라운드 | 허브 | 범위 (30~45분) | 건드릴 파일 (교집합 0) | 기계 판정 | Kyu 실기 1줄 | 닫힘 조항 |
|---|---|---|---|---|---|---|
| **P-1** 매니페스트 스키마 확장 (data_source·fixtures·proposal_run 블록) | M0 | §2.2 세 블록을 `specs/sim/manifest.schema.json` 에 추가 · `specs/sim/CHANGELOG.md` 갱신 · ajv 샘플 2개 (devdb_copy/fallback) 통과 | `specs/sim/manifest.schema.json` · `specs/sim/CHANGELOG.md` | `bash scripts/sim-schema-check.sh` ✓ · ajv 신규 샘플 2 통과 | ⬜ docs-only | B2(스키마) · 사전조건 |
| **P-2** meros 매니페스트 마이그레이션 (스크립트 하드 → 선언) | M3 | 지금 `sim-boot-storeport.sh` 의 `data_source` 결정·fallback·region 선택 을 `sim/apps/meros-pos-cd/manifest.yaml` 의 `data_source`/`fixtures` 로 복제. **스크립트 쪽은 아직 선언 미참조**(원복 쉽게) | `sim/apps/meros-pos-cd/manifest.yaml` · ∅ | `scripts/sim-schema-check.sh` ✓ · `scripts/sim-naming-check.sh --mode enforce` ✓ (현 report 통과분 유지) | ⬜ (코드 미참조 · 영향 0) | A5 강화 · B2 |
| **P-3** `scripts/sim-boot.sh` 매니페스트 로더 신설 | M2 | 신규 150 줄 내외 · 매니페스트 로드 · placeholder 치환 · `boot.cmd` 실행 · `ready_signal` 대기 · `teardown.on` trap · `data_source.select.rule` 해석 → 어댑터로 전달 | `scripts/sim-boot.sh`(신규) | `bash scripts/sim-boot.sh sim/apps/sample-toy/manifest.yaml --port 8099` 성공 · `READY 8099` stdout · teardown ✓ | ⬛ sample-toy: `bash scripts/sim-boot.sh sample-toy` 로 직접 실행 · Kyu 1 회 확인. `sim-try.sh → sim-boot.sh` 래퍼 전환은 P-4 이후 MEROS 동작 동일 검증 뒤 | D4(한 명령) · A8 |
| **P-4** `sim-boot-storeport.sh` 슬림화 → storeport 어댑터 | M3 | 671 줄 → ≈ 300 줄. data_source 결정·fallback·region 선택 코드 삭제 (P-3 가 공통으로 수행) · 남는 것 = medusa worktree·admin 발급·READY·cleanup trap. **sim-boot.sh 가 호출하는 어댑터로 재분류** | `scripts/sim-boot-storeport.sh` 만 | V-2 verify 전 36/36 ✓ · `sim/verify/kyu-walkthrough.spec.mjs` V-2 신규 ✓ 유지 · meros fallback_seed 모드도 통과 (DEV_DB env 없는 환경) | ⬛ Kyu 대본 1 회 전체 재실기 · 색 4단계 그대로 | A1 보강 · A3 유지 |
| **P-5** 코어 잔재 2 건 (test-host fixture · package.json 기본값) | M2 | `sim/core/bridge/test-host.html:137,145` → 매니페스트 `fixtures.store` 참조 (assemble.mjs 경유) · `sim/core/model/package.json:8` → 인자 없으면 fail-loud + usage · 주석 3 줄 일반화 | `sim/core/bridge/test-host.html` · `sim/core/model/package.json` · `sim/core/build/serve.mjs`(주석 1줄) · `sim/core/model/vitest.config.mjs`(주석 1줄) · `sim/core/model/__tests__/fixtures/toy-app/model/machine.js`(주석 1줄) | `grep -Ei '\bmeros\|pos-cd\|customer-display\|qris\b' sim/core` = 0 · `scripts/sim-naming-check.sh --mode enforce` ✓ | ⬜ | A4 ✓ (종결) |
| **P-6** `sim-schema-check` 등록 단계 차단 + CI 게이트 | M0 | **등록 단계 차단 (Kyu 결정 12-03)**: `sim-schema-check` 가 새 매니페스트의 `id`·이름표 키(`lanes[*].label`)·`boot.cmd` 경로가 기존 등록 앱과 겹치면 **등록 실패(exit 1)**. 코어 앱 이름 0 강제 · 앱 간 직접 참조 금지 · relay CI 게이트 편입. **차단 켜기 전 사전 1회 정리**: 현 `meros-pos-cd` / `sample-toy` 간 겹침 항목 확인 · 겹침 있으면 같은 라운드 앞부분에 1회 정리 후 차단 활성화. | `scripts/sim-schema-check.sh`(겹침 검사 로직 추가) · `.github/workflows/*sim*.yml`(현존 재사용 or 신설) | 가짜 겹침 매니페스트 PR → 블록 · 정상 매니페스트 PR → 통과 · meros/sample-toy 겹침 0 확인 | ⬜ | H1 ① ✓ |
| **P-7** GrowNest 모의 매니페스트 (가상 앱 2 번째) 1 장 추가 | M1 | §2.3 모의 매니페스트(실제 리포 사실 반영 · 부모/아이 레인) + 더미 어댑터 스크립트 1 장 (echo 후 exit) · 실제 앱 X · 스키마 통과만 증명. 추후 실 구현 때 교체. | `sim/apps/grownest-parent-child-mock/manifest.yaml` · `scripts/sim-boot-grownest-mock.sh` (echo-only) | `scripts/sim-schema-check.sh` ✓ · `scripts/sim-boot.sh sim/apps/grownest-parent-child-mock/manifest.yaml --dry-run` ✓ · P-6 차단 게이트 통과 | ⬜ (실 앱 아님) | G3 복수화 · A4 간접 증명 |
| **P-8** `proposal_run` 자리 + sim-ai-proposal 연결 | M0 | §2.2 `proposal_run` 블록 ajv 통과 샘플 등록 · `plans/sim-ai-proposal-20261203.md` R-β3 **β3-a** 와 중복 없음 확인 · 본 계획서 "닫힘" 표기 | `specs/sim/manifest.schema.json` (이미 P-1) 의 `proposal_run` 섹션 샘플 추가 · `plans/sim-ai-proposal-20261203.md`(§2.3 상호 참조 1 줄 추가) · 본 계획서 상태 ✓ | ajv 샘플 통과 · 본 계획서 완료 체크리스트 전부 ✓ | ⬜ docs-only | E2·I2 사전조건 |

**M-α′(본 라운드 묶음) 착지 조건**:
1. `sim/core/**` 안 `meros|pos-cd|customer-display|...` ASCII 매칭 0 (주석 포함 0) · `sim-naming-check enforce` ✓.
2. `meros-pos-cd` + `sample-toy` + `grownest-pp-tp-mock` 세 매니페스트가 **같은 스키마** 통과.
3. `sim-boot.sh` 1 개로 세 앱 전부 기동 (grownest-mock 은 dry-run).
4. V-2 verify 36/36 + V-2 신규 ✓ 유지 · 🔴 보존 23 유지.
5. 개발 DB 복사 선언이 매니페스트에만 있고 (P-2) · 스크립트는 매니페스트를 읽는다 (P-4).
6. `proposal_run` 자리 잡힘 — R-β3 (sim-ai-proposal) 가 시작 가능.

### 3.3 V-3~V-7 와의 겹침·순서

**겹침 열쇠 파일**: `sim/core/shell/app.js` 는 V-3·V-4·V-5·V-6·V-7 전부 공유. 본 계획 P-* 중 **P-5 가 유일하게 코어 소스 건드림** (하지만 `shell/app.js` 아닌 `bridge/test-host.html` + `model/package.json`). 즉 **본 계획과 V-3~V-7 의 코드 겹침은 0**.

| 라운드 | 건드릴 파일 | V-3~V-7 겹침 | 순서 결정 |
|---|---|---|---|
| **P-1** 스키마 확장 | `specs/sim/manifest.schema.json` | 없음 | V-2 뒤 즉시 (Kyu 22:59 결정) |
| **P-2** meros 매니페스트 마이그 | `sim/apps/meros-pos-cd/manifest.yaml` | V-3 가 `model/machine.js` 데이터만 수정 → 파일 다름 · 겹침 0 | P-1 뒤 |
| **P-3** sim-boot.sh | `scripts/sim-boot.sh` | 없음 | P-1 뒤 ∥ P-2 |
| **P-4** storeport 어댑터 슬림 | `scripts/sim-boot-storeport.sh` | 없음 | P-3 뒤 · V-3 전 (Kyu 대본 재실기 완료가 V-3 전제) |
| **P-5** 코어 잔재 | `bridge/test-host.html` · `model/package.json` · 주석 3 | **V-3~V-7 는 `shell/app.js` 만** — 겹침 0 | P-4 뒤 · V-3 ∥ 가능 |
| **P-6** 등록 차단 CI | `sim-schema-check.sh` · workflow | 없음 | P-5 뒤 (사전 겹침 정리 선행) |
| **P-7** GrowNest mock | `sim/apps/grownest-parent-child-mock/**` | 없음 | P-1·P-3 뒤 ∥ |
| **P-8** proposal_run 자리 | `specs/sim/manifest.schema.json`(P-1 과 같음) · `plans/sim-ai-proposal-20261203.md` | 없음 (plans 전용) | P-1 완료 뒤 · V-7 과 무관 |

**권장 전체 순서** (파일 겹침과 Kyu 실기 상한 고려):

```
[12-02 저녁 V-2 머지 완료 ──────────────────────────────────────]
                  │
                  ▼
   P-1 (스키마)        30~40분 · docs only
                  │
      ┌───────────┼───────────┐
      ▼           ▼           ▼
   P-2 meros    P-3 sim-boot    P-7 GrowNest
   매니페스트    .sh 신설        mock
   (병렬 3개)
      └───────────┼───────────┘
                  ▼
              P-4 storeport 슬림          (Kyu 실기 1)
                  │
                  ▼
              P-5 코어 잔재
                  │
                  ▼
              P-6 enforce CI
                  │
                  ▼
              P-8 proposal_run 자리
                  │
      ────────────┼────────────  (M-α′ 완료)
                  ▼
   [V-3 ⏱±5초 ──→ V-4 판정·분기 ──→ V-5 두 레인 ──→ V-6 승인·토스트 ──→ V-7 종·누적]
                  │
                  ▼
   [R-β3 (sim-ai-proposal) β3-a ~ β3-h]
```

- **왜 P-* 를 V-3 앞에 두는가**: (a) Kyu 22:59 결정 ("V-2 뒤 플랫폼 라운드 끼움") · (b) V-3 의 `/admin/sim-clock` 호출이 `data_source` 랑 **같은 핸들링 경로**(fixtures.store, bootstrap) 를 공유 → 선·후로 먼저 선언을 끌어올리면 V-3 UI 코드가 더 작음 · (c) `proposal_run` 자리 잡기(P-8) 가 R-β3 선행조건.
- **총 시간**: 8 라운드 × 35 분 = ≈ 4.7h (직렬 최악). 병렬 (P-2 ∥ P-3 ∥ P-7) 적용 시 실 clock ≈ 3h. V-3~V-7 (5 라운드 × 40 분 = 3.3h) 와 R-β3 (8 라운드) 는 다음 날.

---

## 4. [REQ] 4 — `plans/sim-ai-proposal-20261203.md` 연결 지점

sim-ai-proposal-20261203 (relay #134 · M0-1202-H) 은 **R-β3 "AI 제안 = 진짜 코드 브랜치"** 계획서. 본 계획과의 **접면 3 곳**:

| 접면 | sim-ai-proposal 쪽 참조 | 본 계획이 제공하는 것 |
|---|---|---|
| **1. 매니페스트 `proposal_run` 블록** | §2.3 "worktree 모드 매니페스트에 선언: `proposal_run.mode=worktree, base_cmd, branch_env, port_env, data_source`" | **P-1 에서 스키마 등록 · P-8 에서 샘플·게이트 완성**. β3-a (sim-ai-proposal 라운드) 는 본 계획의 P-1 뒤에 시작 가능. |
| **2. 브랜치 기동 시 `data_source` 재사용** | §2.3 "`data_source: { strategy: 'copy-dev-db', from: '<dev url>' }` — proposal 기동 시 임시 스키마" | **P-2 에서 meros 매니페스트에 `data_source` 가 정식 필드** 로 들어감. β3-c (run-worktree.mjs) 는 proposal 기동 시 그대로 같은 블록을 복사해 임시 DB 생성. |
| **3. 브랜치별 포트 할당** | §3 "scripts/port-map.txt 에 proposals 블록 신설 (8800~8899)" | **P-3 의 `sim-boot.sh`** 가 포트 인자를 받으므로 proposal 기동이 **sim-boot.sh 를 그대로 재사용**. β3-c 는 포트 할당 로직만 추가. |

**AI 제안이 매니페스트를 어떻게 쓰는가 (요약 2 줄)**:
1. 러너 세션이 `storeport` 리포에 `proposal/BB-*` 브랜치 push → PR 열고 `bubble: BB-… req: R<nnn>` body 작성.
2. 설계심 셸이 "이 버전 띄우기" 선택 → 러너가 `scripts/sim-boot.sh sim/apps/<app>/manifest.yaml --ref proposal/BB-* --port <8800대>` 호출 → 매니페스트의 `data_source.devdb_copy` 블록대로 임시 DB 복사 → iframe 교체. 셸 자체는 재기동 ✕(헌장 A6).

**비겹침 보장**: sim-ai-proposal β3 라운드 중 **β3-a 가 스키마에 `proposal_run` 추가**. 본 계획의 **P-1 에서 선제적으로 같은 블록을 넣어** β3-a 를 **"샘플 추가 + Kyu 승인만"** 으로 축소시킴. β3-a 실행 시 "이미 있음, status ✓" 처리 → sim-ai-proposal 라운드 1 개 절약.

> **P-8 완료 (M0-1203-C)**: `specs/sim/samples/proposal-run.sample.json` 등록 · ajv 통과 · `proposal_run` 필드명 `plans/sim-ai-proposal-20261203.md` §2.3 과 일치 확인 · `max_live: 2` (Kyu 단순안 반영).

---

## 5. 라운드별 게이트 세부 (sim-naming-check / verify / sample-toy)

**P-* 공통 완료 체크**:
- `bash sim/verify/run.sh` → 지금 36/36 (V-2 신규 ✓ 1 개 포함) **유지** · `sim/verify/kyu-walkthrough.spec.mjs` 전 ✓.
- `scripts/sim-schema-check.sh` ✓.
- `scripts/sim-naming-check.sh` — **P-5 까지 report 모드, P-6 부터 enforce**.
- `scripts/sim-charter-check.sh` (이미 존재) ✓.
- `scripts/sim-model-check.sh` (이미 존재) ✓.
- `scripts/sim-adapter-check.sh` (이미 존재) ✓.
- sample-toy 3 구성 (`ca` 단독 · `la` 단독 · `ca,la` 둘 다) ✓ — P-3 뒤부터 매 라운드 돌림.
- meros 3 구성 (POS 단독 · CD 단독 · 둘 다) — P-4 뒤부터.
- 🔴 보존 23 (CONTRACT v2 §9) 매 라운드 ✓.

**P-4 특별 게이트** (가장 위험):
- `backup/sim-boot-storeport-pre-P-4` 브랜치로 원본 보존.
- `DEV_DB_ENV_FILE` 없는 환경(= fallback_seed 모드) 에서도 36/36 ✓.
- `DEV_DB_ENV_FILE` 있는 환경 (Kyu Mac) 에서 pg_dump → 복원 → 행 수 단언 ✓.
- Kyu 대본 1 회 전체 재실기 ✓ (색 4단계·두 모드·안 가본 길 뱃지 모두 V-2 머지 시점과 동일하게 노출).

---

## 6. 회귀 금지 경로 (Kyu 12-01 13:41)

- **지금 쓰는 설계심 (포트 8095 셸 · V-2 머지됨)** 은 본 라운드 중 **그대로 동작**. P-2 는 매니페스트만 바꾸고 코드는 매니페스트를 아직 안 읽음 (원복 안전). P-3·P-4 는 sample-toy 로 먼저 검증 후 meros 로 확장.
- 전환 기준: §5 공통 게이트 **전부 ✓** · Kyu 수동 "같은 느낌" 승인. 하나라도 ✕ → 그 라운드 되돌리고 원인 보고 (2 턴 반복 금지).
- 중단 시 롤백:
  - P-4 가 가장 위험 — revert 커밋 1 개 (파일 이동만) 로 원복.
  - 매니페스트 변경(P-2) 은 revert 즉시 가능 (코드 미참조).

---

## 7. Kyu 결정 (2026-12-03 · 05:33~05:37 WIB)

> 원문 → `ledger/decision-sim-platform-v1-20261203.md`

| Q | 질문 요약 | 채택 | 반영된 계획 위치 |
|---|---|---|---|
| **1** — P-2 ~ P-4 Kyu 확인 시점 | P-2 뒤 1 분 확인 vs P-4 완료 뒤 실 동작 1 회 | **B** — P-4 끝난 뒤 실제 설계심 1 회(색 4단계 그대로 확인 · 15분). P-2·P-3 는 코드 변경 영향 0 이므로 쌓여도 안전. | §3.2 P-4 Kyu 실기 |
| **2** — GrowNest mock (P-7) 시점 | 지금 넣기 vs 실 앱 등장 때까지 대기 | **A — 지금 넣되 실제 GrowNest 사실로 정정**. React·Vite + Express(server.cjs) + Postgres · 부모/아이 화면 · 미션·활동 기록 데이터 · 통화/지역/매장 없음. GrowNest 리포는 건드리지 않음(동면 중). | §2.3 정정 완료 |
| **3** — P-6 이름 섞임 검사 범위 | 코어만 enforce vs 코어+앱 교차 금지 | **B 이상 — 등록 단계 차단**: `sim-schema-check` 가 새 매니페스트의 앱 id · 이름표 키 · 앱 전용 경로가 기존 앱과 겹치면 등록 실패. 코어 앱 이름 0 · 앱 간 직접 참조 금지 · CI 게이트. 차단 켜기 전 meros/sample-toy 겹침 1회 정리를 같은 라운드 앞부분에. | §3.2 P-6 재정의 완료 |

---

## 8. 완료 체크리스트 (본 라운드 · 계획서만)

- [x] 지금 대사표 재측정 (§1 · 6 파일 · 20261201 대비 변동 표)
- [x] 매니페스트 신규 3 블록 초안 (`data_source`·`fixtures`·`proposal_run` · §2.2)
- [x] 두 번째 가상 앱 모의 1 개 (GrowNest 부모·아이 · §2.3)
- [x] 라운드 P-1 ~ P-8 (허브·범위·판정·Kyu 실기·닫힘 조항 · §3.2)
- [x] V-3~V-7 겹침 표 (§3.3)
- [x] sim-ai-proposal 접면 3 곳 (§4)
- [x] Kyu 결정(12-03) 표 3 개 (§7 · M0-1203-A 반영)
- [x] relay `docs/sim-platform-v1` 브랜치 PR
- [x] 리포트 1 회만 (`~/.hub-runner/reports/m3/M3-1202-H/report.md`)
- [x] 백그라운드 프로세스 없음 · /loop 없음 · 커밋 느낌표 없음
- [x] P-8: `proposal_run` 샘플 등록 (`specs/sim/samples/proposal-run.sample.json`) · ajv 통과 · `max_live: 2` (Kyu 단순안 반영) (M0-1203-C)
- [x] P-8: 두 계획서 상호 참조 1줄씩 · 칸 이름 일치 확인 (M0-1203-C)

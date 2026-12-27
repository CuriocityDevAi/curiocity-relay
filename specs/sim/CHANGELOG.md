# specs/sim — CHANGELOG

설계심 매니페스트 · 흐름 명세 스키마의 변경 이력. 어댑터는 이 CHANGELOG 와 두 스키마만 보면 되게 유지.

---

## 2026-12-28 · M1-1219-GY — 결제 번호가 답에 없는 장바구니

- `fake_pay` 의 `bill.at.id_from{at,match}`(선택) 추가 — `id` 칸이 비었을 때 다른 칸의 글자에서 결제 번호를 꺼낸다. 모양은 어댑터 설정이 적는다. 안 적은 어댑터는 달라지는 것이 없다.

## 2026-12-25 · M2-1219-DR — 오간 글을 기록에 남기지 않는 주소

- v3 `backends[].no_body_log`(선택 · 경로 접두 목록) 추가 — 그 주소는 관찰 기록에 주소 · 상태 · 시간 · 크기만 남는다. `"/"` 는 그 서버 전부. 사람의 글이 오가는 서버는 `["/"]` 로 적는다(주소가 늘어도 안 남는다).
- 안 적은 어댑터는 달라지는 것이 없다.

## v0.9 — 2026-12-20 · M3-1219-AF

- v3 에 `front` 칸(선택) 추가 — 고칠 수 없는 앱 화면 앞에 서는 앞단. 칸: `backend` · `upstream` · `bridge` · `headers` · `rewrite[]{from,to,types}` · `routes[]{prefix,to}`. 주소는 `http://…` 또는 `backend:<이름>`.
- 실행은 코어 `sim/core/front/front.mjs <어댑터 폴더> <포트>` 하나가 한다. 어댑터 폴더에는 설정만(A5). 칸을 안 적은 어댑터는 달라지는 것이 없다.

## 2026-12-21 · R0-1219-BX — 가짜 결제 칸이 청구서 여러 곳을 본다

- `fake_pay` 에 `bills[]{name,bill,notify?}` 추가. `bill`(하나)이나 `bills`(여럿) 중 하나만 적는다. `bill` 로 적은 설정은 고칠 것이 없다.
- `bill.key_from{url,headers,at}` 추가 — 쿠키가 없는 앱은 지금 열린 번호를 앱 서버에 먼저 묻는다. `cookies` 나 `key_from` 중 하나는 있어야 한다.
- 같은 단추를 1.5초 안에 다시 누르면 알림은 한 번만 간다(전에는 두 번 갔다). 일부러 또 보내려면 그 뒤에 누른다.

## 2026-12-20 · R0-1219-AU — 가짜 결제 칸

- v3 `fakes[].kind` 에 `payment` 와 `config`(어댑터 폴더의 설정 파일 이름) 추가. 설정 파일의 틀은 `#/$defs/v3/$defs/fake_pay`: `path` · `values` · `bill{cookies,url,headers,at}` · `notify{url,sign,bodies,…}`.
- 실행은 코어 `sim/core/fakes/pay.mjs <설정 파일> <포트>` 하나가 한다. 안 적은 어댑터는 달라지는 것이 없다.

---

## v0.8 — 2026-12-18 · M0-1217-AA (U3)

- `manifest.schema.json` 에 v3(`contract: "sim-adapter/3"` · `sim/apps/<id>/manifest.json`) 편입 — 초안 `docs/plans/sim-contract-v3/manifest.v3.schema.json` 을 `#/$defs/v3` 로 옮김. `contract` 가 있으면 v3, 없으면 `#/$defs/v2`(옛 manifest.yaml 규칙 그대로). 최상위 `required` 는 두 판 공통 칸(id · title · lanes · boot · flows · external_callbacks)만 — `version` 필수는 v2 가지로 내려감. `kind: composition` 은 U12 에서 최상위 required 를 풀 때까지 정본에서 받지 않음.
- 코어(`sim/core/replay/stack.mjs` · `sim/core/build/serve.mjs`)가 v3 `backends[]` · `boot.steps[]` 를 읽어 띄우고 경로 접두로 백엔드를 고름(N 개). v3 가 없으면 v2(`forwards` · `intercept` · `replay.ports.backend` · `replay.backend_lane` + manifest.yaml `boot.cmd` · `ready_signal`).

---

## v0.7 — 2026-12-03 · M0-1203-K

W-1 웹훅 선언 라운드 — 매니페스트 스키마에 `external_callbacks` 블록 추가 · **required 편입**. 동작 변화 0.

**배경**: `plans/sim-webhook-20261203.md` §3.1 · R055 (Kyu 12-03 14:44) — "앱이 설계심에 붙을 때 외부 inbound webhook 여부와 전달 방식을 반드시 선언하게 한다."  
공통 스키마에 커머스/결제 전용 개념은 넣지 않는 §2.2 원칙 그대로. `external_callbacks` 는 앱 무관 공통 칸 (어느 앱에나 inbound webhook 개념이 있을 수 있음).

### 신규 필드 — 최상위 (1, required)

| 필드 | 타입 | 선택/필수 | 쓰임 |
|---|---|---|---|
| `external_callbacks` | `$defs/external_callback_item[]` | **필수** (빈 배열 허용) | 앱이 외부로부터 받는 inbound webhook 목록. 없으면 `[]` 로 명시. 비어 있지 않으면 각 항목의 `sim_delivery.mode` 필수. |

### 신규 $defs (4)

| $def | 쓰임 |
|---|---|
| `external_callback_item` | webhook 1건 선언. `name`(kebab-case) · `source` · `path` · `verification` · `sim_delivery` required. `retry_policy` 선택. |
| `ext_callback_verification` | 서명/토큰 검증. `kind` enum: `shared_token` \| `hmac_sha256` \| `mtls` \| `none`. `header` · `env` 선택. |
| `ext_callback_sim_delivery` | 설계심 전달 방식. `mode` required. enum: `worker_fanout` \| `relay_shim` \| `tunnel_direct` \| `none`. `public_url_env` · `fanout_target_env` · `idempotent` 선택. |
| `ext_callback_retry_policy` | 재시도 정책 선언 (참조용 · 코어 직접 참조 없음). `strategy` · `max_attempts` · `from` 전부 선택. |

### sim-schema-check 룰 추가 (W-2)

`scripts/sim-schema-check.sh` 에 2개 룰 추가 (report 모드 유지 · W-3 뒤 enforce 전환):

1. 매니페스트에 `external_callbacks` 키 없음 → `missing required fields: external_callbacks` 보고 (기존 required 검사 경로).
2. `external_callbacks` 항목이 있는데 `sim_delivery.mode` 가 enum 밖 → `external_callbacks[i].sim_delivery.mode "X" must be one of: worker_fanout | relay_shim | tunnel_direct | none` 보고.

### 거부

- `external_callbacks` 에 Xendit/결제/커머스 전용 필드 직접 추가 ✗ — 앱 전용 개념. `app_fixtures` 에 넣을 것.
- `sim_delivery.mode: none` 도 enum 허용 (있는데 설계심에서 안 받겠다는 의사 표현) — 단, `sim-naming-check` 에서 경고 표시 (추후 W-7).

### 검증

- `specs/sim/samples/external-callbacks-xendit.sample.json` → **PASS** (`mode: worker_fanout` · 모든 required 포함).
- `specs/sim/samples/external-callbacks-empty.sample.json` → **PASS** (`external_callbacks: []` · 빈 배열 허용).
- `bash scripts/sim-schema-check.sh` → **3 위반** (기존 3개 앱 `external_callbacks missing` · report 모드 · exit 0 ✓).

근거: `plans/sim-webhook-20261203.md` §3.1 · §3.2 · 헌장 **B2 · A4 · H1 ④**.

---

## v0.6 — 2026-12-03 · M1-1203-A

P-1 플랫폼 라운드 — 매니페스트 스키마에 `data_source` · `app_fixtures` · `proposal_run` 블록 추가. 동작 변화 0.

**배경**: `plans/sim-platform-v1-20261203.md` §2.2 · Kyu 결정 12-03.
공통 스키마에 커머스/앱 전용 개념(region · currency · store) 을 넣지 않는 원칙 채택 — 대신 앱 어댑터가 `app_fixtures` 자유 객체를 사용.

### 신규 필드 — 최상위 (3)

| 필드 | 타입 | 선택 | 쓰임 |
|---|---|---|---|
| `data_source` | `$defs/data_source` | 선택 | 데이터 출처 선언 (devdb_copy · fallback_seed · select · ephemeral_db). 코어가 읽어 어댑터 스크립트로 전달. 앱 무관 공통 칸만. |
| `app_fixtures` | 자유 객체 | 선택 | 앱 전용 준비값. 코어가 해석하지 않는 자유 객체. region · currency · store 등 커머스/앱 전용 개념은 여기에. |
| `proposal_run` | `$defs/proposal_run` | 선택 | AI 제안 실행 자리 (R-β3 · sim-ai-proposal 연결). 본 버전은 선언 자리만 — 실 구현은 sim-ai-proposal R-β3-a. |

### 신규 $defs (2)

| $def | 쓰임 |
|---|---|
| `data_source` | devdb_copy(env_file · env_key · dumper · assert_counts · compat_filters) · fallback_seed(cmd · label) · select(rule) · ephemeral_db(name_template · teardown). 하위 필드 전부 선택. |
| `proposal_run` | mode(worktree) · base_cmd · branch_env · port_env · max_live · data_source · ttl_hours. 하위 필드 전부 선택. |

### 거부

- `data_source` 에 `region` · `currency` · `store` 추가 ✗ — 앱 전용 개념. `app_fixtures` 에 넣을 것.

### 검증 (ajv 8 · draft-2020-12 동치 Node.js 간이 검증기)

- `sim/apps/sample-toy/manifest.yaml` → **PASS** (신규 필드 미사용 · 선택이므로 정상).
- `sim/apps/meros-pos-cd/manifest.yaml` → **PASS** (신규 필드 미사용 · 선택이므로 정상).
- `specs/sim/samples/devdb-copy.sample.json` → **PASS** (devdb_copy · fallback_seed · select · ephemeral_db 전부 포함).
- `specs/sim/samples/fallback-seed.sample.json` → **PASS** (fallback_seed · select · ephemeral_db).
- `specs/sim/samples/grownest-mock.sample.json` → **PASS** (GrowNest: 통화·매장 없음 · app_fixtures 미사용 — 공통 칸만으로 붙음 증명).

`bash scripts/sim-schema-check.sh` → **0 위반**.

근거: `plans/sim-platform-v1-20261203.md` §2.2 · §3.2 P-1 · 헌장 **B2 · A4 · A5**.

---

## v0.5 — 2026-12-02 · M0-1201-P

구성 자유(A8) + A9 대신 움직이기를 실제 기동기·구동기로 연결 — R-α5a. 스키마 자체는 변경 없음(v0.3 에서 신설된 `lanes[].optional` · `lanes[].drive_required` · `$defs/driveVia` 가 전부 이번 라운드에서 처음으로 **런타임 동작**과 연결됨). 바뀐 것은 어댑터 쪽 선언 관례와 코어 동작.

### 선언 관례 (어댑터)
- 레인별 `optional: true` = `--lanes` 없이 띄울 때 꺼질 수 있는 레인.
- 레인별 `drive_required: true` = 이 레인이 꺼진 구성에서 상대 레인의 흐름이 이어지려면 flow 의 `drive_via` 가 반드시 선언돼 있어야 함(구동기가 그걸 발화).
- flow 의 `stepState.drive_via.http` = `METHOD /path [body]` 선언. 구동기는 이 선언만 읽어 꺼진 레인의 사용자 조작을 **진짜 백엔드 HTTP 호출**로 대신 발화. 가짜 응답 생성 금지(A1).

### 코어 동작
- `scripts/sim-boot.sh <app-id> [--lanes a,b] [--port N]` = 앱 무관 기동기(D4): 매니페스트의 `boot.cmd` 실행 → `ready_signal` 대기 → 선택된 레인만 셸에 노출 → SIGINT/SIGTERM/EXIT 에 teardown.
- `sim/core/loop/driver.mjs` = 구동기: 꺼진 레인의 단계 발화. CLI (`--step <id>`) 로 특정 단계만 발화, 또는 모듈로 import 해 test 에서 호출.
- 셸(`sim/core/shell/app.js`)이 꺼진 레인 자리에 "<레인 label> 꺼짐 — 진짜 API 로 대신 움직임" 안내 1칸 + 상단 "구성: <레인 label 목록>" 배지.
- `sim/core/build/serve.mjs` = `SIM_LANES` env 를 읽어 `/sim-config.json` 응답에 `selected_lanes` · `off_lanes` 를 포함.

### 견본 앱 lane id 정규화
- `sim/apps/sample-toy/manifest.yaml` · `flow/bulb.yaml` · `names/ko.json` 의 lane id = `sim.config.json` 의 `apps[].id` 와 일치: `ca`(전구 조작) · `la`(전구 상태 표시). 2-char id 는 naming-check 의 사전 크기 ≥3 필터로 코어 유출 위험 없음.

근거: `plans/sim-platform-20261201.md` §2.5·§3·§5 · 헌장 **A8·A9·D4·G3·G4**.

---

## v0.4 — 2026-12-02 · M0-1201-N

A4(코어는 앱을 모른다) 보강 — PR #113 R0 지적 ③ 처리. `sim/core/shell/app.js` 의 `CELL_KO_EXTRA`(PAY-* 한국어 라벨 21건)와 `defaultPaths()`(P-01 "기본 판매 · 현금" 등 6건)가 코어에 남아 있었다. 코어 폴백을 앱 중립(원문 식별자 또는 빈 배열)으로 바꾸고 사전은 매니페스트의 `cell_labels`·`paths` 로 이관.

- `cell_labels`(최상위, 선택): 설계 칸 ID → 사용자 노출 라벨 사전.
- `paths`(최상위, 선택): 기본 경로 리스트. 서버가 `/sim-config.json` 으로 내려주는 `cfg.paths` 가 우선, 미지정 시 이 선언을 사용.

근거: R0-1201-P 리뷰 ③ · 헌장 **A4**.

---

## v0.3 — 2026-12-01 · M0-1201-L

앱을 로그인·페어링된 상태로 시작하기 위한 `bootstrap` 블록 표준화.
PR #108(`feat/sim-real-bootstrap`)의 meros-pos-cd 매니페스트 `bootstrap` 블록과 `serve.mjs` 의 `BOOTSTRAP_LANES` 상수를 분석해 앱 무관 스키마로 정식 편입.

근거: PR #108 본문 "스키마 v0.2 에 없는 `bootstrap` 블록 — 스키마 추가 필요" · 헌장 **B2 · A5 · A4 · D1**.

### 신규 필드 — 정식 편입 (1 최상위 + 2 $defs 신설 + 2 기존 $defs 확장)

| 필드 | 자리 | 쓰임 | 왜 정식 편입 |
|---|---|---|---|
| `bootstrap` | 매니페스트 최상위 (선택) | 앱이 로그인·페어링된 상태로 시작되도록 웹 스토리지를 사전 주입. `sidecar` 경로 + `lanes` 선언으로 구성. | PR #108 에서 meros-pos-cd 에 먼저 도입됐지만 모든 앱(로그인 필요 웹 앱 포함)에서 재현될 범용 패턴. 스키마 없이 각 어댑터가 임의 필드로 쓰면 코어가 상수 사본을 가질 수밖에 없음(A4 위반). |
| `$defs/bootstrap` | $defs | `sidecar`(경로 템플릿) + `lanes`(레인 ID → 주입 선언) 복합 객체. | bootstrap 최상위 필드의 타입 정의. |
| `$defs/bootstrap_lane` | $defs | `storage`(localStorage) + `prefix`(키 접두사) + `keys`(키↔값 출처 매핑). | 레인별 주입 선언 단위. 값은 `${sidecar.<dotted-path>}` 참조 또는 리터럴 문자열. 값의 최종 출처는 반드시 진짜 API — A1·A3. |

### 기존 $defs 확장 (2 — 실제로 쓰이는 필드 편입)

| $def | 추가 필드 | 왜 |
|---|---|---|
| `boot` | `env_exported` · `sidecars` | PR #108 meros-pos-cd 에서 쓰이는 필드. 사이드카 선언(`$defs/sidecar_decl`)과 env 목록을 boot 블록에 정식 편입. |
| `observer` | `admin_token_file` | http_proxy 가 `/admin/*` 에 Bearer 토큰을 심을 때 쓰는 파일 경로. meros-pos-cd 에서 이미 사용 중. |

### $defs 신설 (1)

| $def | 쓰임 |
|---|---|
| `sidecar_decl` | boot 단계에서 발급되는 런타임 사이드카 파일 선언 (`name` · `path` · `mode` · `lifetime`). |

### admin 최상위 필드 신설 (1)

PR #108 meros-pos-cd 에서 쓰이는 `admin` 블록(관리자 계정 선언) 정식 편입.
`$defs/admin`: `provider` · `email_template` · `token_file`.

> **중요 메모 (R-α4 소관)**: 코어(`serve.mjs` 등)는 `bootstrap` 블록을 매니페스트에서 직접 읽어야 하며 상수 사본(예: `BOOTSTRAP_LANES`)으로 베끼지 말 것. 현재 PR #108 의 `serve.mjs` 는 과도기 사본을 유지하고 있음 — R-α4 에서 처리.

### 거부 (0)

이번 bump 에서 거부 없음.

### 검증 (ajv 8 · draft-2020-12)

- `sim/apps/sample-toy/manifest.yaml` → **PASS** (bootstrap 미사용 · 선택 필드이므로 정상).
- `sim/apps/meros-pos-cd/manifest.yaml` (PR #108 `feat/sim-real-bootstrap`) → **PASS** (bootstrap.lanes.pos · cd 전부 통과).

---

## v0.2 — 2026-12-01 · M0-1201-I

두 어댑터(견본 앱 `sample-toy` · POS/손님 화면 `meros-pos-cd`)를 실제로 붙여 보고 나온 빈칸 메우기.
앱마다 비표준 필드를 쌓기 전에 스키마에 정식 편입하거나 이름을 정리.

근거: PR #104(견본 앱 · 머지됨) · PR #105(meros-pos-cd 명세→기계 자동 생성 · 열림) 본문 "스키마로 못 담은 것" 6필드 · 헌장 **B2 · A5 · A9 · C2 · D2**.

### 이름 변경 (1)

| 전 | 후 | 자리 | 왜 |
|---|---|---|---|
| `cells` | `spec_refs` | step(state) 직속 | "cells" 는 POS 명세 원장의 "칸" 이라는 앱-특정 용어 · A4(코어는 앱을 모름) 위반 소지. 앱 무관한 이름 `spec_refs` 로 바꿈 — "상위 설계 명세의 행/칸 참조" 라는 일반 개념만 남김. 원장 대사 명시: "cells 가 POS 명세 칸 ID 라면 일반 이름 spec_refs 등". |

### 신규 필드 — 정식 편입 (5)

| 필드 | 자리 | 쓰임 | 왜 정식 편입 |
|---|---|---|---|
| `machine_id` | flow 최상위 (문자열) | 상태 기계 코드 생성 시의 기계 식별자. 미지정 시 `flow_id` 와 동일로 간주. | 하나의 흐름 문서 id 와 생성 기계 id 를 분리해야 하는 경우가 실제로 생김 (예: flow_id=pos-cd-sync · machine_id=pos-cd). B1(정본 YAML) · A4(앱 무관). |
| `extra_events` | flow 최상위 (UPPER_SNAKE 문자열 배열) | 전이에 쓰이지 않지만 기계 EVENT_NAMES 에 포함돼야 할 이벤트 이름 목록 (예: 영수증 표시 완료). | 관찰(C2)·기록은 되지만 상태 전이 유발은 안 하는 사용자 신호를 명세 한 곳에서 선언해야 코드 생성이 완결됨. 앱 무관 개념. |
| `undecided` | step(state) 직속 (불리언) | 설계 미정 상태 표식. true 면 expect·전이가 임시값일 수 있음. | 설계가 진행 중인 상태를 흐름 안에서 투명하게 표시. 명세 리뷰 대상을 기계적으로 걸러낼 수 있음. |
| `is_initial` | step(state) 직속 (불리언) | 기계 초기 상태 지정. 흐름 내 정확히 하나의 state 만 true. | 현재 스키마에는 초기 상태 지정 수단이 없음. "첫 번째 step" 묵시 규약은 흐름 편집 시 깨지기 쉬움 → 명시 플래그로 정식화. |
| `is_terminal` | step(state) 직속 (불리언) | XState final 상태의 명시적 표식. | 현재는 `next: []` 가 암묵적 terminal. 생성기가 `final: true` 플래그를 달려면 명시 신호가 필요. `next` 비어 있음과 등가로 동작하되 가독성/생성기 안정성 확보. |

### 거부 (0)

이번 bump 에선 거부 없음. 6 필드 모두 다른 앱에서도 재현될 범용성 확인.

### 어댑터 수정 필요 (1 파일 · M2 소관)

다음은 **이번 커밋에서 건드리지 않는다** (어댑터 주인 = M2). 리포트에만 남김.

- `sim/apps/meros-pos-cd/flow/pos-cd-sync.yaml` — step 직속 `cells:` 를 `spec_refs:` 로 치환 (35 줄 · PR #105 브랜치 `feat/sim-flow-generate`).
- `sim/core/model/build-machine.mjs` — flow yaml 을 읽어 XState machine 으로 변환하는 생성기. `cells` 식별자 참조부가 있으면 `spec_refs` 로 치환 (PR #105 브랜치).
- `sim/apps/meros-pos-cd/model/machine.js` — AUTO-GENERATED. 생성기 수정 후 재생성 (`npm run generate`).

> 견본 앱 `sim/apps/sample-toy/` 는 `cells/undecided/is_initial/is_terminal/machine_id/extra_events` 전부 미사용 — 수정 필요 없음.

### 검증 (ajv 8 · draft-2020-12)

- `sim/apps/sample-toy/manifest.yaml` · `flow/bulb.yaml` → **PASS** (v0.2 · as-is).
- `sim/apps/meros-pos-cd/flow/pos-cd-sync.yaml` (PR #105 `feat/sim-flow-generate`) →
  - as-is(v0.2) **FAIL** — 유일한 잔여 위반 = `cells`(어댑터 수정 필요 목록 참조).
  - `cells → spec_refs` 치환본 → **PASS** (v0.2 신규 필드 5종 전부 통과).
- manifest 스키마 자체는 필드 변경 없음 — 두 어댑터 manifest 모두 전·후 PASS.

---

## v0.1(초안) — 2026-12-01 · M0-1201-H

최초 매니페스트 · 흐름 명세 스키마 도입. 헌장 v0.2(A1~H1) 반영.

- `manifest.schema.json`: `id/title/version/lanes/boot/teardown/seed/clock/observe/flows/names/ui/allow_inline_code/allow_handwritten_machine`.
- `flow.schema.json`: `flow_id/title/apps/version/scope/steps/lanes/names_ref` + step 종류 5 (state/branch/timer/sync/insert).

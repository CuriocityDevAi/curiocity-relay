# 설계심 어댑터 계약 v3 계획서 — 다른 앱(Wing · Todoboss · CareAgent)을 붙이는 규칙 (U2 · 12-17)

- 일감: M2-1217-AF · 설계심 범용화 U2 · **코드 없음 — 계획서 + 스키마 초안 + 견본만**
- 근거: 진단 `docs/plans/sim-generalization-diagnosis-20261217.md`(2 · 3 · 4 · 6 · 7 · 8절) · 헌장 `specs/sim-platform-charter.md`(A4 · A5 · A6 · A7 · A8 · I7)
- 초안 폴더: `docs/plans/sim-contract-v3/` — `manifest.v3.schema.json` · `sim.config.v3.schema.json` · 견본 6개 · `check.mjs`
- 🔴 **Kyu 승인 뒤에 U3~ 코딩 일감이 나간다.** 승인 전에는 `specs/**` · `sim/**` · `scripts/**` 를 고치지 않는다(이 PR 도 안 고침).

## 0. 쉬운 말 3줄
1. 지금 규칙은 "웹 화면 2개 + 서버 1개" 에만 맞는다. v3 는 **레인 종류 3가지(웹 · 대화 · 이벤트)** · **서버 여러 개** · **로그인 3가지(localStorage · 쿠키 · 헤더)** · **앱 여러 개를 한 화면에 묶기**를 적을 수 있게 한다.
2. 네 앱(Wing · Todoboss 관리자 웹 · Todoboss 모바일(웹 내보내기) · CareAgent)과 네 앱을 잇는 한 길을 **견본 설정으로 실제로 적어 보았고 초안 스키마를 다 통과**한다. 모르는 칸은 `TODO(Kyu)` 로 남겼다.
3. 지금 MEROS POS · 손님 화면 설정을 v3 로 **기계로 옮겨도 칸 하나 잃지 않고 통과**한다(`check.mjs` 가 증명) — 그래서 v3 로 바꿔도 지금 설계심은 깨지지 않는다.

## 0-1. Kyu 결정 질문 (답이 필요한 것만 · 각 질문에 오케 권장안)

| # | 질문 | 권장안 | 이유 한 줄 |
|---|---|---|---|
| Q1 | **Wing 백엔드**: Wing 이 MEROS 와 **같은 commerce-core 서버를 나눠 쓰나**(설계심에서도 한 서버로 띄움) · 따로 띄우나? | **나눠 씀** — 구성(`backend_from`)으로 한 서버를 두 앱이 씀 | storeport CLAUDE.md 에 "Commerce Core = Anchor/Wing 공유" · 서버를 두 번 띄우면 주문이 이어지지 않음 |
| Q2 | **Wing 가게 화면**: Wing 전용 가게 화면이 있나, commerce-core 관리자 화면(/app)을 쓰나? | 지금은 **commerce-core 관리자**를 가게 레인으로 · Wing 전용이 생기면 URL 한 줄만 바꿈 | 가게 레인 자리는 같고 URL 만 다름 |
| Q3 | **CareAgent 레인 나누기**: 대화 레인 1개 + 참가자 3명 · 레인 3개(손님 · 봇 · 직원 각각)? | **대화 레인 1개 + 참가자 3명**(`threads: per_pair` · `views` 로 한 사람 눈 보기) | 3자 대화의 순서 · 넘김(봇 → 직원)이 한 줄에 보여야 판정이 쉬움 · 나중에 `views` 를 레인으로 펼 수 있음 |
| Q4 | **CareAgent 의도 파악 LLM**: 설계심에서 진짜 LLM 을 부르나 · 정해진 답(가짜)을 주나? | **정해진 답(MSW 가짜 · 레인 밖 세계)** — 재생이 매번 같아야 함 | 헌장 D3 재현 · A2 "가짜는 바깥 세계만"(LLM 은 앱 밖 API) |
| Q5 | **Todoboss 리포 · 기동 한 줄 · 로그인 경로 · 건강 확인 경로**는? (견본 `todoboss-web-admin.example.json` 의 `TODO(Kyu)` 12개 대부분) | U8 시범 일감이 Todoboss 리포를 읽고 채움 — Kyu 는 **리포 접근 허락만** | 값은 코드에서 읽을 수 있음 · Kyu 판단 필요는 접근 허락뿐 |
| Q6 | **Todoboss 모바일 스택**이 정말 웹 내보내기 가능한가(RN/Expo 등)? 아니라면 순수 네이티브 레인(Maestro)을 언제? | 12:32 조건대로 **웹 내보내기만 지원** · `native` 레인은 자리만 예약(코어 "아직 못 띄움") | Kyu 12:32 "조건으로 넣어줘" |
| Q7 | **시계 주입점이 없는 앱**(Todoboss · CareAgent 가 아직 없을 수 있음)은 어떻게? | 그 앱은 `clock.adapter: none` 으로 붙이고 "시간 건너뛰기 단계는 회색"으로 표시 · 주입점 추가는 앱 쪽 별 일감(A3 예외 (a)) | 시계 없이도 붙는 게 먼저 · 주입점은 앱 코드 변경이라 따로 |
| Q8 | **v3 칸 이름 확정**: `lanes[].kind` = `web \| chat \| events \| native` (지금 `wa` · `bg` 는 없앰 · `wa` → `chat` · `bg` → `events`(출처 clock/queue)) | 이대로 | 대화 통로가 WhatsApp 만은 아님(SMS · 웹 채팅) · 배경 작업은 줄로 보면 됨 |

---

### 0-2. Kyu 답 (12-18 06:07 JST "2. 권고대로" · 전부 권장안 · 정본 `ledger/decision-kyu-answers-20261218.md`)
- Q1 나눠 씀(`backend_from`) · Q2 처음엔 commerce-core 관리 화면 · Q3 대화 레인 1개 + 참가자 3명 · Q4 정해진 가짜 답 · Q5 U8 이 코드에서 읽음 + Kyu 가 허브의 todoboss 리포 접근 허락(허락됨) · Q6 웹 내보내기만 · Q7 `clock.adapter: none` → 시간 건너뛰기 회색 · Q8 `web | chat | events | native`.
- 승인 뒤 발부: U3 = M0-1217-AA · U9 = M2-1217-AR(나란히).

## 1. 역할 정리 — `manifest.yaml` 과 `sim.config.json`

### 1-1. 지금 각 파일이 들고 있는 것 (main 실측)

| 칸 | meros-pos-cd manifest.yaml | meros-pos-cd sim.config.json | sample-toy | grownest-mock | 누가 읽나 |
|---|---|---|---|---|---|
| 레인 목록 · 라벨 | `lanes[]`(id · kind · label · mount.url) | `apps[]`(id · label · dist · mountPath · size · frameDefault · presets) | **둘 다**에 있음 | manifest 만(config 없음) | 셸 · serve = config / 스키마 검사 = manifest |
| 기동 | `boot`(cmd · ready_signal · sidecars) | — | manifest | manifest | **아무 코어도 안 읽음** — 재생은 `stack.mjs:130` 에 박힘 |
| 백엔드 주소 | `observe[0].forward_to` | `forwards`(host_env `SIM_STOREPORT_HOST` · port_env · admin 토큰 파일) · `intercept` | config `forwards`(host · port · prefixes · 모양 다름) | 없음 | serve `serve.mjs:121-126` |
| 로그인 · 페어링 | `bootstrap`(`${sidecar.x}` 문자열) | `bootstrap`(`{from,path}` 객체) | 없음 | 없음 | serve = config. **같은 내용 두 모양** |
| 빌드 출처 | `build_sources` | `build_sources` + `dist_env` + `dist_default` | 없음(externalUrl) | 없음 | `sim-build-fork.mjs` = config. **세 군데 중복** |
| 시계 | `clock` | — | manifest | 없음 | 셸(manifest) |
| 데이터 출처 | `data_source` · `app_fixtures` | — | 없음 | manifest | 선언만(스크립트가 아직 안 읽음) |
| 흐름 · 이름 · 액션 지도 | `flows` · `names` · `action_map` | `spec` · `model` · `cell_labels` · `paths` | manifest | manifest | 셸 · 생성기 |
| 화면 묶음 · 대신 QR · 번호 칸 | — | `screens_together` · `standin` · `private_inputs` · `end_path` | 없음 | 없음 | 셸 · 저장소 · 승인 |
| 재생 규칙 | — | `replay`(16칸 · 손님 · 전화번호 · 포트 · 백엔드 레인) | 없음 | 없음 | `stack.mjs` · `select.mjs` |
| 앱 밖 콜백 | `external_callbacks` | — | manifest(빈 목록) | manifest(빈 목록) | 선언만 |

문제 3가지: (가) 같은 칸이 두세 군데(레인 · bootstrap · build_sources) — 고칠 때 한쪽만 고쳐 어긋남 (나) "어떻게 띄우나" 가 파일이 아니라 코어 코드(`stack.mjs`)에 있음 (다) 업무 로직(전화번호)이 코어 코드(`select.mjs`)에 있음.

### 1-2. v3 선택지 · 채택

| 안 | 내용 | 장점 | 단점 |
|---|---|---|---|
| A. 한 파일로 합침 | manifest 하나에 전부 | 중복 0 | 1000줄 파일 · 셸 표시 손질과 기동 손질이 한 파일에서 부딪힘(PR 겹침) |
| **B. 두 파일 · 칸마다 집 하나 (채택)** | **manifest = 띄우는 법 · 레인 종류 · 백엔드 · 로그인 · 빌드 · 시계 · 관찰 · 가짜 통로** / **sim.config = 셸 표시(크기 틀) · 화면 묶음 · 재생 규칙 · 업무 선언(번호 칸 · 대신 QR · 시험 손님)** | 중복 0 · 지금 파일 이름 그대로 · 누가 읽는지 분명 | 두 파일 id 맞춤 필요(→ check 가 확인) |
| C. 세 파일(기동 · 표시 · 재생) | | 더 잘게 | 붙이는 비용 늘어남(G4 목표 "매니페스트 + 명세") |

**채택 B · 이유 3줄**: ① 지금 파일 이름 · 읽는 코드를 그대로 두고 **겹친 칸만 한 집으로** 옮기면 돼서 U3~U6 이 작다. ② "띄우기"(앱 리포가 바뀔 때 손댐)와 "보이기 · 재생"(설계심 쓰며 손댐)은 손대는 때가 달라 PR 이 덜 부딪힌다. ③ 헌장 A5 "매니페스트 + 흐름 명세"는 유지 — sim.config 는 매니페스트의 표시 부록으로 본다(실행 코드 0).

v3 표지: manifest `contract: "sim-adapter/3"` · config `contract: "sim-config/3"`. 이 표지가 없으면 코어는 v2 로 읽는다(이행 기간 둘 다 읽음).

---

## 2. 레인 `kind: web | chat | events` (+ `native` 예약)

스키마: `manifest.v3.schema.json` `#/$defs/lane` · 레인은 자기 종류 칸 **하나만** 가진다(web 레인에 chat 칸이 있으면 빨강 — check 의 틀린 견본 2번).

| 종류 | 필수 칸 | 뜻 | 견본 |
|---|---|---|---|
| **web** | `web.url` · `web.viewport{w,h,device}` · `web.bridge{mode}` | url = iframe 주소(`${backend.<name>.port}` 자리표시) · bridge.mode = `same_origin`(설계심이 dist 를 같은 출처로 · 지금 POS/CD) / `external`(다른 출처 그대로 · 지금 sample-toy) / `post_message`(다른 출처 + 앱 표지 다리 · A3 (b)) | meros · wing · todoboss 2종 |
| **chat** | `chat.participants[]{id,role,label,side}` · `chat.channel{kind}` · `chat.bubble{shape}` | participants = 손님 · 봇 · 직원 등(role `human_sim` = 설계심 사람이 대신 침 · `app` = 붙인 앱) · channel.kind = `fake_whatsapp`/`fake_sms`/`web_socket`/`http_poll` · inbound = 손님 말을 넣는 앱 웹훅 · outbound_match = 앱이 밖으로 보낸 호출 중 말풍선으로 볼 것 · bubble.shape = `whatsapp`/`plain` + 그릴 수 있는 종류(text · button · list · …) | careagent |
| **events** | `events.sources[]{name,kind}` · `events.row{columns}` | sources.kind = `webhook_in`/`webhook_out`/`queue`/`outbox`/`clock`/`http_log` · row = 줄 칸(시각 · 이벤트 · 요약 …) · 시각 기준 `sim_clock` | wing · todoboss · careagent |
| native | (없음 · 예약) | 순수 네이티브(Maestro) 자리. 코어는 "아직 못 띄움"으로 끝냄 | todoboss-mobile |

### 2-1. 레인이 자기 단계 사진을 내놓는 계약 (진단 5절 (4))
- 코어는 `lane.snapshot(step) → { format, png, text?, json? }` **하나만** 부른다. 함수 · 인자 이름에 iframe · pos · cd 단어 없음.
- 기본값은 종류가 정한다: **web = 화면 사진(png)** · **chat = 대화창 사진(최근 말풍선 N 개 png + 글)** · **events = 줄 그림(최근 줄 N 개 png + JSON)**.
- 레인이 바꿀 수 있는 것만 `lanes[].snapshot` 에: `format` · `last_n` · `mask`(사진에서 가릴 표지 — 번호 칸 · 주소).
- 말풍선 · 승인 · 재생 판정은 이 결과만 받으므로 레인 종류가 늘어도 고리(I1~I7)는 그대로.

---

## 3. `backends` (N 개)

스키마 `#/$defs/backend`: `name` · `host_env` · `host_default` · `port_env` · `port_default` · `health{path}` · `replay_ports` · `proxy_prefixes` · `auth`(관찰 프록시 헤더) · `shared_id`.

- **레인 → 백엔드**: `lanes[].backend = <name>`. 관찰 프록시 · 헤더 로그인 · 시계가 이 이름으로 갈린다.
- **환경 변수 이름은 어댑터가 정한다** — 코어 기본값은 `SIM_BACKEND_<NAME>_HOST/_PORT`. 지금 meros 는 `SIM_STOREPORT_HOST` · `SIM_STOREPORT_PORT` 를 **그대로 선언**하므로 이행 때 환경 변수가 바뀌지 않는다.
- **이행(U3)**: `serve.mjs:121-126` 의 `fwd.host_env ?? 'SIM_STOREPORT_HOST'` 단일 → `manifest.backends[]` 를 돌며 백엔드마다 프록시 · 토큰. 기본값 문자열 `SIM_STOREPORT_*` 는 코어에서 사라짐(A4).
- **나눠 쓰기**: 두 어댑터가 같은 서버(commerce-core)를 쓰면 구성의 `backend_from: { commerce: "meros-pos-cd.app" }` — 한 번만 띄운다(Q1).
- **건강 확인**: `health.path` 가 `expect_status`(기본 200)로 답할 때까지 기다림 · 재생 오류(EnvError) 구분에 씀.

---

## 4. `bootstrap.storage: localStorage | cookie | header`

| storage | 넣는 방법 | 언제 | 견본 |
|---|---|---|---|
| `localStorage` | 페이지 송출 직전 preload 스크립트(지금 방식 그대로) | SPA 가 토큰을 localStorage 에 둠 · RN 웹 내보내기(AsyncStorage) | meros pos/cd · todoboss-mobile |
| `cookie` | **관찰 프록시가 그 레인의 첫 응답에 `Set-Cookie`**(httpOnly 가능 · `cookie{path,http_only,same_site}`) — 값은 사이드카 또는 `login` 으로 시험 계정 로그인해서 받음(`take: set_cookie`) | 서버 세션 쿠키 로그인 | **todoboss-web-admin**(cookie 로그인 예상) · wing 손님 지역 쿠키 |
| `header` | 관찰 프록시가 `header.backend` 로 가는 요청(`prefixes`)마다 헤더 주입 | 앱이 Bearer 를 붙이는 API · 관리자 화면 | wing 가게 화면 |

- `keys` 값은 `{from: sidecar|literal|env}` 세 가지(지금 config 모양 그대로 · manifest 의 `${sidecar.x}` 문자열 모양은 없앰).
- 지금 `forwards.admin_token_file_*` + http-proxy 의 `/admin` Bearer 주입 = 레인 무관 헤더이므로 **`backends[].auth`** 로 옮김(meros 견본 `backends[0].auth`).
- **Todoboss web-admin 예시**(견본 그대로): `storage: cookie` · `cookie: {path:"/", http_only:true, same_site:"Lax"}` · `login: {backend:"api", method:"POST", path: TODO(Kyu), body:{email:"sim-admin@sim.local", …}, take:"set_cookie"}` — 실계정 금지 · 일회성 DB 의 시험 관리자만.

---

## 5. `boot` — 재생 환경을 선언으로 (U3 가 이 칸대로 코딩)

`stack.mjs` 의 storeport 전용 줄 → `manifest.boot.steps[]` 칸:

| 지금(main) | 내용 | v3 칸 (meros 견본 값) |
|---|---|---|
| `stack.mjs:30` | 잠금 폴더 `'sim-boot-storeport.locks'` · 잠금 파일 `p` · `ao-p` | `steps[].locks_dir: "sim-boot-storeport.locks"` · `lock_files: ["p${port}.pid","ao-p${port}.pid"]` |
| `stack.mjs:100` | 부트 로그에서 DB 이름 찾기 `/^▶ test DB: (storeport_replay_\w+)$/` | `steps[].db.log_pattern` · `db.engine: postgres` · `drop_on_teardown: true` |
| `stack.mjs:130` | `bash scripts/sim-boot-storeport.sh --port … --db-tag replay --ref shas[rules.backend_lane]` · env `SIM_BOOT_POOL:''` | `steps[].cmd`(`${port}` `${db_tag}` `${ref}`) · `ref_from: "cd"`(지금 `replay.backend_lane`) · `env` |
| `stack.mjs:137-139` | 사이드카 `p${port}-bootstrap.json` 의 `data_source.mode === 'fallback_seed'` 아니면 오류 | `steps[].sidecars[]` · `require: [{sidecar:"bootstrap", path:"data_source.mode", equals:"fallback_seed", when:"replay"}]` |
| `stack.mjs:143` | `SIM_STOREPORT_PORT` 로 설계심에 포트 전달 | `backends[].port_env`(어댑터 선언) |

코어는 `steps` 를 순서대로: 포트 잡기(`replay_ports`) → `cmd` 실행 → `ready_signal` 대기(`ready_timeout_sec`) → `require` 확인 → 끝날 때 `db.drop_on_teardown` · 사이드카 삭제. **앱 이름 · 스크립트 경로 문자열이 코어에서 0**.

---

## 6. 업무 로직 선언 — `select.mjs` → `replay.fill` · `replay.pickers` (U4)

| 지금(main) | 업무 로직 | v3 선언(meros 견본 config.replay) |
|---|---|---|
| `select.mjs:12-25` `phoneFor` | 번호 칸이면 앞자리(`fake_phone[app]`) + 무작위 8자리 · 전에 온 손님이면 `test_customer.phone_tail` · 두 화면에 쳤으면 불가 · 자리 수 다르면 불가 | `fill: [{ slot:"phone", prefix_by_lane:{cd:"12",pos:"0812"}, fresh:{digits:8}, known:{when_state:"returning", fixture:"test_customer", field:"phone_tail", with_prefix:true}, env:"SIM_REPLAY_PHONE", single_lane_only:"…", length_must_match:true }]` |
| `select.mjs:100-133`(시작 깨끗함 · 끝까지 떠 있음 · 값 유지) | `clean.app` · `stays` · `holds` 의 `app` | `clean.lane` · `stays[].lane` · `holds[].lane`(이름만 app → lane) |
| `select.mjs:135` `customer_row` + `SIM_REPLAY_GUEST` | 시험 손님 줄 고르기 | `pickers: [{ row_prefix:"customer-row_", fixture:"test_customer", id_env:"SIM_REPLAY_GUEST", fallback:"label" }]` |
| `select.mjs:175` | PIN 친 길은 재생 불가 | `fill: [{ slot:"pin", unreplayable:"PIN 을 누른 길 — …" }]` |
| `select.mjs:176-177` | 1단계가 앞 손님 화면이면 재생 불가 | `clean.first_step_reason` |
| `replay.customer` | 첫 방문 · 재방문 판별 표지 | `states: [{state, lane, testid}]` — 상태 이름 자유 |
| `replay.test_customer` | 시드 손님 | `fixtures.test_customer` — 이름 자유 |

코어(U4 뒤)는 "slot · fixture · state" 라는 **빈 낱말**만 알고 phone · customer · PIN 을 모른다(헌장 A4). Wing 은 같은 틀로 `email` 칸을, CareAgent 는 `wa_number` 를 선언한다(견본).

---

## 7. 붙일 앱 4종 견본

### 7-1. Wing — `wing.example.json` (레인 3 · TODO 8)
- `shop`(web · 모바일 390×844 · Next.js 서버 · bridge external) · `staff`(web · 가게 화면 · Q2) · `hooks`(events · Midtrans 콜백 · `commerce.order.placed.v1` · `order.attributed_to_dialog.v1`).
- 백엔드 2: `storefront`(Next) · `commerce`(`shared_id: commerce-core` · Q1 나눠 씀).
- 로그인: shop = cookie(지역) · staff = header(Bearer). 가짜: Midtrans(MSW · A2).
- 업무 선언: `phone` · `email` 칸.

### 7-2. Todoboss — 관리자 웹 `todoboss-web-admin.example.json` (레인 2 · TODO 12 · **두 번째 앱 시범 = U8**) / 모바일 `todoboss-mobile-web.example.json` (레인 2 · TODO 5)
- 관리자: `admin`(web · 1440×900 · same_origin dist) · `inbox`(events · `commerce.order.*.v1` 들어옴 · 생산 완료 · 시계) · 로그인 **cookie** + `login`.
- 🔴 **모바일 = Kyu 12:32 확정 조건: 웹으로도 내보낼 수 있는 스택이어야 설계심에서 띄운다** → `mobile`(web 레인 · 390×844 · `build_sources.mobile.export: "expo_web"` · `npx expo export -p web`) · 로그인 localStorage(AsyncStorage 웹). **순수 네이티브** = `mobile-native`(kind `native` · optional) **자리만 예약** · Maestro · 후순위.
- 백엔드는 관리자 · 모바일이 `shared_id: todoboss-api` 로 같은 서버.

### 7-3. CareAgent — `careagent.example.json` (레인 2 · TODO 13)
- **선택지**: (가) 대화 레인 3개(참가자마다) (나) **대화 레인 1개 + 참가자 3명 (채택)** (다) 짝마다 레인 2개(손님↔봇 · 봇↔직원).
- **채택 (나) · 이유**: ① 손님 말 → 봇 → 직원 넘김의 **순서**가 한 줄에서 보여야 판정 · 말풍선이 쉽다 ② `threads: per_pair` 로 실제 WhatsApp 줄기(짝마다 따로)는 지킨다 ③ `views`(손님 눈 · 직원 눈)로 나중에 레인을 펼칠 수 있어 되돌림 비용 0.
- 통로: `fake_whatsapp` = MSW 로 `graph.facebook.com` 나감을 가로채 말풍선으로 · 손님 말은 앱 웹훅(inbound)으로 넣음 · 실 Meta · 실번호 0.
- events 레인 `hooks`: `wa-in` · `wa-out` · `link.issued.v1` · `order.attributed_to_dialog.v1` · 픽업 알림.
- 부트: `wrangler dev --local`(D1 로컬 · `db.engine: d1_local`). 시계 · LLM = Q4 · Q7.

### 7-4. 다앱 교차 — `cross-app.example.json` (구성 · 어댑터 4)
- `kind: composition` · `compose`: wing(shop · hooks) → todoboss-web-admin(admin · inbox) → meros-pos-cd(pos) → careagent(talk · hooks).
- 레인 id 규칙 `<adapter>.<lane>`(앱 사이 같은 이름이 있어도 안 겹침) · 시계 `clock_group.mode: together`(advance 를 모든 앱 시계에 같이 · U12).
- **선 잇기(U13)** `links[]`: L1 Wing 주문(outbox) → Todoboss 들어온 주문 · L2 Todoboss 생산 완료 → MEROS POS 픽업 조회 단계 · L3 MEROS 픽업 완료 → CareAgent 알림 · L0 CareAgent 링크 발급 → Wing 링크 열기. 각 선은 `correlate.key`(order_ref · link_token)로 같은 건임을 확인 · `within_ms`.
- `backend_from: { commerce: "meros-pos-cd.app" }` — Wing 과 MEROS 가 commerce-core 하나(Q1).

---

## 8. 이행표 — 지금 `meros-pos-cd` → v3

`meros-pos-cd.v3.example.json` 은 손으로 쓰지 않았다: `check.mjs` 의 `convertV2()` 가 **main 의 `sim/apps/meros-pos-cd/sim.config.json` + `manifest.yaml`** 에서 만든 결과와 **config 전체 · manifest 의 lanes · backends · bootstrap · build_sources 가 칸마다 같다**(check 가 매번 다시 만들어 비교). 옛 config 최상위 22칸 전부 자리 있음 · sample-toy 도 같은 함수로 옮겨 통과.

| 지금(v2) | v3 자리 | 바뀜 |
|---|---|---|
| config `apps[]` + manifest `lanes[]` | manifest `lanes[]`(id · kind · label · backend · web{url · viewport=size · bridge · source}) + config `lanes{<id>}`(short_label · frameDefault · presets) | 둘 → 각자 몫 하나씩 |
| config `forwards` · `intercept` | manifest `backends[0]`(host_env `SIM_STOREPORT_HOST` 그대로 · proxy_prefixes = intercept · auth = admin 토큰) | 이름 · 값 그대로 |
| config `replay.ports.backend` | `backends[0].replay_ports` | |
| config `replay.ports.sim` | config `replay.sim_ports` | |
| config `replay.backend_lane` | manifest `boot.steps[0].ref_from` | |
| config + manifest `bootstrap` | manifest `bootstrap`(`storage: localStorage` · keys `{from,path}`) | manifest 의 `${sidecar.x}` 문자열 모양 없앰 |
| config `build_sources` + `dist_env` + `dist_default` · manifest `build_sources` | manifest `build_sources`(+ `dist_default`) | 셋 → 하나(dist_env 가 다르면 이행 함수가 멈춤) |
| config `preload_rewrite` · `lane_url_rewrites` | 레인 `web.bridge.rewrite_hosts` · `preload_set` · `url_rewrite` | |
| config `screens_together.shared_parts[].app` · `replay.{customer,clean,also_see,stays,holds}[].app` | `.lane` | 이름만 |
| config `replay.{fake_phone,test_customer,customer_row,customer}` | `replay.{fill,fixtures,pickers,states}` | 6절 |
| manifest `observe[].forward_to` · `match` | `observe[{kind:http_proxy, backend}]` + `backends[].proxy_prefixes` | |
| manifest lane `kind` enum `web\|wa\|events\|bg` | `web\|chat\|events\|native` | wa → chat · bg → events |
| manifest `version: '1'` | `contract: "sim-adapter/3"` · config `contract: "sim-config/3"` | |
| 나머지(cell_labels · paths · standin · private_inputs · end_path · spec · seed · model · flows · names · action_map · data_source · app_fixtures · external_callbacks · ui) | 같은 이름 같은 파일 | 없음 |

**action-map 스키마 `app` enum 제거(U6)**: `specs/sim/action-map.schema.json:34` `"app": { "enum": ["pos", "cd"] }` → `"lane": { "type": "string", "pattern": "^[a-z][a-z0-9-]*$" }` 로 바꾸고, "그 값이 이 어댑터 manifest 의 `lanes[].id` 안에 있나"는 스키마가 아니라 검사 스크립트(`sim-schema-check.sh`)가 어댑터 설정을 읽어 확인. 이 초안 두 스키마의 enum 28개에 레인 id 가 없음을 check 가 확인한다.

이행 기간: 코어는 `contract` 표지 유무로 v2/v3 둘 다 읽는다 → 어댑터 3개를 v3 로 옮긴 뒤(U6 끝) v2 읽기 제거.

---

## 9. U3~U14 순서 · 크기 다시 보기 (v3 기준)

진단 4절 순서(Kyu 12:32 승인)는 그대로. v3 칸에 맞춰 범위 · 파일 주인만 또렷이 했다. **고친 점 2개**: (a) U3 이 manifest 를 읽으려면 **yaml 읽기**가 필요한데 리포에 yaml 라이브러리가 없다 → v3 manifest 는 **JSON 도 허용**(`manifest.json`)하고 U3 은 JSON 을 먼저 읽음(설치 0). (b) **U6(enum 제거) 을 U3 앞으로** 당겨도 겹침이 없다 — 스키마 파일만 고치므로. 순서 표는 진단 그대로 두고 U6 을 "U3 과 나란히 가능"으로만 적는다.

| ID | v3 기준 범위 | 파일 주인(겹침 막기) | 크기 | 기댐 |
|---|---|---|---|---|
| U3 (M0-1217-AA 발부) | `stack.mjs` 가 `boot.steps[]` · `backends[]` 를 읽음(5절 표) · `serve.mjs:121-126` 백엔드 N · v2/v3 둘 다 읽기 | `sim/core/replay/stack.mjs` · `sim/core/build/serve.mjs` · `specs/sim/manifest.schema.json`(v3 편입) · meros 어댑터에 `manifest.json` 추가 | 45분 | U2 승인 |
| U4 | `select.mjs` → `replay.fill` · `pickers` · `states` · `fixtures`(6절 표) | `sim/core/replay/select.mjs` · meros `sim.config.json` | 45분 | U3 |
| U5 | 배지 · 문구 → `lanes{}.short_label` · 사이드바 닫힘 = 레인 `min_width` 합 | `sim/core/shell/**`(sidebar.js 주인) | 35분 | U3 |
| U6 | action-map `app` enum → `lane` 문자열 + 검사 스크립트가 레인 id 확인(8절) | `specs/sim/action-map.schema.json` · `scripts/sim-schema-check.sh` | 20분 | U3(나란히 가능) |
| U7 | `sim-replay --sha <레인>=<sha>` · 재사용 워크플로 | `scripts/sim-replay*` · `.github/workflows/` 새 파일 | 45분 | U1 · U3 |
| U8 | **Todoboss web-admin 시범** — 견본 `TODO(Kyu)` 채움 · cookie 로그인(4절) 구현 · 코어 바꾼 줄 수 측정 | `sim/apps/todoboss-web-admin/**` · `sim/core/observer/http-proxy.mjs`(cookie · header) | 45분 | U7 · Q5 |
| U9 (M2-1217-AR 발부) | chat 레인 화면(chatscope · 2절 · participants · bubble · views) | `sim/core/shell/lanes/chat/**` 새 폴더 | 45분 | U2 승인 |
| U10 | `fakes[]` MSW · fake_whatsapp 통로 | `sim/core/fakes/**` 새 폴더 | 45분 | U9 |
| U11 | events 레인 화면 · sources(webhook · queue · outbox · clock) | `sim/core/shell/lanes/events/**` 새 폴더 | 40분 | U9 |
| U12 | `kind: composition` · `backend_from` · `clock_group` | `sim/core/build/serve.mjs` · `sim/core/compose/**` 새 폴더 | 45분 | U8 · U11 |
| U13 | `links[]` 선 잇기 · correlate | `sim/core/compose/links.mjs` | 40분 | U12 |
| U14 | 견본 3레인(web · web · chat) + 헌장 CI enforce | `sim/apps/sample-toy/**` · `.github/workflows/sim-charter.yml` | 40분 | U13 |

U9 · U10 · U11 은 새 폴더라 U3~U8 과 파일이 겹치지 않는다 → **U2 승인 뒤 U3 줄과 U9 줄을 나란히** 돌릴 수 있다(진단 순서 안에서 병렬 여지만 표시).

---

## 10. v3 가 받는 앱 종류 표 (Kyu 12:32 "다양할수록 좋아")

| 앱 종류 | v3 로 적는 법 | 예 | 필요한 U |
|---|---|---|---|
| 웹 SPA(정적 dist) | web · same_origin · build_sources | MEROS POS · CD · Todoboss 관리자 | U3(이미 대부분 됨) |
| 웹 서버 화면(SSR · Next) | web · external · `export: server` | Wing 손님 화면 | U3 |
| 쿠키 로그인 웹 | bootstrap `cookie` + `login` | Todoboss 관리자 | U8 |
| 헤더 토큰 API 화면 | bootstrap `header` · backends.auth | Wing 가게 · commerce 관리자 | U3 · U8 |
| 모바일 웹 내보내기(RN/Expo web) | web · 모바일 viewport · `export: expo_web` | Todoboss 모바일 · MEROS POS(지금도 expo export) | U3 |
| 대화형(WhatsApp · SMS · 웹 채팅) | chat · participants · channel · bubble | CareAgent | U9 · U10 |
| 이벤트 · 백그라운드(웹훅 · 큐 · outbox · 시계) | events · sources · row | Wing 결제 콜백 · Todoboss 주문 받기 | U11 |
| 여러 앱 한 길 | composition · links · clock_group | 주문 → 생산 → 픽업 → 알림 | U12 · U13 |
| 순수 네이티브(iOS/Android) | native(예약) | (조건 어긴 앱) | **후순위** · Maestro · U 미배정 |
| 화면 없는 백엔드만 | events 레인 1개 · backends | 배치 작업 | U11 |

---

## 11. 범용 5항(진단 6절)이 v3 규칙으로 지켜지는 법

| # | 항목 | v3 규칙 |
|---|---|---|
| (1) | intake `app` | `app` 값 = manifest `id` = config `id`(check 가 같음 확인) · config `intake.default_app` · 자리 `intake/<app>/<id>.json`. 코어에 앱 이름 0 |
| (2) | 레인 수 무관 | 레인은 배열 1~N(`minItems: 1`) · 사이드바 닫힘 = config `lanes{}.min_width` 합(U5) · 구성은 `<adapter>.<lane>` 로 N×M |
| (3) | whereOf 레인 N | 레인 id 는 enum 이 아니라 모양(`^[a-z][a-z0-9-]*$`)만 · 견본 6개가 레인 2~3 · 구성 7레인 |
| (4) | 레인 사진 계약 | `lane.snapshot(step)` 하나 · 종류별 기본(2-1절) · 코어 함수에 iframe · pos · cd 단어 없음 |
| (5) | 코어 앱 이름 금지 | 앱 지식(스크립트 경로 · 잠금 이름 · DB 이름 · 번호 앞자리 · 시험 손님)은 전부 선언 칸(5 · 6절) · 스키마 enum 에 레인 id 0(check) |

---

## 12. 위험
- **v3 가 지금 설계심을 깨뜨림** → 이행 함수로 main 설정이 그대로 통과함을 매번 확인(8절) · 코어는 이행 기간 v2/v3 둘 다 읽음.
- **견본 TODO(Kyu) 41개** → Q5 · U8 이 Todoboss 리포를 읽고 채움 · 나머지는 U9~U11 착수 때 해당 앱 리포에서 읽음. 견본은 계약 모양 증명이지 실제 설정이 아님.
- **초안 검증기 = 작은 자체 검증기**(ajv 없음 · 설치 금지) → 쓰는 키워드만 구현 · 틀린 견본 6개를 다 잡는지 check 안에서 매번 확인. U3 에서 `specs/sim` 으로 옮길 때 기존 `sim-schema-check.sh` 와 맞춤.
- **CareAgent 3자 대화 표현이 실제와 다름** → `views` 로 레인을 나눌 길을 열어 둠(Q3).

## 13. 확인 (이 PR · 실측)
- `node docs/plans/sim-contract-v3/check.mjs` — 스키마 2개 JSON 유효 · 견본 6/6 통과 · 이행(meros · sample-toy) 통과 · meros 견본 = 옮긴 결과 · 틀린 견본 6/6 잡음 · enum 에 레인 id 0. 로그는 PR 본문.
- 파일:줄 인용은 `grep -n` 로 main 에서 확인(PR 본문 로그).

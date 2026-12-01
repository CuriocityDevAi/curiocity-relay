# 설계심 → 진짜 storeport 전환 · 제안 = 브랜치 · 비공개 통로 · 어긋남 자동 감지 (M0-1201-E · 계획서 · 코드 수정 없음)

- 날짜: 2026-12-01
- 모델: opus (bg)
- 원장 대사: `ledger/decision-sim-v2-20261201.md` "설계심 구조 전환"(Kyu 15:52 · 15:57) 1~4 · "오케 통로 확정"(Kyu 16:04)
- 기반 진단: `plans/sim-sync-parity-20261201.md`(M0-1201-D · 🔴 9곳 D1~D12) · `plans/sim-v2-20261201.md` + `-amend.md`(R1~R7 · 보존 23항목)
- 🔴 회귀 금지(Kyu 13:41): "이번 변경과 관련이 없는 항목중에 기존에 되던게 안되거나 하면 안됨." → 이 계획은 코드 수정 없음 · 실행 라운드가 보존 36 verify 재확인.

---

## 0. 한 줄 요약
가짜 서버(`sim/apps/meros-pos-cd/server/**` · 1683 줄)를 **버리고** 진짜 storeport(commerce-core · `medusa develop` + test DB)를 8093 에 띄워 **설계심 셸(8095)이 그 뒤로 proxy**. 가짜로 남길 것 3개(시계 · 결제사 · EDC)는 이미 있는 주입 지점(`__setClientFactory` · `lifecycle.ts now: Date` · `edc-manual-provider`)에 env 로 가짜를 꽂음 → **storeport 코드 수정 1 PR(작음)**. storeport main 바뀌면 설계심이 **자동 추종**(워크트리 체크아웃만 교체). CI 가 매일/매 PR 로 Kyu 36 verify 를 진짜 서버로 돌려 어긋남 감지. 제안 = 진짜 코드 브랜치(허브가 짜 둠) · 설계심이 그 브랜치 띄움 · 승인 = 머지. 비공개 통로 `CuriocityDevAi/curiocity-sim-channel`(Kyu 가 생성) · 설계심이 push 와 **동시에 같은 Mac 러너 큐에 파일 drop** → 허브가 30초 내 집음.

---

## 1. 진짜 storeport 띄우기 (R-STRP-1)

### 1-A. 포트·DB·기동

| 항목 | 값 | 근거/이유 |
|---|---|---|
| storeport 포트 | **8093**(BE) · 8094(FE admin) 유보 | 포트-트리 8093~8099 범위 · 8095 설계심 셸과 겹치지 않음 · `scripts/port-map.txt` slot 9 에 `sim-storeport` 추가(후속 R-STRP-1 작업 중) |
| DB | **test Postgres** 일회성 (`storeport_sim_<ts>`) | `apps/commerce-core/scripts/it.sh:L35-L47` 패턴 재사용 — `pg_isready` 검사 + `CREATE DATABASE` · trap 으로 종료 시 drop · 실 데이터와 완전 격리 |
| DB 엔드포인트 | `localhost:5432` (Postgres 16 로컬) | it.sh 기본값 그대로 · Mac 로컬 돌아있음 · brew services or docker 중 가동 중인 것 재사용 |
| 기동 커맨드 | `scripts/sim-boot-storeport.sh --port 8093 --db-tag sim --ref <sha|branch>` (**신규**) | 1) 워크트리 `~/projects/storeport-sim` 체크아웃(없으면 `git worktree add`) · 2) test DB 생성 · 3) env 주입(§1-B) · 4) `cd apps/commerce-core && PORT=8093 pnpm start` 가 아닌 **`pnpm medusa develop -p 8093`** (dev 모드 — migration 자동 + 리스타트 없음) · 5) 헬스체크 (`curl 127.0.0.1:8093/admin/users 가 401 반환`)까지 대기 |
| 기동 시간 | 콜드 90~120s(migration 포함) · 핫 20~40s | Medusa 부팅 비용 그대로. 설계심 켤 때마다 1회 · 셸 리로드엔 영향 없음. 디스크 캐시된 node_modules 전제. |
| seed | 기본 region/channel/location + 상품 3개 + register 1개 | `integration-tests/pos/_helpers/prod-shape-seed.ts` 재사용 — 테스트 러너가 쓰던 걸 CLI 로 호출(신규 1파일 `scripts/sim-seed.ts` · 그 helper 를 그대로 import) |
| 종료 | `sim-boot-storeport.sh` 가 `trap` 으로 medusa 종료 + DB drop | it.sh 와 동일 |

### 1-B. 가짜로 남길 3가지 (storeport 주입점)

| 가짜 | 진짜 코드의 현재 주입점 | 설계심이 꽂을 방법 | storeport 수정? |
|---|---|---|---|
| **시계**(⏱ 설계심 시간 건너뛰기) | `lifecycle.ts` 는 이미 `now: Date = new Date()` 로 모든 순수 함수가 받음(라인 309/383/663 등). 그러나 호출부(`service.ts`) 가 `new Date()` 을 매번 생성 | **storeport 작은 PR 1**: `register_session/service.ts` 에 `getNow(): Date` 추가 · 환경변수 `SIM_CLOCK_MODE=tick` 이면 별도 `SimClock` 모듈(커밋 포함, 평상시 비활성) 에서 읽음 · SimClock 은 `/__sim/clock { advance, now }` endpoint 노출. **수정 예상 10~20줄 · service.ts + 신규 2 파일 (`clock/sim-clock.ts`, `api/admin/__sim/clock/route.ts`) · 테스트 0건** (env 꺼져 있을 때 `getNow()=new Date()` 동일) | ✅ 1 PR · 3 파일 · ~40줄 |
| **결제사 webhook/QRIS**(xendit · midtrans) | `xendit-qris-provider.ts:82` `clientFactory_ = (apiKey) => createXenditClient(apiKey)` · `__setClientFactory(factory)` 공개 메서드. 그리고 webhook 은 `POST /hooks/payment/xendit` 외부 유입 | **storeport 수정 0**: env `SIM_XENDIT_STUB=1` 세팅하고 설계심이 provider 를 container 에서 `__setClientFactory` 호출로 가짜 client 꽂음(설계심 구동 스크립트에서 medusa container 접근 — `pnpm medusa exec scripts/install-sim-stubs.ts`). QRIS paid 는 설계심의 "QRIS 결제" 버튼이 **같은 webhook 엔드포인트에 Kyu 매장 계정 시그니처로 fake payload POST** · storeport 가 평소처럼 처리 → 진짜 markSnapshotPaid 경로 그대로 탐 | ✅ 0 PR (설계심 스크립트만) · 다만 stub-install 파일 1개를 storeport 에 둠(5줄) |
| **EDC** | `payment_edc_manual/services/edc-manual-provider.ts` 는 이미 "수동 EDC" 성격 (외부 승인 번호 수기 입력). 외부 I/O 없음 | **storeport 수정 0**. 설계심 POS 화면에서 결제 "EDC 승인됨" 버튼 누르면 storeport 가 그대로 돈다. | ✅ 0 PR |

**합계 storeport 수정** = **1 PR · 3 파일 · ~40줄 · 테스트 0건 영향**(env 꺼진 환경 = main 거동 100% 동일).

### 1-C. 기존 storeport 통합-test 와 다른 점
- `it.sh` 는 jest `medusaIntegrationTestRunner` 로 **인프로세스** 서버 + api.post 직접 호출. 설계심은 **외부 HTTP 서버**(브라우저가 포트로 접근) 가 필요하므로 `medusa develop -p 8093` 실 네트워크 리스닝.
- 둘은 **DB 이름**(sim 접두어) 과 **포트** 로 격리. 실 운영/CI 통합테스트와 충돌 없음.

---

## 2. 어긋남 자동 감지 장치 (Kyu 15:52 "아주아주아주 중요")

설계심 쓸모의 핵심. 진짜가 바뀌면 설계심도 **같아지거나 즉시 빨간 신호**.

### 2-A. 평시(자동 추종)
- 설계심 켤 때 `sim-boot-storeport.sh --ref origin/main` 이 기본 → **매번 최신 main**. 캐시 없음, 영원히 추종.
- 셸 index.html 상단에 `storeport SHA: <7자>` 배지 + "최신으로 다시 받기" 버튼 (`git -C ~/projects/storeport-sim fetch && reset --hard origin/main && 재기동`). 수동 PR 브랜치 띄울 때(§3) 는 `--ref <branch>`.

### 2-B. 깨지면 바로 잡히는 점검 (CI · parity gate)
신규 `.github/workflows/sim-parity.yml`:
1. **트리거**: `on: [push: main, pull_request]` + nightly `cron: '0 17 * * *'`(= 00:00 WIB)
2. **잡 1 — Kyu 시나리오 verify**: Ubuntu runner 가 (a) storeport 체크아웃 + PR SHA 또는 main · (b) `sim-boot-storeport.sh --port 8093` · (c) `sim-boot-shell.sh --port 8095 --backend http://localhost:8093` · (d) `cd sim/verify && pnpm playwright test kyu-walkthrough.spec.mjs` · (e) 36 단언 중 임계값(기준선 ✓32 · plans/sim-v2-20261201-amend.md §11.3 기준) 미달이면 fail.
3. **잡 2 — 스냅샷 필드 diff**: 동일 curl 시퀀스(cash/card/qris flow)를 **(a) storeport 본체**(8093)에 그리고 **(b) 이전 승인 녹화**(`sim/verify/baseline/snapshot-*.json`)에 대조 · 지정 필드 셋(§M0-1201-D plans/sim-sync-parity §6 "대조 자동 점검" 9개) diff 있으면 fail + 기준선 갱신 지시 Issue 자동 생성.
4. **알림**:
   - PR 이면 PR 코멘트("sim parity ✗ — 어떤 필드가 달라졌나") · 머지 블록.
   - nightly fail = 비공개 채널(`curiocity-sim-channel/incidents/<ts>.md`)에 기록 · 러너 큐에 `M0-<ts>-parity-break.md` drop · 다음 하루 중 Kyu 확인 시 상단에 띄움.

### 2-C. 사람이 설계심을 "따로 고쳐야 하는 경우" 총정리
자동 추종으로 **원천적으로 없어지는 범주**:
- 가짜 핸들러가 storeport 로직과 다름(D1~D8, D11, D12 전부) — 없어짐.
- 응답 JSON 필드 drift — 없어짐(직접 응답).

**남는 범주 (설계심 UI/셸 코드는 여전히 수정 필요)**:
1. **시나리오 명세**(xstate machine · meta.expect) 가 storeport 가 추가한 신규 화면/칩/이벤트와 어긋남 → 설계심 `sim/apps/meros-pos-cd/model/machine.js` 수정 필요. 이건 자동 안 됨 — 2-B 잡 1 이 "machine 에 없는 UI 가 실 응답에 등장" 를 **셀렉터 미스로 감지**(Playwright `expect(...).toBeVisible()` 실패) → PR 코멘트 + Kyu 가 machine 업데이트 지시.
2. **설계심 전용 UI 기능**(맵 2레인, 판정 띠, 영향 뱃지 등 v2 §3) · storeport 변경 무관 · 평상 라운드로 진행.
3. **private channel 스키마 변경**(제안·말풍선 포맷) · storeport 무관.

**결론**: "자동 안 됨" 은 (1) 만. 2-B 잡 1 이 이걸 **CI 가 실패로 잡아 Kyu 가 즉시 압니다**. 설계심 자체가 "못 쓰는 툴" 로 전락할 경로 없음.

---

## 3. 제안 = 브랜치 (R-STRP-5)

Kyu 15:57 2 "제안은 진짜 코드 브랜치 · 승인 = 머지 · 이중 코딩 없음".

### 3-A. 흐름
1. 설계심에서 Kyu 가 "오케에게 보내기" → 비공개 채널(§4) 에 **말풍선 + 현재 pathId + testid 묶음** 올림.
2. 오케(이 세션) 가 채널 읽음 → **진짜 storeport 코드로 PR 브랜치 생성**(`feat/sim-propose-<ts>`) · 변경 범위에 맞춰 1 커밋 (예: `lifecycle.ts` 의 `link_open_until` 계산 완화). 허브 러너가 이 작업을 평소처럼 큐로 받음.
3. 오케가 PR 브랜치를 origin 에 push + 채널 `proposals/<id>.json = { branch: feat/sim-propose-<ts>, baseSha, summary }` 쓰기.
4. 설계심 셸 "제안 n ▾" 드롭다운에서 선택 → **셸이 `sim-boot-storeport.sh --ref feat/sim-propose-<ts>` 로 재기동** · 그 브랜치 서버가 8093 에 올라옴 · Kyu 가 같은 시나리오 재생.
5. 승인 = 셸 "이 버전 승인" → 채널 `approvals/<id>.json` 기록 → 오케가 **PR 을 origin/main 으로 머지 요청** → T0 가 §11 절차로 착지.

### 3-B. 브랜치 전환 방법
- 셸 쪽: `POST /__sim/switch-ref { ref }` → 같은 Mac 에서 serve.mjs 가 자식 프로세스로 `sim-boot-storeport.sh --ref <ref>` 실행 · 기존 serv 는 SIGTERM · 완료 시 셸 자동 reload(5초 폴링으로 health 체크).
- **동시에 여러 제안**: 포트 슬롯 8093~8099 중 비어있는 곳에 각 제안을 추가 띄움(최대 3 동시) · 셸 드롭다운이 각 ref 의 포트를 기억. 현재 활성 ref 하나 선택 = proxy 백엔드 포트를 그 번호로 바꿈. 3개 초과는 "띄우기 전에 다른 ref 종료" 메시지.
- **제안 1..N 누적**(결정 ⑥ · v2 §3.5): 각 제안이 자기 브랜치 하나로 **독립** · 누적 효과는 **머지 커밋 체인**으로 표현. 셸 "누적 미리보기" = `feat/sim-propose-all-<ts>` 를 허브가 N 브랜치를 순서대로 cherry-pick 해 만들고 띄움. 영향 재테스트 뱃지(§3.5 v2) 는 그 미리보기 브랜치를 상대로 36 verify 재생.

### 3-C. 아티팩트(결과 보기 전용) 와의 연결
- Kyu 결정 15:57 3: "직접 조작 = Mac 8095 로컬 · 아티팩트 = 결과 보기 전용".
- 셸 "제안 결과" 탭 → 비공개 채널의 `runs/<proposalId>-<ts>.json`(스크린샷 · verify 결과) 를 **읽기 전용** 임베드. claude.ai 아티팩트(13:53 에서 폐기 처리됨)는 여기서 쓰지 않음 — 13:53 아티팩트 결정은 15:57 구조 전환으로 대체.

---

## 4. 비공개 통로 (R-STRP-4)

Kyu 16:04: "test-portal 저장소 안에 폴더 ✗ · 새 비공개 저장소 · 설계심이 올리면서 오케 체크시간을 앞당기게."

### 4-A. 저장소 · 폴더 구조
- **생성**: Kyu 가 GitHub 에서 `CuriocityDevAi/curiocity-sim-channel`(private) · README 만 두고 시작.
- **폴더**:
  ```
  bubbles/<id>.json         — 말풍선 (version·step·targets·text·at)
  runs/<id>.json            — 자동 저장 경로(§3.9 v2)
  verdicts/<id>.json        — ✓/✕ 판정
  scenarios/<id>.json       — 자유 테스트 승인 후 저장
  proposals/<id>.json       — 오케 제안(브랜치·baseSha·요약)
  approvals/<id>.json       — Kyu 승인
  incidents/<ts>.md         — parity-break · CI 실패 기록(§2-B)
  screenshots/<runId>/*.png — Playwright 녹화(gitignore 임계치 초과면 release attach)
  ```
- **공개 relay 금지**: 말풍선·스크린샷은 여기에만 · `curiocity-relay`(공개) 에는 없음(보존 목록 CONTRACT v2 §9 · v2 §5 자동 스펙 D).

### 4-B. 설계심이 올리는 방식
- 셸에 `~/.sim/channel-token`(Kyu GitHub PAT · 저장소 contents:write) 저장(gitignore 당연).
- 셸 → `POST /__sim/channel/write { path, json | b64 }` → serve.mjs 가 `octokit.repos.createOrUpdateFileContents` 호출. 실패 시 로컬 `~/curiocity-live/sim-inbox/` 에 백업(보존 목록 14) → 재시도 큐.
- 커밋 메시지 포맷: `bubble: <id> · path=<pathId> · step=<n>` 등. 한 커밋당 한 파일(머지 충돌 회피).

### 4-C. 즉시 처리 (Kyu 16:04 "체크시간을 앞당기게")
**채택안(권장)**: **같은 Mac 로컬 큐 drop** (오케 판단 그대로).
- 셸이 채널에 push 하는 **같은 순간**(§4-B serve.mjs 내 코드), 로컬 `~/projects/curiocity-relay/queue/m0/sim-<ts>.md` 를 **생성**(1 파일 = 1 작업 = 1 bubble 또는 1 proposal 요청) · 러너는 `POLL_MS=30s` tick 에 `pickNext('m0')` 로 즉시 집음(`scripts/hub-runner-v8.8.mjs:1384`).
- 큐 파일 내용 = "채널의 어느 경로 파일을 봐라" + 요구 액션(`bubble-reply` · `generate-proposal` 등).
- **장점**: 상한 없음(러너 이미 도는 장치) · 지연 ≤30s · 외부 API 추가 없음 · 공개 relay 에는 **pointer 만** 남음(채널 경로 문자열 · 민감 payload 아님).
- **대안 비교**:
  - Claude Code routine API/GitHub 트리거: 새 클라우드 세션(비용) + 하루 상한. 러너 기동 중복 · 기각.
  - WebSocket push: 외부 의존 추가 · 셸 로컬 폴링이 충분 · 기각.
- **3줄 요약**: (1) 셸 push = 채널+큐 동시 drop. (2) 러너 30s tick 이 큐 집어 허브 세션 발부. (3) 허브가 채널 경로 파일 읽고 처리.

### 4-D. 공개 relay 와 분리
- 러너 폴더 쓰기 금지 유지(세션 시작 지침). 큐 drop 은 러너 스스로 하는 일 · 세션이 아니라 셸의 Node 코드가 하므로 세션 규율 위반 아님. 그러나 **큐 파일은 세션 바디·bubble 내용 포함 금지 · 포인터만**(path/action/id). payload 는 channel 에서 fetch.

---

## 5. 가짜 서버 정리 (R-STRP-7)

언제: §2-B 잡 1 이 **36 단언 전원 ✓** 를 R-STRP-2 완료 후 1주일 안정 통과하면.

어떻게:
1. `sim/apps/meros-pos-cd/server/**` 디렉토리 전체 `git rm -r`. 1683 줄 삭제.
2. `sim/core/build/serve.mjs:L305-L319` 의 `isFakeApi` 블록 제거 · proxy 로 교체(§6).
3. `sim/core/build/assemble.mjs` 가 server/ 디렉토리를 bundle 하던 부분 제거.

가짜 서버에만 있던 테스트:
- `sim/apps/meros-pos-cd/server/pos/__tests__/basic-flow.test.js` (33 assertion) → **정식 이전**: `apps/commerce-core/integration-tests/pos/basic-flow.spec.ts` 로 포팅 · 가짜가 흉내내던 것을 진짜로 돌림. 테스트 명세는 그대로 보존.
- `sim/apps/meros-pos-cd/server/cd/__tests__/routes.test.js` (7 경로) → 같은 디렉토리로 이전.
- 이전 후 `scripts/rename-register` 등으로 import 경로 교체.

**검증 순서**: 삭제 전에 (a) 36 verify 통과 1주 · (b) basic-flow·routes 테스트의 storeport-판 통과 · (c) `grep -rn "sim/apps/meros-pos-cd/server" sim/ scripts/` = 0 확인.

---

## 6. 회귀 금지 재확인

### 6-A. 보존 23 + verify 36 재확인 순서
설계심이 진짜 storeport 로 바뀐 뒤:
1. R-STRP-2 종료 시 `bash sim/verify/run.sh` → 36/36 ✓ 또는 D1/D2/D5/D12 자리에서 변동(§6-B).
2. R-STRP-7 종료 시 보존 23 (v2 §5 테이블) 전원 ✓.
3. 모든 R 라운드 공통 완료 조건: `pnpm --filter commerce-core typecheck` 에러 0 · `pnpm --filter commerce-core test` 신규 fail 0 · verify 36 · storeport e2e smoke 통과.

### 6-B. "가짜가 틀려서 바뀐 것" vs "회귀" 구분
plans/sim-sync-parity-20261201.md 의 🔴 9곳(D1~D12) 는 **가짜가 틀렸기 때문**. 진짜로 바꾸면:

| 변동 지점 | 가짜 기대값 | 진짜 기대값 | 구분 |
|---|---|---|---|
| D1 (markSnapshotPaid 범위) | `snapshot_state:'paid'` 만 | + `link_open_until` · `phone_deferred` · `receipt{earned,...}` | ✅ 가짜가 틀렸음 · 진짜 기대값으로 verify 수정 |
| D2 (link_open_until) | 없음 | 있음 (closing_time 기반) | ✅ 가짜가 틀렸음 |
| D4 (earn 머지) | 없음 | receipt.earned 머지 | ✅ 가짜가 틀렸음 |
| D5 (cd_occupant/payment_locked) | undefined | 값 있음 | ✅ 가짜가 틀렸음 |
| D6 (customer_flow_state flat) | 없음 | 있음 | ✅ 가짜가 틀렸음 |
| D7 (액션명 `phone_ok` vs `submit_phone`) | `phone_ok` | `submit_phone` | ✅ 가짜가 틀렸음 · 설계심 셸이 호출하는 액션명을 **진짜 셋**으로 변경 |
| D8 (confirm → earn 트리거) | 없음 | 있음 | ✅ 가짜가 틀렸음 |
| D10 (shouldAutoReleaseFinishedOccupant) | 없음 | 있음 | ✅ 가짜가 틀렸음 |
| D11/D12 (QRIS paid/tap) | 부분 | 완전 | ✅ 가짜가 틀렸음 |

**전부 "가짜가 틀려서 바뀐 것"**. 진짜 바뀜 유도 아님. 회귀는 0 건 기대.

만약 D7 처럼 **셸 코드가 가짜 액션명에 맞춰져 있던 것** 은 R-STRP-2 에서 셸 fetch 액션명 일괄 수정 · verify 36 중 C/E 그룹 셀렉터 필요 시 조정(v2 §5 보존 목록 "C/E — R7 셀렉터 수정" 과 동일 성격).

### 6-C. storeport e2e 영향
- storeport 수정 1 PR(§1-B) 은 env 꺼진 환경에서 `getNow()=new Date()` identical · migration 추가 없음 · 라우트 추가는 `/__sim/clock`(env 토글) 이므로 기존 테스트 영향 0. CI 가 평상 통과.

---

## 7. 라운드 쪼개기 (30~45분 · 겹침 없음)

| R | 제목 | 소유(ex: M3) | 건드릴 파일(한 파일 = 한 주인) | 선후 | 비고 |
|---|---|---|---|---|---|
| **R-STRP-1** | storeport 테스트 기동 스크립트 · 포트맵 등록 | M0 | `scripts/sim-boot-storeport.sh`(신규) · `scripts/sim-seed.ts`(신규 · helper 재사용) · `scripts/port-map.txt`(slot 9 append) | 선두 | storeport 쪽은 수정 없음(스크립트만). 1시간 내 콜드·핫 부팅 측정 |
| **R-STRP-2** | serve.mjs 를 proxy 로 교체 · 가짜 서버 라우팅 off · verify 36 재측정 | M3 | `sim/core/build/serve.mjs`(isFakeApi 블록 → http.proxy) · `sim/verify/baseline/snapshot-*.json`(기대값 갱신 · D1~D12 자리) | R-STRP-1 뒤 | 36 단언 중 ✓ 수 변동 기록. 셸 fetch 액션명 일괄 변경(D7). 이 라운드 끝에 "가짜 서버 유지, proxy 는 스위치 off" 로 롤백 가능 |
| **R-STRP-3** | storeport clock 주입 PR | M2 (storeport 트랙) | `apps/commerce-core/src/modules/register_session/service.ts`(+10줄 getNow) · `apps/commerce-core/src/clock/sim-clock.ts`(신규) · `apps/commerce-core/src/api/admin/__sim/clock/route.ts`(신규) · test: env 꺼진 환경 동치 1개 | R-STRP-2 와 병렬 가능(파일 안 겹침) | T0 가 착지 |
| **R-STRP-4** | 비공개 채널 생성(Kyu) · 셸 writer 구현 · 로컬 큐 drop | M0 | `sim/core/build/serve.mjs`(/__sim/channel/write 핸들러 추가) · `sim/core/channel/writer.mjs`(신규) | R-STRP-2 뒤 · Kyu 저장소 생성 선행 | PAT 보관은 Kyu Mac 로컬 (gitignore). writer 가 **채널+큐 동시 drop** |
| **R-STRP-5** | 제안 = 브랜치(스위치 ref · 다중 포트) | M0 | `sim/core/build/serve.mjs`(/__sim/switch-ref · 자식 프로세스 관리) · `sim-boot-storeport.sh`(--ref 플래그) | R-STRP-1 · R-STRP-2 · R-STRP-4 뒤 | 동시 3 제안 상한 하드코드. 누적 미리보기 브랜치는 후속 |
| **R-STRP-6** | parity gate(.github/workflows/sim-parity.yml) · baseline 녹화 | M0 | `.github/workflows/sim-parity.yml`(신규) · `sim/verify/baseline/**` · `scripts/sim-parity-check.sh`(신규) | R-STRP-5 뒤 | PR 머지 블록 활성화. R-STRP-2 변동 결과를 baseline 으로 고정 |
| **R-STRP-7** | 가짜 서버 삭제 · basic-flow/routes 테스트 이전 | M3 · M2 | `sim/apps/meros-pos-cd/server/**`(전체 삭제) · `apps/commerce-core/integration-tests/pos/basic-flow.spec.ts`(신규 이전) · `sim/core/build/serve.mjs`(isFakeApi 블록 제거) · `sim/core/build/assemble.mjs`(server bundle 제거) | R-STRP-6 안정 1주 후 | 1683 줄 제거 |

### 7-A. v2 R3~R7 (화면 작업) 재개 시점
`plans/sim-v2-20261201.md` R3(2레인 맵) · R4(판정) · R5(⏱·분기◇) · R6(제안 누적) · R7(종·안 가본 길·자동 저장) 은 **R-STRP-2 완료 뒤 여는 것 권장**. 이유:
- R3~R7 은 셸 UI 만 — 서버 선택과 무관(진짜/가짜 어느 쪽이든 셸 로직 동일).
- R-STRP-2 후 36 verify 가 진짜 서버 기준으로 안정화돼야 R3~R7 의 셸 변경이 "회귀 0" 을 측정할 수 있음.
- 병렬: R-STRP-3(storeport PR) 와 R3(2레인 맵) 은 파일 안 겹침 → 같은 날 가능.

**재개 순서**: R-STRP-2 ✓ → (R3 · R-STRP-3 · R-STRP-4 병렬) → R4 → R5 → R-STRP-5 → R6 → R-STRP-6 → R7 → R-STRP-7.

---

## 8. Kyu 확인 필요 항목 (최대 3개 · UX/범위만)

1. **storeport 콜드 부팅 2분 수용?** 설계심 켜고 2분 기다림. 아니면 (대안) Daemon 상시 기동 — Mac 백그라운드 메모리 400MB 상주. **권장: 콜드 2분** (상주 비용 회피).
2. **동시 제안 3개 상한 수용?** 메모리 1.2GB · 포트 8093~8095 소진. 늘리려면 다른 포트 할당 필요. **권장: 3개 상한**.
3. **비공개 채널 PAT 를 Kyu Mac 1곳에만 둘지?** 다른 Mac(태블릿·모바일)에서 설계심 접속 불가. **권장: Mac 1곳 전용** (설계심은 Mac 로컬 전제).

기술 선택(포트 번호 · DB 네이밍 · proxy 방식 · 큐 drop 포맷)은 권장안 채택 · Kyu 확인 불필요.

---

## 9. 변경 요약
- 신규 파일 2: `plans/sim-real-storeport-20261201.md`(이 문서) · `m0/M0-1201-E-report.md`.
- 코드 수정: **없음**(이번 라운드 계획서).
- 후속 라운드에서 건드릴 예상 파일 = R-STRP-1~7 테이블(§7) 참조.

## 10. 보존 요소 (이 라운드)
- 포트 8095(설계심 셸) · 8081/8082 금지 · 러너 재시작 금지 · sim/verify/** 건드리지 말 것(M1-1201-G 진행 중) · 러너 폴더 쓰기 금지 · 임시 파일 커밋 금지.

# curiocity-relay

**목적**: CurioCity 오케스트레이터 ↔ 각 허브 (K0 test-portal 소스 UI · **K1 test-portal 배관** · T0 todoboss · N0 grownest · M0 storeport) 리포트 게시판. 챗 게시 대체 · 완료/상태 텍스트만.

**개통**: K0-0806-A · 2026-08-06
**K1 배관 편입**: K1-0914-A · 2026-09-14 (`checks/` 규약 신설 · schema_version 2)

---

## [철칙]

1. **소스코드·diff 금지** — 리포트/상태 텍스트만 (코드는 각 허브 리포 PR 에)
2. **비밀정보 금지** — 키·토큰·내부 URL·고객/개인 데이터
3. **간결** — 허브당 최신 리포트 1 개만 유지

---

## Claims (M2-1105-N · 감시 신호 ⑦)

```bash
# 시작·막힘·완료 시 1줄 — status/claims/<ID>.json + hubs.json rebuild + push
node scripts/claim.mjs <ID> <started|blocked|done> [note...]
# 예: node scripts/claim.mjs M2-1105-N started "accent guard + maestro"
# ID 접두사 (M2-...) → 허브 자동 매핑 (m2) · hubs.json 에 current_round/state 반영.
```

---

## [청소]

1. **push 시 자기 허브 폴더의 기존 파일을 같은 커밋에서 삭제** (허브당 리포트 1 개 유지)
2. **매일 첫 조작 터미널이 orphan reset 로 히스토리 초기화**:
   ```bash
   git checkout --orphan tmp
   git add -A
   git commit -m "orphan reset · YYYY-MM-DD"
   git branch -M main
   git push -f
   ```
3. **조작은 항상 새 clone 에서** (로컬 보관 금지 · 매번 `rm -rf` 후 새 `git clone`)

---

## tower 감시 대시보드 (M3-1123-E · 구 ci-watch)

`scripts/tower.mjs` 는 허브 진행·CI·러너 상태를 30초마다 갱신하는 터미널 대시보드입니다. 러너 상태 · 대기열 · 클라우드 사용 · 실행 로그를 한 화면에 표시합니다.

cmux 분할 창에서 다음 명령으로 띄웁니다:

```bash
node ~/projects/curiocity-relay/scripts/tower.mjs
# 옛 이름도 그대로 동작 (안내 1줄 출력 후 tower 실행)
node ~/projects/curiocity-relay/scripts/ci-watch.mjs
```

종료는 `Ctrl+C`. 색상 기준: 정상 기본 · 30분 이상 지연 노랑 · 45분 이상 멈춤 의심 빨강.

---

## tower 「요구」 구역 운용 가이드 (M0-1202-I · R7)

tower 화면 맨 위에 「요구」 구역이 표시됩니다. 오케가 등록한 요구사항과 처리 현황을 보여 줍니다.

### 머리줄 읽는 법

```
─ 요구 (43건 · 미완 41 · 미발부 32 · 보류 3 · 🔴 8) · 원장 a7dbd4f · 12초 전 ─
  최근 변경: R025 P1→P0 · "ci-watch 화면 완성 선착지" · 15:57
```

| 요소 | 뜻 |
|---|---|
| `43건` | `ledger/reqs.jsonl` 에 등록된 요구 총수 |
| `미완 41` | 완료·대체됨이 아닌 활성 요구 수 |
| `미발부 32` | 큐(`queue/<hub>/R###.md`)에 아직 없는 요구 수 |
| `보류 3` | `state_manual='보류'` 인 요구 수 |
| `🔴 8` | remention 이벤트 총수 (Kyu 가 재언급한 횟수) |
| `원장 a7dbd4f` | `ledger/reqs.jsonl` 최신 커밋 SHA 앞 7자 |
| `12초 전` | 그 커밋이 얼마나 전인지 (60초 초과 → 회색, 300초 초과 → 노랑 ⚠) |

### 목록 줄 읽는 법

```
  R001 P0 🔴🔴  설계심   자유 테스트 / 시나리오 …  12-01  미발부 1.4일  결과  ⚠nudged·still
```

| 요소 | 뜻 |
|---|---|
| `R001` | 요구 고유 ID |
| `P0` | 우선순위 (P0 가장 높음 · P3 가장 낮음) |
| `🔴🔴` | Kyu 재언급 횟수 (최대 3개 · 그 이상은 `🔴×N`) |
| `설계심` 등 | 분류: 설계심 · POS · 손님화면 · storeport · Admin · 러너·CI · 방법론 · 기타 |
| `12-01` | 최초 요청 날짜 (월-일) |
| **상태 색** | 미발부 **빨강** · 보류 회색 · 발부/실기 **파랑** · 완료 회색체크 |
| `1.4일` | 발부 없이 경과한 일수 (1일 초과 시 빨강) |
| `결과` | 대기 사유 코드 (wait_reason.code) |
| `⚠nudged·still` | 모순 경보 — §2 모순 코드표 참조 |

### 단축키

| 키 | 동작 |
|---|---|
| `l` | 기본 8줄 ↔ 전체 목록 토글 |
| `/` | 제목·ID 검색 (`Esc` 로 복귀) |
| `f` | 분류 필터 순환 (설계심 → POS → … → 전체) |
| `d` | 커서 요구의 상세 모달 열기/닫기 |
| `↑` / `↓` 또는 `j` / `k` | 커서 이동 |
| `r` | 전체 즉시 새로고침 (fetch 가드 해제 · **< 1초** 반영) |

### 숫자 출처 (데이터 실존 원칙)

모든 숫자는 로컬 파일에서 직접 계산합니다. 추론·예측 없음.

| 숫자 | 출처 파일 · 함수 |
|---|---|
| 건수 · 미완 · 미발부 · 보류 | `ledger/reqs.jsonl` → `computeHeadCounts()` |
| 🔴 remention 횟수 | `ledger/reqs-events.jsonl` type=remention 집계 (reqs.jsonl `redot_count` 필드에 머터리얼라이즈) |
| 원장 SHA · N초 전 | `git log -1 -- ledger/reqs.jsonl` → `gitLastCommit()` |
| 발부 여부 | `queue/<hub>/R###.md` 파일 존재 → `scanIssuedIds()` |
| 미발부 경과일 | `now - asked_at` (asked_at = 오케 승인 시각) |

### 반영 속도

오케가 `ledger/reqs.jsonl` 을 수정·push 하면 tower 화면에 반영되기까지:

- **정상 경로** (러너 가동 중): 러너 sync(≤5s) + tower 틱(3s) = **≤8s**
- **최악 경로** (러너 미동작): `FETCH_INTERVAL_MS = 30s` + 틱(3s) = **≤33s**
- **`r` 키 누를 때**: `resetFetchGuard()` + 즉시 틱 → **< 1s**

실측 증거: `ledger/ci-watch-reqs-latency-20261203.md`

---

## 설계심 재생 체크 붙이기 (M1-1219-W · U7)

승인한 길을 PR 커밋으로 다시 걷는 체크를 앱 리포에 붙인다. 앱 리포의 `.github/workflows/sim-replay.yml`:

```yaml
on: pull_request
permissions:
  contents: read
jobs:
  sim-replay:
    uses: CuriocityDevAi/curiocity-relay/.github/workflows/sim-replay-reusable.yml@main
    with: { app: <어댑터 id>, lane: <이 리포의 레인 id>, channel_dir: <이 리포의 정답지 폴더> }
```

| 입력 | 뜻 |
|---|---|
| `app` (필수) | relay `sim/apps/<id>` |
| `channel_dir` (필수) | 부른 리포 안의 정답지 폴더. 그 아래 `paths/<어댑터>/<길>/` |
| `lane` | 이 PR 의 커밋으로 걸을 레인. 비우면 `shas` 만 쓴다 |
| `shas` | 다른 레인의 커밋 `<레인>=<40자 sha>`. 빈칸 · 쉼표 · 줄바꿈으로 여러 개. 못 읽는 꼴 · 모르는 레인 · 같은 레인 두 번 = 빨강. 안 적은 레인 = 설정의 기본 가지 |
| `paths` | 이 길만 (쉼표) |
| `relay_ref` | 어느 relay 로 걷나 (기본 = relay 기본 가지) |
| `allow_not_run` | `true` = 환경 오류(커밋을 못 받음 포함) · 지키는 길 0개는 경고만, 출력은 `not-run`. 빨강 · 틀린 입력은 언제나 막는다 |

- **출력**: `result`(`green` · `red` · `not-run`) · `code`(0 초록 · 1 빨강 · 2 환경 오류 · 4 지키는 길 0개). 입력이 틀려 멈추면 둘 다 빈다. 길별 표는 실행 요약, 스샷 · 로그는 아티팩트(7일).
- **권한**: `contents: read` 하나. 따로 넣을 비밀 값은 없다. 부른 리포는 비공개여도 되지만, **다른 레인의 리포는 공개여야 한다.**
- **어댑터 조건**: `sim.config.json` 에 `build_sources` · `replay` · `paths`(1개 이상), `manifest.json` 에 `boot.steps`. GitHub ubuntu 기계에서 떠야 한다(Mac 러너 · Postgres 준비는 아직 없음).
- 정답지는 채널 저장소에서 자동으로 읽지 않는다. 승인한 길 폴더를 앱 리포에 담아 둔다.
- 견본 = `sim/apps/toy-replay` · `.github/workflows/sim-replay-toy.yml`. 정답지 다시 녹화 = `node examples/sim-sample-bulb/record-replay.mjs`.
- 손으로: `bash scripts/sim-replay.sh --app <어댑터> --sha <레인>=<sha> [--sha <레인>=<sha>]`

## 폴더 구조

```
curiocity-relay/
├─ README.md          (이 파일 · 철칙 · 청소 · checks · events · prompts 규약)
├─ index.json         (build-index.mjs 자동 생성 · schema_version 3)
├─ n0/                (N0 · grownest 허브 · 리포트)
├─ t0/                (T0 · todoboss 허브 · 리포트)
├─ m0/                (M0 · storeport 허브 · 리포트)
├─ k0/                (K0 · test-portal 소스 UI 허브 · 리포트)
├─ k1/                (K1 · test-portal 배관 허브 · 리포트 · K1-0914-A 재정의)
├─ k2/                (K2 · 테스트 체계 허브 · 리포트 · K2-0914-A 신설)
├─ prompts/           (오케 프롬프트 큐 · req_ids 필수 · K1-0916-B 정본)
├─ checks/            (Kyu 실기 항목 파일 · K1-0914-A 신설)
├─ status/            (허브 상태판 · hubs.json · K1-0915-D 신설)
├─ events/            (K1-0916-B 신설 · <hub>/<YYYY-MM-DD>.ndjson · 세션 관측 이벤트)
├─ ledger/            (오케 원장 · requirements.yaml + open-requirements.md)
└─ scripts/           (build-index.mjs · index.json 생성)
```

---

## [prompts 규약] (K1-0916-B 정본 · 2026-09-16)

**목적**: 오케 프롬프트 큐. 각 프롬프트 파일 = 라운드 발부 대상 정본.

**파일 경로**: `prompts/<hub>/<ROUND-ID>.md` (예: `prompts/k0/K0-0916-E.md`)

**frontmatter (필수)**:
```yaml
---
id: <ROUND-ID>              # 예: K0-0916-E
hub: <hub>                  # 예: k0 · k1 · k2
issued_at: <ISO 8601>       # 예: 2026-09-16T00:00:00Z
status: pending             # pending | dispatched | landed
req_ids:                    # ★ 필수 · 발부 대상 R-id 배열 · 부재 = warnings 편입
  - R002
  - R013
---

## 요지
<한 문장 요약>
```

**규범**:
- `req_ids` = **반드시 편입** (K1-0916-B 정본 · Kyu 회신 Q5). 부재 시 build-index 안 `warnings[]` 편입.
- R-id 는 `ledger/requirements.yaml` 안 정의된 R-id 만 참조. 원장 부재 R-id 는 mismatch 대상.
- 소비 = 각 허브 데몬 (kyu-bridge session-events-watcher) 이 세션 안 tool_use 로 감지 → events 로 기록.

---

## [events 규약] (K1-0916-B 신설 · 2026-09-16)

**목적**: 요구 트레이스 이벤트 소스 (터미널 자기 보고 의존 없이 관측). Kyu 원문 R002 정본.

**파일 경로**: `events/<hub>/<YYYY-MM-DD>.ndjson` (매일 자정 UTC 회전 · D3 정본)

**line 스키마** (NDJSON · 각 line JSON):
```json
{"ts":"2026-09-16T07:02:51Z","hub":"k1","type":"read","target":"/abs/path or URL","session":"<jsonl-basename-uuid>","req_ids":["R002"]}
```

**type 8종** (Kyu K1-0916-C Q1):
- `read` = 원장/EPIC-STATE/tracking/state 읽기
- `reconcile` = /docs/tracking/* · /docs/state/* 편집 (재정합)
- `dispatch` = 프롬프트 투입 (ops/dispatch/inbox/**)
- `report-push` = relay `<hub>/*-report.md` push
- `inquiry-push` = relay `<hub>/*-inquiry.md` push
- `priority` = 원장 우선순위 변경 (ledger/requirements.yaml 편집)
- `consume` = 발부된 R-id 구현 착수
- `mismatch` = 리포트 주장 vs 세션 관측 불일치 (build-index 파생)

**소비**: `scripts/build-index.mjs` → `index.json.events[]` (최근 30일). `index.json.requirements[].trace5` 파생.

---

## [feature-map 링크] (K0-0916-G · 2026-09-16)

**정본 규약**: `docs/feature-map-convention.md` (오케 · 이 리포 상주). K0 test-portal 초판 소비 = `docs/feature-map.yaml` + `scripts/feature-map-check.mjs` + CI + FeatureMap.svelte 지도 탭.

---

## [requirements yaml 필드 규약] (K0-0916-E-BA 신설 · 2026-09-16)

**목적**: K0 흐름판 (docs/spec/k0.md § K0-BA-8) 소비 정본. `index.json.requirements[]` 필드 스키마.

**신설 필드** (Kyu 원문 K0-0916-E · v3 와이어프레임 정본):
- **`size`**: `S` | `M` | `L` | `Epic` — 카드 크기 배지 (K0-BA-4 정합).
- **`next`**: boolean — 대기 열 맨 위 점선 카드 (다음 발부 예정 · 허브 당 최대 1건).
- **`conflict_with`**: string[] — 상충 R-id 배열 · 점선 빨강 + [삭제]/[유지] 버튼 노출.
- **`blocked_by`**: `'kyu'` | string — 파란 태그 "Kyu 결정이 막고 있음" (kyu 값) or 다른 R-id.

**기존 필드** (K0-BA-8 참조): id · hub · column · title · priority · age_days · repeat_count · issue_id · landed_pr · gate_result · drill_pass · drill_total · drill_defer_count · my_turn · needs_decision · merged · version_deployed.

**소비**: `src/lib/ui/flow-data.ts` `FlowRequirement` 인터페이스 정본 · K1 build-index.mjs 집계 시 이 스키마 준수.

---

## [checks 규약] (K1-0914-A 신설 · 2026-09-14)

**목적**: 각 라운드마다 Kyu 가 실 브라우저·기기에서 확인해야 할 항목 (`items[]`) 을 정본 게시. **판정 상태 원장 아님** (상태는 test-portal D1 `case_state` 정본 · GitHub Checks API `kyu-gate` 도장 별건).

**파일 경로**: `checks/<hub>/<ROUND-ID>.md` (예: `checks/k0/K0-0914-AU.md`, `checks/k1/K1-0914-A.md`)

**frontmatter (필수)**:
```yaml
---
id: <ROUND-ID>              # 예: K0-0914-AU · K1-0914-A
hub: <hub>                  # 예: k0 · k1 · n0 · t0 · m0
pr: <full github pr url>    # 예: https://github.com/CuriocityDevAi/test-portal/pull/92
issued_at: <ISO 8601>       # 예: 2026-09-14T12:00:00Z
author: <name>              # 예: orchestrator · k1 · kyu
items:
  - '{"device":"phone","title":"...","ok":"이러면 ✓","ng":"이러면 ✗","est_min":1}'
  - '{"device":"desktop","title":"...","ok":"...","ng":"...","est_min":2,"deep_link":"https://..."}'
---

## 요지
<한 문장 요약>
```

**items[] 각 원소 = JSON 문자열** · 아래 필드 (K0-AU 정본):

| 필드 | 타입 | 필수 | 설명 |
| --- | --- | --- | --- |
| `device` | `phone` \| `tablet` \| `desktop` \| `expo` \| `any` | ✓ | 실기 기기 종류 |
| `title` | string | ✓ | 확인 항목 제목 (사람 말) |
| `ok` | string | ✓ | 통과 조건 ("이러면 ✓") |
| `ng` | string | ✓ | 실패 조건 ("이러면 ✗") |
| `est_min` | number | ✓ | 예상 소요 분 |
| `deep_link` | string \| null | ✗ | 실기 진입 URL (있으면) |
| `auto` | `machine` \| `human` | ✗ | **K2-0916-A 신설** · 자동 회귀 대상 여부 (미지정 = K2 분류기 제안) |
| `assertion_id` | string | ✗ | **K2-0916-A 신설** · machine 항목의 어설션 파일명 (`assertions/<repo>/<assertion_id>.mjs`) |
| `req_id` | string[] | ✗ | **K2-0915-B 신설** · 요구사항 매핑 (traceability.md § 1) |

**규범**:
- **상태 전이 없음** (파일 자체 = 항목 목록 만 · 통과/실패 상태는 D1 case_state).
- **relay checks vs GitHub Checks API**: relay checks = **Kyu 실기 항목 목록** · GitHub Checks API = **kyu-gate 도장** (판정 · P3 정본). 정본 분리.
- 파서: `scripts/build-index.mjs` · `collectChecks()` · `index.json.checks[]` 로 집계 (schema_version 2 · v1 호환).
- 실기 후 판정 회수 = test-portal 상세 화면 (D1 case_state · POST `/api/case-state`).

**K2-0916-A · auto-from-checks 규약** (`test-portal/docs/testing/auto-from-checks.md` 정본):
- **`auto: machine`** = 숫자·문구·행수·DOM 판정 가능 → **`assertion_id` + 어설션 파일 필수** (전환 파이프라인).
- **`auto: human`** = 소리·감각·디자인 (영원히 사람) → assertion_id 없음.
- **미지정** = K2 분류기가 제안 (`test-portal/tools/regression-runner/bin/classify-checks --relay-root <path>`).
- **강제화 로드맵**: K2-0916-A (옵셔널) → K2-0916-B (auto 필수) → K2-0917 (machine 어설션 필수) → K2-0918 (coverage < 70% CI fail).

**예시** (K2-0916-A 이후 정본):

```yaml
items:
  - '{"device":"phone","title":"홈 파란 카드 있다","ok":"카드 보임","ng":"카드 없음","est_min":1,"auto":"machine","assertion_id":"aw-1-home-blue-card","req_id":["K100"]}'
  - '{"device":"phone","title":"착지 소리 딩 한번","ok":"딩 들림","ng":"소리 없음","est_min":1,"auto":"human"}'
```

---

## 조작 예시 (K0 리포트 push)

```bash
rm -rf /tmp/curiocity-relay
git clone https://github.com/CuriocityDevAi/curiocity-relay.git /tmp/curiocity-relay
cd /tmp/curiocity-relay

# (매일 첫 조작이면 orphan reset — 위 [청소] § 2 참조)

# 자기 허브 폴더 (k0/) 기존 파일 삭제
rm -f k0/*.md

# 리포트 신설
cat > k0/K0-XXXX-Y-report.md <<'EOF'
# K0-XXXX-Y · 제목
...
EOF

# commit + push
git add k0/
git commit -m "k0: K0-XXXX-Y 리포트"
git push

# 조작 후 로컬 clone 삭제
cd ~ && rm -rf /tmp/curiocity-relay
```

---

## 사본 정합

- 각 허브 리포에 규약 사본 존재 가능 (K0 = `docs/relay-conventions.md`)
- **이 README 가 정본** · 사본 갱신은 이 파일 갱신 후 각 허브 리포 PR

---

*K0-0806-A · 2026-08-06 · 개통*

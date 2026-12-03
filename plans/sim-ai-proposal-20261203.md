# sim-ai-proposal-20261203 — "AI 가 진짜 코드로 제안" 계획서 (R-β)

**원장 대사**: R022(P1 · "제안 = 진짜 코드 브랜치") · decision-sim-platform-vision-20261202(고리 4단) · plans/sim-platform-20261201.md §5.3 R-β3 · Kyu 23:09 "추천대로 11~14"

**스코프**: 계획서 1개 · 코드 0줄 · Kyu 아침 승인용.

**건드릴 파일**: 본 파일만 (`plans/sim-ai-proposal-20261203.md`).

**선후**: M-α(R-α3·A4 코어 청소) → V-2/V-3~V-7(설계심 v2) → **본 계획 R-β3** (순서 결정 20261202 §4).

---

## 1. 현재 대사표 — 지금 무엇이 어디까지 돌아가는가

Kyu 가 말풍선을 쏘고 → "제안" 이 뜨는 지금의 경로를 **파일:줄** 로 짚는다. 결론: **"제안" 이 진짜 코드 브랜치가 아니다**. 설계심 안에서 돌아가는 오버레이 패치다.

### 1.1 말풍선 쓰기

| 단 | 코드 | 지금 하는 일 |
|---|---|---|
| 1. 선택(Shift+클릭) · 말풍선 draft | `sim/core/shell/app.js:457` 블록 (POST /sim/inbox 조립), `app.js:512 saveBubble()` | 셸 메모리에 `state.bubbles.push({id,…})`. `__shell_bubbles__` localStorage 보조. |
| 2. 전송 = POST `/sim/inbox` | `app.js` 전송부 (~line 457~500) | 서버(지금은 러너 M0 dev 셸)가 받아 **채널 저장소**에 `BB-YYYYMMDD-HHMM-xxxx.json` 1건 커밋·push. |
| 3. 채널 어댑터 | `sim/core/store/channel.mjs:81 saveBubble()` | `~/projects/curiocity-sim-channel` 로컬 clone → `bubbles/<id>.json` → `git add/commit/push`. 직렬 큐로 동시성 차단. 122줄. |
| 4. 저장소 도착 | 원격 `CuriocityDevAi/curiocity-sim-channel` · `bubbles/` | 말풍선 1건 = 파일 1개 (기록만, 처리 미연결). |

### 1.2 현재 "제안" 의 정체 — **가짜 브랜치**

| 단 | 코드/파일 | 지금 하는 일 |
|---|---|---|
| A. 제안 목록 노출 | `app.js:9` 주석 "`GET /sim/proposals?app=<id>`", `app.js:295 state.proposals = cfg.proposals ?? []` | 매니페스트 또는 셸 설정으로 정적 배열 주입. |
| B. 제안 1건 포맷 | `sim/apps/meros-pos-cd/proposals/P-1130-1718.json` | `{id, name, builds:{pos, cd}, sourceDist:{…}, serverPatch:"routes-overlay.js", serverOverlay:true}`. **진짜 brand 변경이 아니라 패치 지시서**. |
| C. 서버 패치 | `proposals/P-1130-1718/server/routes-overlay.js` (100줄), `phone-timeouts.js` | 셸이 띄우는 proxy 가 런타임에 오버레이 적용 — **메인 코드와 별도 코딩**. |
| D. 모델 패치 | `proposals/_patches/P-1130-1718-v1.patch.json` | state machine 판정 변경 JSON Pointer. machine.js 는 미수정(승인 전). |
| E. 셸 비교 UI | `app.js:706 propCount`, `app.js:736 btn-prop`, `app.js:755 state.propVer`, `app.js:849~854 popover.props`, `app.js:1049 targetProp` | 제안 ▾ 드롭다운(버전1·버전2·…) · 선택하면 overlay 세팅만 교체. **브랜치 switch 아님**. |

### 1.3 오케 ↔ 허브 ↔ 러너

| 단 | 코드/위치 | 지금 하는 일 |
|---|---|---|
| F. 사람이 큐 1건 | `queue/<hub>/<ID>.md` (예: 이 파일을 생성한 `queue/m0/M0-1202-H.md`) | REQ/REPORT/ 대사 나열. 사람 손 or 오케. |
| G. 러너 pickup | `scripts/hub-runner-v8.8.mjs` (claim · claude-code spawn · heartbeat · report push) | `~/projects/curiocity-relay` (상시 main 체크아웃) 에서 claim · 워크트리 생성 · claude-code 실행 · `reports/<hub>/<ID>/report.md` push. |
| H. 러너가 만드는 워크트리 | `~/projects/<repo>-wts/<ID>` (relay) · 또는 라운드별 storeport 워크트리 | 포트-트리 규약 `scripts/port-map.txt`. |
| I. PR 열기 | claude-code 세션이 직접 (`gh pr create`) · T0 착지(§11) 전 | **지금은 라운드마다 수작업 · 자동 아님**. `docs/<branch>` PR 1건씩. |
| J. 승인·머지 | 셸에서 "Kyu 승인" 표시 → PR 에 **"Kyu 승인" 라벨** → R0 리뷰 + CI 초록 → 오케 머지. | 승인 ≠ 즉시 머지. **R017 회귀 대본화는 R-β6**. |

### 1.4 요약 — 지금 **빠진 3가지**

1. **말풍선 ↔ 요구표 ↔ 코드 브랜치 연결 사슬**: `reqs.jsonl` R-id 와 `bubbles/BB-*.json` 과 `curiocity-sim-channel/branches/B-*/` 가 서로 포인터로 묶여 있지 않다(현재는 R-id 는 사람이 손으로 채움, bubble.id 는 셸 로컬).
2. **진짜 브랜치 생성**: 제안 = proposals/P-*/*.json + overlay 코드(§7.2 폐기 대상). storeport 리포에 **AI 가 만든 브랜치** 가 서지 않는다.
3. **셸이 그 브랜치를 띄우기**: 셸은 `proposals.builds.pos/cd` 의 **빌드된 HTML 경로** 를 iframe 으로 바꿔 끼울 뿐. 백엔드·DB·시드가 포함된 "전체 앱 버전" 을 올려 비교하지 못한다.

---

## 2. 목표 흐름 설계 (R-β3 · 헌장 A4·A5 엄수)

### 2.1 한 줄 요약

> **말풍선 1건 = 요구 1건 = 브랜치 1개 = 눌러 볼 수 있는 앱 1버전**. 승인 = PR merge + 그 눌러본 경로가 그대로 Playwright 회귀 대본으로 저장(R017 묶음).

### 2.2 데이터 사슬 (추적 가능한 6단)

```
설계심 선택(Shift+click)
   └─ bubble: BB-YYYYMMDD-HHMM-xxxx  ──→  curiocity-sim-channel/bubbles/BB-*.json
                                              │ {sel[], screen, text, path_id, step_id, req_id?}
                                              ▼
                                        reqs.jsonl R<nnn> (또는 신규 생성)
                                              │ bubble_ids: ["BB-…"]
                                              ▼
                                   허브(오케) 큐: queue/m0/M0-<YYMMDD>-<X>.md
                                              │ 대사 R022/A12 템플릿 + REQ + REPORT
                                              ▼
                                       러너 → claude-code 세션
                                              │ storeport repo 에 branch `proposal/BB-…` 체크아웃 + 코딩
                                              ▼
                                       PR #n (storeport 리포)
                                              │ 라벨 `ai-proposal` · body 에 bubble/req 포인터
                                              ▼
                                  셸이 그 브랜치를 띄움(§2.3)
                                              │ Kyu 가 눌러봄 → 승인 or 재요구
                                              ▼
                        승인 → PR "Kyu 승인" 라벨 → R0 리뷰 + CI 초록 → 오케 머지 + Playwright 대본 export(R017)
```

파일에 넣을 포인터 규약:
- `bubbles/BB-*.json` 에 `req_id`, `proposed_branch`(머지 전엔 null → 러너가 PR 열면 채움), `proposed_pr` 필드 추가.
- storeport PR body 첫 줄: `bubble: BB-…  req: R<nnn>  (sim-ai-proposal)`.
- reqs.jsonl 의 요구는 `bubble_ids` 배열에 BB-id 를 누적(기존 필드 재사용).

### 2.3 셸이 브랜치를 띄우는 2가지 길 — 코어는 앱 이름 모름(A4)

매니페스트(§4 flow/manifest schema) 에 블록 추가:
```yaml
proposal_run:
  mode: worktree                         # worktree | overlay(폐기) | preview_url(채택 ✕)
  base_cmd: 'scripts/sim-boot.sh ${manifest}'   # 지금 있는 기동기
  branch_env: SIM_BRANCH                        # claude-code 가 설정하는 ref
  port_env: SIM_PORTS                           # port-map.txt 범위 할당
  max_live: 3                                   # 띄워 보는 중 상한 (§5.1 · 메인 미포함)
  data_source: '${data_source}'                 # 상동 블록 재사용 (공통)
  ttl_hours: 24
```

> **P-8 반영 (M0-1203-C)**: `max_live: 2` (Kyu 단순안 — 켜 두는 서버 = 보는 제안 1개 + 메인, 나머지 재움) · 샘플 등록 `specs/sim/samples/proposal-run.sample.json` · 스키마 필드 확인 `plans/sim-platform-v1-20261203.md` §2.2 와 칸 이름 일치.

세 가지 모드:

| 모드 | 설명 | 장점 | 단점 |
|---|---|---|---|
| **worktree** (**권장**) | 러너가 `git worktree add ~/projects/storeport-wts/<BB> proposal/BB-*` → `scripts/sim-boot.sh` 를 그 디렉토리에서 기동 → 셸이 그 포트로 iframe 치환 | 진짜 코드. 백엔드·DB·시드 포함. 2~3 병렬 가능 | 집 iMac 러너 포트/빌드 자원 소모. 캐시 효과 중요 |
| overlay | 지금 방식 (routes-overlay.js). **E2 위반 · §7.2 폐기** | 즉시 바꿈 | 이중 코딩, 진짜 아님 |
| preview_url | 클라우드 preview 배포 URL 을 셸이 iframe | 러너 무부담 | Kyu 11-26 결정(CI 클라우드 사용 0) 과 어긋남. **채택 ✕** |

**worktree 1택**. 아래 모든 라운드가 이 모드 기준.

### 2.4 비교 UI 의 재정의 (`app.js` 제안 ▾ 블록)

- `state.proposals[]` 의 원소 형식 교체: `{id, branch, ports:{pos:XXXX, cd:YYYY, api:ZZZZ}, bubble, req, built_at, pr_url, status}`.
- 선택 시 overlay 세팅 교체 → **iframe src 를 새 포트로 교체**. 셸 자체는 재기동 ✕(§4 A6).
- "버전 A(main) vs 버전 B(proposal)" 나란히 2분할: 기존 1-레인 iframe 틀에 2 번째 iframe 끼움. 코어 shell 범위 내 — 앱 이름 안 알음.

### 2.5 승인 = 자동 회귀 대본(R017 연결, 본 계획 범위 밖 · 포인터만)

Kyu 가 "이 버전 좋다" (셸 승인 버튼) → PR 에 **"Kyu 승인" 라벨** 자동 추가 → R0 리뷰 + CI 초록 → 오케 머지. 머지와 함께 `approvals/BB-*.json` 에 `playwright_trace` 포인터(셸이 브랜치 모드로 돈 조작 로그) 기록 → R017 라운드가 이것을 받아 `.spec.ts` 로 export. 본 계획서 R-β3 는 **포인터 자리만** 잡고, 실제 대본화는 R-β6 (I4·I5) 로 넘김.

---

## 3. 기술 위험 · 권장

| 위험 | 영향 | 권장 |
|---|---|---|
| **브랜치 전환 시 백엔드 재빌드(10~60초)** | Kyu 가 비교할 때마다 대기 | worktree 모드 유지 + **각 proposal 워크트리를 "계속 켜 둠"** (TTL 24h · GC). 셸은 포트만 교체 → 재빌드 0. |
| **디스크·메모리 — 동시 worktree 자원** | 집 iMac(16 GB) 자원 bottleneck | **상한 분리 (§5.1)**. 만드는 중: 3개 허용(설계심 자원 미소모). 띄워 보는 중: 동시 3 초과 시 가장 오래 안 본 것 재움(데이터 보존). proposal 1 worktree ≈ Node 프로세스 300 MB · DB 임시 스키마 50 MB → 3개 동시 ≈ 1 GB 추가. 재우기 기준: 클릭 없이 10분 → sleep. 매니페스트 `proposal_run.max_live = 3`. |
| **포트 충돌** | 러너 다른 트랙 라운드와 겹침 | `scripts/port-map.txt` 에 "proposals" 블록 별도 범위 신설 (예: 8800~8899). worktree 하나당 pos/cd/api 3포트 × 최대 3개 동시 = 9포트 블록. |
| **DB 격리** | 두 브랜치가 같은 DB 쓰면 데이터 오염 | proposal 기동 시 `data_source.strategy=copy-dev-db` → 임시 스키마(`sim_<BB>`) 생성 · 최대 3개(`sim_<BB1~3>`) · GC(재울 때 drop 유예 · 깰 때 재사용). 매니페스트 선언 (헌장 A3). |
| **빌드 결과 캐시 미스** | Vite 매번 컴파일 | worktree 별 `node_modules` symlink + Vite cache dir 고정. 첫 빌드만 느림(≤60s), 그 후 HMR. |
| **AI 가 main 에 직접 push** | 사고 | 러너 토큰 범위 제한 유지. claude-code 가 `proposal/BB-*` 브랜치에서만 push. R0 리뷰 + CI 초록 → 오케 머지. |
| **같은 BB 에 재요구(고치기) 반복** | branch 이름 중복 | `proposal/BB-*-v2/-v3` 로 접미사. 셸 ▾ 드롭다운은 같은 BB 묶어 표시(=> v2.1 효과 · 헌장 I3). |
| **AI 가 범위 밖 파일을 만짐** | 승인 후 회귀 | 러너 지시서에 "건드릴 파일" 리스트 강제(지금 queue/m0/*.md 규약 재사용). PR CI 가 리스트 밖 파일 변경 감지 시 블록. |
| **Kyu 가 "비교" 중 선택을 바꿈 — 포트가 꼬임** | UX 혼선 | 포트 매핑은 셸 state 에만. 전환 무상태. `?pid=BB-…` URL 파라미터로 재입장도 가능. |

---

## 4. 라운드 분할 (R-β3 쪼개기 · 각 30~45분 · 파일 주인 1명)

M-α(R-α3) 과 V-2~V-7 뒤에 수행. 전제: 코어 A4 ✓, sim-boot.sh 일반화 ✓, channel.mjs 가동 ✓, reqs.jsonl 운영 중.

| # | 허브 | 범위 (30~45분) | 건드릴 파일 (교집합 금지) | 기계 판정 | Kyu 실기 1줄 |
|---|---|---|---|---|---|
| **β3-a** | M0 | 매니페스트 스키마 확장 — `proposal_run` 블록 (worktree/overlay/preview_url · max_live · data_source 재사용 · port env) | `specs/sim/manifest.schema.json` · `plans/sim-ai-proposal-20261203.md`(실행 상태 ✓로 갱신) | `pnpm run sim:schema` 통과 · AJV 샘플 2개(worktree·overlay) 통과 | ⬜ docs-only |
| **β3-b** | M1 | 셸 데이터 모델 — `state.proposals[]` 원소 교체 + 포인터 필드 추가 · 기존 overlay 모드 fallback 1회 유지(경고) | `sim/core/shell/app.js`(모델 블록) · `sim/core/shell/__tests__/proposals-shape.spec.js`(신규) | shape 테스트 ✓ · lint ✓ | ⬜ (UI 변경 없음 · 데이터만) |
| **β3-c** | M2 | 브랜치 기동기 — `sim/core/proposal/run-worktree.mjs` (git worktree add · port 할당 · sim-boot.sh 자식 · PID 추적 · stop/gc) | `sim/core/proposal/run-worktree.mjs`(신규) · `sim/core/proposal/__tests__/run-worktree.unit.spec.mjs`(mock git/spawn) | unit 녹 · integration (sample-toy 2버전 동시) ✓ | ⬛ Kyu 수동: sample-toy 두 버전 띄워 포트 2개 확인 |
| **β3-d** | M3 | 셸 iframe 2분할 뷰 — `state.compareMode=on|off` · iframe A(main), B(proposal) 나란히 · 포트 교체만 | `sim/core/shell/app.js`(비교 뷰 블록 ~200줄) · `sim/core/shell/compare.css`(신규) | 스냅샷 비교 ✓ · Kyu 눈으로 2개 iframe | ⬛ Kyu 실기: sample-toy main ↔ proposal 좌/우 비교 1회 |
| **β3-e** | M0 | 러너 지시서 템플릿 — claude-code 가 BB → 브랜치 변환 · PR 열고 포인터 저장 | `ledger/prompt-template-sim-proposal.md`(신규) · `scripts/hub-runner-v8.X.mjs` (**영향 0 — 템플릿만 신설**) | dry-run: queue 1건 → PR 1건 열림 (sample-toy 토이 변경) | ⬜ |
| **β3-f** | M1 | 말풍선 ↔ 요구표 연결 — `reqs.jsonl` 자동 누적(bubble 1건 → req 신규 or 매치) · 셸 ▾에 `R<nnn>` 표시 | `sim/core/orch/reqs-link.mjs`(신규) · `ledger/reqs.jsonl`(런타임 기록) · `sim/core/shell/app.js`(라벨 1곳) | unit: 중복 bubble → 같은 req · 상이 → 신규 req | ⬛ Kyu 수동: 2번 "같은 요구" 말풍선 → 같은 R 번호 표시 확인 |
| **β3-g** | M2 | GC · TTL · 상한 — 오래된 worktree 정리 · DB 임시 스키마 drop · **만드는 중 3 · 띄워 보는 중 3 enforce** (§5.1) · Mac(16 GB) 재우기 기준(10분 클릭 無) | `sim/core/proposal/gc.mjs`(신규) · cron 또는 러너 tick hook | 테스트: 4번째 "띄워 보기" 요구 → 가장 오래된 proposal 자동 sleep | ⬜ |
| **β3-h** | M0 | R-β6 승인 포인터 자리 · 폐기 처리 (`proposals/P-*/server/**` 제거 안내 문서 · overlay 모드 deprecation 경고) | `sim/apps/meros-pos-cd/proposals/_DEPRECATED.md`(신규) · `docs/sim/proposal-migration-20261203.md`(신규) | grep `serverOverlay:true` 샘플 ✕ | ⬜ docs-only |

**R-β3 착지 조건**:
1. sample-toy 에서 bubble 1 → PR 1 → 셸 2분할 비교 → 승인("Kyu 승인" 라벨) → R0 리뷰 → 오케 머지가 **클릭 1회** 로 돈다.
2. MEROS POS+CD 에서도 같은 흐름이 돈다 (=A4 코어 앱 모름, 매니페스트만 바꿔 동작).
3. `grep -r "proposals/P-.*/server" sim/apps/` = 0 (overlay 폐기).
4. 포트 상한(동시 3·재우기 기준)·DB 임시 스키마 3개·GC 모두 자동 통과.

**예상 시간**: 8 라운드 × 35분 ≈ 4.7 시간 (Kyu 실기 3회 포함). 라운드 사이 병렬: β3-b·β3-e·β3-h 는 β3-a 뒤 병렬 가능 → clock time ≈ 3 시간.

---

## 5. Kyu 결정 (12-03)

| Q | 채택 |
|---|---|
| 1 비교 배치 | **A** — 좌(지금 버전) / 우(제안) |
| 2 동시 제안 | **총 3개 · 경로 무관** (같은 경로 여러 개도 · 다른 경로 각 1개도). 세부 → §5.1. |
| 3 승인 | **B** — 승인 = "이 버전 좋다" 표시 → PR 에 "Kyu 승인" 라벨 → R0 리뷰 + CI 초록 → 오케 머지. |

### 5.1 상한 모델 — 만드는 중 / 띄워 보는 중

| 단계 | 정의 | 상한 | 규칙 |
|---|---|---|---|
| **만드는 중** | 허브가 브랜치 코딩 중 (설계심 자원 무관) | 동시 3 · 경로 무관 · 같은 경로 중복 허용 | 메인 버전 미포함. AI 코딩 완료 → "준비됨" 전환. |
| **띄워 보는 중** | 셸이 그 브랜치를 실제 기동 중 | 동시 3 초과 시 가장 오래 안 본 것 재움 | 재움 = 데이터 보존(삭제 아님). 다시 누르면 깨움. 메인 버전 상한 미포함. |

> **Kyu 12-03 08:26 확정(단순안 · "좋아. 일단 이렇게 해보자")**: 제안은 **총 3개**(만드는 중 + 준비됨 + 보는 중 합계 · 경로 무관 · 승인·폐기되면 빠짐 · 4개가 되는 일 없음). **켜 두는 서버는 지금 비교 중인 제안 1개 + 메인 버전뿐** — 나머지는 준비된 채 재움(코드·데이터 보존 · 누르면 깨움 · 실측 기준 개발 DB 복사 55초 + storeport 기동 18초). 위 표의 "띄워 보는 중 3" 은 이 규칙으로 대체(β3-g 상한 = 실행 1). 써 보고 조정.

### 5.2 셸 UI — 경로별 제안 상태 표시

- 맵에서 경로마다 "제안 n개 · 만드는 중/준비됨" 배지 표시.
- AI 코딩 완료(빌드 성공) → 종 알림 (V-7 연결 · 셸 알림 채널 재사용).
- Kyu 가 다른 경로를 테스트하는 중에도 배지 갱신·알림이 끊기지 않음.

---

## 6. 참고 OSS — 가져올 점 한 줄씩

| OSS | 라이선스 · 출처 | **가져올 점 1 줄** |
|---|---|---|
| **OpenHands (OpenDevin)** (MIT · 70k★ · [openhands.dev](https://www.openhands.dev/blog/open-source-ai-coding-agents)) | 자율 코딩 에이전트가 GitHub 이슈 → **브랜치 → PR 을 사람 안 봐도 열어 주는** 전체 루프 — 본 계획 러너 지시서(§4 β3-e) 의 명령·회수 포맷을 OpenHands task spec 에서 차용. |
| **Aider** (Apache-2.0 · [pinggy.io](https://pinggy.io/blog/best_open_source_cli_coding_agents/)) | **"모든 AI 수정 = 1 커밋"** 원칙 — 러너 세션이 BB 1 건마다 "변경 하나 = 커밋 하나" 로 쪼개 넣게 지시 템플릿에 넣음. 승인 후 R017 대본화가 쉬움. |
| **GitButler (virtual branches)** (오픈 코어 · [docs.gitbutler.com](https://docs.gitbutler.com/overview) · [trigger.dev 사례](https://trigger.dev/blog/parallel-agents-gitbutler)) | **"워크트리 없이 여러 브랜치 동시 작업"** 아이디어 — 본 계획 β3-c 에서 최종은 worktree 모드로 가지만, Q2 가 "제한 없음" 으로 가면 virtual branch 전략을 재검토(라운드 추가). |
| (대안 — **bolt.diy** / WebContainers · [github.com/stackblitz/bolt.new](https://github.com/stackblitz/bolt.new)) | 브라우저 안 Node 런타임으로 프리뷰 — 우리 환경과 반대 방향(클라우드 X · 집 iMac 러너). **채택 ✕**, 다만 "셸 iframe 안 live preview" UX 레퍼런스. |

---

## 7. 폐기 · 지금 당장 해도 되는 1가지

본 계획 R-β3-h 전이라도, overlay 방식은 "진짜 아님" 이 확정이므로:

- 새 proposals 는 **더 이상 `proposals/P-*/server/**` 코드 쓰지 않음** (= R-α3 이후 모든 트랙 큐에 "overlay 금지" 1줄).
- 기존 P-1130-1718 overlay 파일은 β3-h 로 일괄 폐기. 그 전까지는 **참고용**(매칭 테스트는 여전히 사용 가능).

---

## 8. Kyu 확인

- [x] Q1 (비교 뷰 기본 배치) → A. 좌/우 2분할
- [x] Q2 (동시 제안 상한) → 총 3개 · 경로 무관 (§5.1)
- [x] Q3 (승인 범위) → B. 승인 = "Kyu 승인" 표시 → R0 + CI → 오케 머지
- [ ] 라운드 수 8개 OK? (쪼갤까·합칠까)
- [ ] 선후(M-α → V-2~V-7 → R-β3) OK? (앞당길까·그대로 둘까)

결정 반영 완료(12-03). 나머지 항목은 Kyu 확인 대기. 오케가 각 라운드 큐 `queue/m?/M?-YYMMDD-X.md` 를 쪼개 발부.

---

## 부록 A. 폐기·흡수 관계(이 계획서 → 상위 헌장)

- plans/sim-platform-20261201.md **R-β3** "제안 = 브랜치 · 셸 switch-ref · 비교 띄우기" = **본 계획이 R-β3 의 실행 세부**.
- plans/sim-platform-20261201.md §7.2 폐기 "sim/apps/meros-pos-cd/proposals/P-*/server/**" = 본 계획 §7 · β3-h 로 수행.
- decision-sim-platform-vision-20261202.md 고리 4단 = 본 계획 §2.2 6단 사슬 로 세분화.
- R017 (승인 → 회귀 대본) = 본 계획 §2.5 로 포인터만 · 실제 수행은 R-β6.

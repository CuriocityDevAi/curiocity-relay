# ci-watch 「요구」 구역 계획서 (docs-only · 2026-12-02)

프롬프트: queue/m0/M0-1202-A.md
원장 대사:
- ledger/decision-req-tracking-20261202.md (규칙 ①~④ · Kyu 15:57 "①~④ 적용 해줘" · 16:17 "전부 너의 추천에 따름 = 기본 8줄 · P0~P3")
- Kyu 16:17 원문 "이런 유형의 모니터링 화면은 … 거짓이 너무 많아. 처음부터 못 보여주는 것을 보여주려고 할 때 그런 일이 생기는 것 같아. … 보여줄 수 있는, 데이터가 존재하는 것을 보여주는지 다시 한번 검증해 줘. … 오케가 우선순위를 바꾸거나, 새로운 요구사항을 추가하면, 바로 ci-watch 에 보이는 설계인지도 확인해 줘."
- specs/screens/ci-watch.md
- ledger/audit-sim-reqs-20261202.md (첫 이관 대상)

범위: **계획서만 · 코드 0**. 데이터 실존 증명 + 반영 지연 ≤30초 + 기존 거짓 버그 진단.

---

## 0. 한 줄 요약

ci-watch 머리 아래에 「요구」 구역을 신설. **칸의 95% 는 자동 계산(reqs.jsonl + relay queue/claims/PR), 5% 는 오케 기록(상태 전환·보류 이유)**. 모든 "오케 기록" 칸은 reqs-events.jsonl 에 이벤트 1줄 + 이유 필수 — **이유 없는 priority 이벤트는 검사기가 거부**해서 거짓 표시를 원천 차단. 반영 지연 목표 ≤30초 = **origin/main 30초 fetch 경로(기존 maybeGitFetch 와 동일 사이클)** 로 달성, `r` 키는 fetch 가드까지 즉시 해제. GH API 지연(292초)과 무관.

---

## 1. 원장 기계 파일 포맷

### 1.1 `ledger/reqs.jsonl` (요구 1건 = 1줄 · snapshot)

```jsonl
{"id":"R001","cat":"설계심","title":"자유/시나리오 두 모드","asked_at":"2026-12-01T12:58:00+07:00","source":"ledger/decision-sim-v2-20261201.md#A1","priority":"P0","state_manual":null,"redot_count":2,"edit_count":0,"last_asked_at":"2026-12-02T15:44:00+07:00"}
```

**필드 (스키마 계약)**:
- `id` (string, `R\d{3}`): 영구 불변 · reqs.jsonl 끝에 append 시 ID 충돌 금지(검사기).
- `cat` (enum): `설계심 | POS | 손님화면 | storeport | Admin | 러너·CI | 방법론 | 기타` — 다른 값은 검사기 거부.
- `title` (string ≤60자): 키워드 중심. 전문은 `source` 링크로.
- `asked_at` (ISO8601 +07:00): Kyu 승인 시각.
- `source` (string): decision 파일 경로 + `#앵커`(옵션). 상대경로. 파일 존재 검사.
- `priority` (enum): `P0 | P1 | P2 | P3`.
- `state_manual` (nullable enum): `실기 | 완료 | 보류` · `null` = 상태 없음(미발부 포함).
- `redot_count` (int ≥0): events `remention` 집계 — reqs-events.jsonl 로부터 **파생** 하지만 reqs.jsonl 에 매터리얼라이즈(렌더 성능 + 정렬 키).
- `edit_count` (int ≥0): events `edit` 집계 — 위와 동일.
- `last_asked_at` (ISO8601, nullable): 마지막 remention 시각 · 없으면 asked_at.

**append-only 아님**: priority/state_manual/counts 는 변경되므로 reqs.jsonl 은 전체 재작성 허용. 변경 이력은 reqs-events.jsonl 로 추적. 검사기가 reqs.jsonl 과 reqs-events.jsonl 의 일관성(파생 필드) 검증.

### 1.2 `ledger/reqs-events.jsonl` (이벤트 · append-only)

```jsonl
{"at":"2026-12-01T13:18:00+07:00","id":"R001","type":"add","priority":"P0","reason":"설계심 v2 승인(13:18)"}
{"at":"2026-12-02T15:44:00+07:00","id":"R001","type":"remention","reason":"Kyu 15:44 '자유 테스트 모드 아직 안 보임'"}
{"at":"2026-12-02T16:17:00+07:00","id":"R001","type":"priority","priority":"P0","prev":"P0","reason":"재확인 — storeport 이관 전 선착지 유지"}
```

**필드**:
- `at` (ISO8601): 이벤트 시각.
- `id` (R\d{3}): 참조.
- `type` (enum): `add | priority | edit | remention | hold | resume`.
- `priority` (optional): type=priority 일 때 필수.
- `prev` (optional): type=priority 일 때 이전 값.
- `state_manual` (optional): type=hold/resume 일 때 필수(`보류`/`null`).
- `resume_when` (optional): type=hold 일 때 재개 조건 자유 텍스트.
- `reason` (string, required): **모든 이벤트 필수**. `priority` 이벤트에 `reason` 없으면 검사기 reject(Kyu 15:57 규칙 ②). `""` · `.` 등 명목상 값도 reject(길이 ≥10자 + 금칙어 리스트).

**append-only 보장**: 검사기 = `git diff ledger/reqs-events.jsonl` 에 `-` 라인 0 확인(수정·삭제 금지). 오탈자 수정은 새 이벤트(type=`edit`)로.

### 1.3 검사기 `scripts/ledger/reqs-check.mjs` (R1 라운드 산출)

- 필드 enum/타입/URL 존재 검증.
- reqs.jsonl 파생 필드 vs reqs-events.jsonl 재계산 비교 → 불일치 시 exit 1.
- append-only 검증(위).
- 이유 품질 검증(길이 + 금칙어).
- pre-commit 훅 편입 후보(docs-only 커밋일 때만 활성 — R1 산출물에 포함).

---

## 2. 칸별 출처 대사표 (핵심)

Kyu "데이터가 존재하는 것만 보여줘" 를 지키려면 각 칸을 **자동 계산 / 오케 기록 / 표시 불가** 셋 중 하나로 분류하고 근거 파일·함수를 명시해야 한다.

| 칸 | 분류 | 근거(파일 · 함수) | 비고 |
|---|---|---|---|
| **ID (R###)** | 자동 | `reqs.jsonl.id` | 변경 불가 |
| **분류 (cat)** | 오케 기록 | `reqs.jsonl.cat` | add 이벤트 시 1회 기록 |
| **제목** | 오케 기록 | `reqs.jsonl.title` | 원문 = `source` 링크(상세모달 열람) |
| **요청일 (asked_at)** | 오케 기록 | `reqs.jsonl.asked_at` | add 이벤트 `at` 과 동일해야 함 |
| **우선순위 (P0~P3)** | 오케 기록 | `reqs.jsonl.priority` | priority 이벤트 reason 필수 |
| **발부** | 자동 | `queue/<hub>/<R-id>.md` 존재 여부 · `scanQueueFiles()` | ID → queue 파일 매칭 |
| **진행** | 자동 | `status/claims/<R-id>.json.state != 'issued'` · `readClaim()` | 러너·CI 와 동일 경로 |
| **착지(PR)** | 자동 | 리포트 `extractPrUrl()` · GitHub PR 상태 · `fetchQueuedForRepo()` | 리뷰·머지 포함 |
| **리뷰** | 자동(predicted) | `scanR0Reviews()` + 명시 target 매칭(§6 로 교정) | 예측 플래그 유지 |
| **미발부 경과(일)** | 자동 | `now - asked_at`, 단 queue 파일 없는 항목만 | 1일 초과 빨강 |
| **🔴 remention 횟수** | 자동 | reqs-events.jsonl type=remention count | 정렬 2순위 |
| **✎ edit 횟수** | 자동 | reqs-events.jsonl type=edit count | 상세모달에 이력 |
| **상태(실기/완료/보류)** | 오케 기록 | `reqs.jsonl.state_manual` + 마지막 이벤트 at | 보류 7일 초과 "재확인 필요" 띠 |
| **보류 이유·재개조건** | 오케 기록 | 마지막 `hold` 이벤트 `reason` / `resume_when` | 빈 값 거부 |
| **변경 이유 띠(1줄)** | 자동 | 최근 24h 내 priority/hold 이벤트 중 가장 새 것 1건의 `reason` | 없으면 띠 자체 숨김 |
| **연결 PR 링크** | 자동 | 리포트/GitHub 매칭 | PR 번호 → url |
| **연결 프롬프트** | 자동 | queue/<hub>/<R-id>.md 의 `원장 대사:` 줄에 `R###` 역방향 grep | ci-watch.mjs 1 회 스캔 · 캐시 |

### 2.1 표시 불가 목록 (설계에서 제거)

다음은 기존 대시보드 패턴에서 자주 억지로 보여 거짓이 되던 칸. **데이터 실존 불가 — 아예 제거**:

- **예상 완료일**: reqs.jsonl 에 없고 추정 근거 없음 → 제거.
- **담당자**: 오케/러너 단일 주체 — 열 자체 무의미 → 제거.
- **진행률(%)**: 9단계 / "실기/완료" 상태로 충분 → 제거.
- **중복 요구 건수**: 같은 주제 묶음은 reqs.jsonl id 별로만 — "비슷해 보이는 중복 집계" 는 거짓 위험 → 제거(필요 시 상세모달에만).
- **코멘트 수**: 대사가 chat 에 흩어져 집계 불가 → 제거.

이 목록은 명세 §CW-REQS 아래 "표시하지 않는 것" 절로 그대로 옮긴다.

---

## 3. 모순 경보 (⚠)

**규칙**: 오케 기록 상태 ↔ 자동 계산 상태가 어긋나면 그 줄 오른쪽 끝에 `⚠` + 상세 이유 1단어. 다음 7종을 명시:

| 코드 | 조건 | 표시 |
|---|---|---|
| ⚠ISSUED-NOQUE | `state_manual='실기'` 인데 `queue/<hub>/<R-id>.md` 없음 | `⚠ issued·no-queue` |
| ⚠DONE-NOPR | `state_manual='완료'` 인데 연결 PR 없음 | `⚠ done·no-pr` |
| ⚠HOLD-RUN | `state_manual='보류'` 인데 claim state='started' | `⚠ hold·running` |
| ⚠HOLD-STALE | `state_manual='보류'` 가 7일 초과 · `resume_when` 미충족 재확인 無 | `⚠ hold·stale` |
| ⚠PR-MERGED-OPEN | 연결 PR 머지 됐는데 `state_manual != '완료'` | `⚠ merged·open` |
| ⚠REMENTION-NOMOVE | 48h 내 remention 있는데 상태 변화 無 | `⚠ nudged·still` |
| ⚠PRIORITY-NOREASON | reqs-events.jsonl 에 priority 이벤트 있는데 reason 비정상 | 검사기가 머지 전에 차단(원천 봉쇄) |

구현 = `scripts/watch/reqs-view.mjs` 의 `computeReqAnomalies(reqs, events, ctx)` 순수 함수. 반환 = 요구별 코드 배열. 테스트 = 7종 각 1 케이스.

---

## 4. 신선도 (머리 띠)

```
─ 요구 (N건 · 미발부 K · 보류 H · 완료 C) · 원장 2.1.3@a7dbd4f · 42초 전 ─
```

- `원장 <ver>@<sha>`: reqs.jsonl 상단 `# version: 2.1.3` 주석(선택) 또는 git `rev-list -1 -- ledger/reqs.jsonl` sha 앞 7자.
- `N초 전`: `git log -1 --format=%ct -- ledger/reqs.jsonl` vs now. **origin/main 기준** (작업 트리 아님).
- `60초 초과` → 띠 전체 회색. `300초 초과` → 띠 노랑 + `⚠ 원장 지연`.
- 빈 ledger(파일 없음) → `─ 요구 (원장 미생성) ─` 한 줄만 · 아래 본문 숨김.

구현 지점 = `scripts/watch/reqs-view.mjs` 의 `renderHeader(now, origin)` · ci-watch.mjs 에서 1회 호출.

---

## 5. 반영 지연 ≤30초 — 경로 설계 + 실측 방법

### 5.1 "GH 292초 전" 원인 코드 위치

- `scripts/ci-watch.mjs:68-70` 상수 3개:
  - `GH_QUEUE_REFRESH_MS = 30_000`
  - `GH_IDLE_REFRESH_MS = 5 * 60_000` ← **292초의 근원(= 5분 간격)**
  - `RATE_LIMIT_SLOW_THRESHOLD = 500`
- `scripts/ci-watch.mjs:1564-1567` 분기:
  ```js
  const ghInterval = rateLimitRemaining < RATE_LIMIT_SLOW_THRESHOLD
    ? GH_IDLE_REFRESH_MS
    : (allRunnersIdle ? GH_IDLE_REFRESH_MS : GH_QUEUE_REFRESH_MS);
  ```
  러너 전부 idle 이거나 rate_limit 잔여 < 500 → 5분 간격. 둘 다 아니면 30초.
- **이는 GitHub API (gh pr list, gh run list 등) 조회 간격**. 원장 파일(ledger/reqs.jsonl)에는 해당 없음.

### 5.2 원장 전용 fetch 경로

원장은 relay 리포 파일 → **`scripts/watch/sources-git.mjs` 의 `maybeGitFetch(repoRoot)` · 30초 interval(`FETCH_INTERVAL_MS = 30_000`) · line 16, 22-37** 를 그대로 재사용. GH API 와 완전히 분리된 경로. → ≤30초 달성.

**추가 요구사항**:
- 원장 변화 감지 = ci-watch 틱마다 `git log -1 origin/main --format=%H -- ledger/reqs.jsonl ledger/reqs-events.jsonl` sha 가 바뀌면 rerender.
- `r` 키(즉시 새로고침) → GH 캐시 reset 외에 **`resetFetchGuard()` (sources-git.mjs:78-81)** 호출 추가 → 다음 틱에서 즉시 fetch. 라인 단위 변경 = `scripts/ci-watch.mjs` 의 "r" 핸들러(R5 라운드에서 특정).
- ETag/raw contents 조회는 **도입하지 않음** — git fetch 30초 가 이미 목표 달성 + GitHub raw 는 CDN 캐시 1~5분 있어 더 느림.

### 5.3 실측 방법 (R6 완료 후 실행)

1. `git -C ~/projects/curiocity-relay commit -m "docs(reqs): bench marker $(date +%s)"` → `git push`.
2. 다른 머신 ci-watch 에서 띠의 "N초 전" 이 ≤30초 안에 바뀌는지 스톱워치 측정. 3회.
3. `r` 키 즉시 반응 측정 — 1초 내 변동 확인.
4. 측정 로그 = `ledger/ci-watch-reqs-latency-20261203.md`(R6 산출물).

---

## 6. 기존 거짓 버그 진단 — R0-1201-T "리뷰 101분"

### 6.1 원인 (파일:줄)

**뿌리** = `scripts/watch/sources-local.mjs:275~302 scanR0Reviews()`

```js
// line 291-292
const m = head.match(/\b([MRTNK]\d-\d{4}-[A-Z]+)\b/g) || [];
const target = m.find(x => x !== reviewerId) || null;
```

- r0 가 작성한 `r0/<REVIEWER-ID>-report.md` 의 **본문 첫 10줄** 중 아무 ID 든 패턴 매칭.
- 리뷰 주제와 무관하게 "본문에 언급된 다른 R#-####-#" 를 "리뷰 target" 으로 오인.
- 예시 재현: `r0/R0-1202-A-report.md` 본문에 `R0-1201-T 재발부(verify 도중 timeout …)` 가 들어 있음 → `m.find(x => x !== 'R0-1202-A')` 반환값 = `R0-1201-T` → `R0-1201-T` 가 review 칸의 target 으로 등록.
- 이후 `scripts/watch/pipeline-view.mjs:222-245` 가 그 card 에 `column='review'` · `predicted=true` · `ageMin=mtime-based` (= 101분).
- 종료 조건 = `firstLine==='APPROVE' && ageMin>=90` (pipeline-view.mjs:275). firstLine 이 "APPROVE" 가 아니면(또는 target 이 이미 머지된 경우) **2시간 동안 남음** (`reviewRecentHr=2` 상한에 걸릴 때까지).
- 추가 악화: R0-* 는 리뷰 "주체"이지 "대상"이 아님 — 리뷰 target 이 R0-* 인 상황 자체가 논리 오류.

### 6.2 수정 방향 (R5 라운드)

1. `scanR0Reviews` 에서 **target 후보에 R0-* 제외** — R0 은 reviewer, review target 이 될 수 없다는 도메인 규칙.
2. target 결정을 "본문 첫 10줄 정규식" → **"리포트 제목(첫 줄 · `## R### 수정분 리뷰` 같은 고정 포맷) 또는 PR 메타(brief 에 명시된 대상 PR 의 head branch 에서 유추)"** 로 교체. 불확실하면 target null → 리뷰 카드 미생성.
3. target 유효성 추가 검증: `queue/<any>/<target>.md` 존재 OR 오늘 pipeline 에 등장한 ID 여야 함(랜덤 ID 오인 방지).
4. 머지 인식 보강: PR 머지 이벤트(기존 GH 캐시) 수신 시 그 target 의 review card 강제 종료 → `column='merge'` → 숨김.
5. 보수적 TTL: predicted review 는 `reviewRecentHr=2` → **40분** 으로 단축(APPROVE 아님 + 머지 신호 없음이면 40분 후 목록에서 자연 소멸). 과도 노출 방지.

### 6.3 종료 신호 누락 동류 (영구 진행 위험) 전수 조사

| 칸 | 종료 조건 (현재) | 누락 패턴 |
|---|---|---|
| `queue` | claim state 가 `issued` 아니게 되면 | 러너 crash 로 claim 미갱신 → 큐에 영구 잔존 |
| `hub` | allJson.hubs.<hub>.current 가 null 되면 | 러너 kill 시 current 안 지워지면 영구 노출 |
| `report` | mtime 20분 초과 시 자연 탈락 | OK · 단 mtime touch 가 일어나면 재진입 |
| `pr` | CI 결과 매칭되면 ci_running/result 로 이동 · 안 매칭이면 ci_pending | 미등록 리포 → review 직행(M0-1127-B · OK) |
| `ci_pending` | CI jsonl 매칭되면 이동 | **머지된 PR 인데 로컬 jsonl 수집 실패 시 영구 pending** — 해결안: GH PR 머지 상태 체크해서 ci_pending 즉시 종료 |
| `ci_running` | completed_at 생기면 이동 | 로컬 러너 crash → jsonl 미기재 → 영구 running — 해결안: GH run.status=completed 상한 체크 |
| `ci_result` | 15분 자연 탈락 (`CI_RESULT_RECENT_MIN=15`) | OK |
| `review` | APPROVE+90분 숨김 or 2시간 자연 탈락 | **§6.1 버그** · 수정안 §6.2 |
| `merge` | `hideMin` 시간 후 숨김 (`shouldHideAfterMerge`) | OK |

**패턴 요약** = "자연 소멸(mtime/age) 만 있고 명시적 종료 신호가 없음". 공통 수정 가이드:
- 각 column 마다 **"종료 신호 2중화"** — 자연 소멸 + 명시(머지/완료/실패) 어느 하나로 종료.
- 머지 판정은 기존 GH 캐시 재활용 → 호출 증가 없음.

구현은 §9 R5 라운드. 본 계획서는 진단 + 방향까지.

---

## 7. 화면 설계

### 7.1 기본 8줄 (고정)

**정렬** = 우선순위(P0 → P3) → 🔴 remention 횟수(DESC) → 미발부 경과(DESC). Kyu 16:17 "전부 너의 추천에 따름" = 추천 기본값 8줄.

```
─ 요구 (24건 · 미발부 11 · 보류 3 · 완료 5) · 원장 2.1.3@a7dbd4f · 12초 전 ─
  최근 변경: R001 P1→P0 · "storeport 전환 전 선착지" · 16:17
  R001 P0 🔴🔴 설계심  자유/시나리오 두 모드           미발부 1.0일
  R002 P0 🔴   설계심  맵 색 지나감/안 감 구분          미발부 1.0일
  R003 P0 🔴   설계심  안 가본 길 / 테스트한 길         미발부 1.0일
  R014 P0 🔴🔴 설계심  하단 기록 → 맵 통합              미발부 1.0일
  R018 P1      storep. 영수증 프린터 파리티             실기  (M2-1201-O)
  R021 P1      POS    QRIS 영수증 좌표                 실기  (#487)
  R024 P2      Admin  pos-settings 미리보기             완료
  R025 P2      러너   ci-watch 요구 구역(이 PR)         실기  (이 PR)
  … (l · 전체 N건 · 11-30 이전 미이관 16)
```

- 열 폭 고정(터미널 폭 일정 · 한글 2칸 규칙 준수 · CW-RENDER).
- 상태 색: 미발부 = 빨강(1일 초과) · 보류 = 회색 · 실기 = 파랑 · 완료 = 회색체크.
- `🔴` = remention 횟수만큼 반복 (최대 3개 · 그 이상은 `🔴×N`).

### 7.2 변경 이유 띠 (1줄)

최근 24h 내 priority / hold / resume 이벤트 중 **가장 새 것 1건** 의 reason 요약. 없으면 띠 자체 미표시(Kyu 거짓 배격 원칙).

### 7.3 단축키

| 키 | 동작 |
|---|---|
| `l` | 기본 8줄 ↔ 전체 목록 토글 (요구 구역 안에서만) |
| `/` | 검색 모드 — 제목/ID 부분 일치 (한글 OK · `/esc` 복귀) |
| `f` | 분류 필터 — cat enum 중 하나 선택 (반복 눌러 순환) |
| `d` | 상세 — 현재 커서 요구의 모달(원문 전체 · 이벤트 이력 · 연결 프롬프트/PR) |
| `r` | 전체 즉시 새로고침(기존 · GH 캐시 + fetch 가드 모두 해제) |

커서 이동(상/하 화살표 · j/k) 는 ci-watch 공통 키맵 레이어가 없음을 확인 → 본 구역 전용 좁은 cursor 상태를 모듈 내부에 둠(R6).

### 7.4 이관 진행도 표시

하단 1줄 = `전체 N건 · 11-30 이후 이관 X / 전체 M · 이전 미이관 Y`. 사용자가 "지금 안 보이는 이력이 얼마나 많은지" 바로 인지.

### 7.5 웹(폰 포함)과의 분업

- 터미널(CW-REQS) 완성 → 이후 라운드 CW-WEB-REQS (M2-*). 본 계획서는 터미널에 한정.
- 다만 데이터 접근은 `collectData()` 에 reqs 블록을 추가해서 웹이 재사용하도록 **데이터 형식만 미리 확정** (§1).

---

## 8. 이관 1차 범위 (reqs.jsonl 초기 레코드)

### 8.1 이관 대상 (R2 라운드)

| 그룹 | 출처 | 건수 |
|---|---|---|
| audit-sim-reqs-20261202 A1~A16 | ledger/audit-sim-reqs-20261202.md §A | 16 |
| audit-sim-reqs-20261202 B1~B6 | 同 §B | 6 |
| audit-sim-reqs-20261202 C1~C4 | 同 §C | 4 |
| decision-kyu-sim-test S1~S8 | ledger/decision-kyu-sim-test-20261202-1526.md | 8 |
| decision-req-tracking ①~④ 규칙 | ledger/decision-req-tracking-20261202.md | 4 (방법론 cat) |

→ **총 38건**. ID = R001~R038. 각 건 `add` 이벤트 1개 생성(asked_at 원본 시각 그대로).

### 8.2 상태 초기값 룰

- audit 표에 `✅` → `state_manual='완료'` + add 이벤트 뒤 `at=asked_at+1s` 의 가상 `edit` 이벤트(reason="이관 시점 완료 기존 반영") 는 **두지 않음** — 상태만 완료 세팅.
- `미구현 (S* 와 연결)` · `부분` · `확인 필요` → `state_manual=null` (미발부 유지).
- `🔴` 표기 → `remention` 이벤트 1건 at=`2026-12-02T15:44:00+07:00` reason="Kyu 15:44·15:48 재언급".
- `연기(v1 동결)` → `state_manual='보류'` + hold 이벤트 reason="Kyu 11-30 23:20 v1 동결" resume_when="v2 진입".

### 8.3 미이관(단계 이관 계획)

- 11-30 이전 ledger/decision-* 파일 다수 → 지금 이관 안 함. 하단 띠 "이전 미이관 N" 으로 수치만 표시. 단계 이관 = 라운드 R7 이후 별도 발부(M0-12??-*).
- 집계 방법: `ls -1 ledger/decision-*-2026[01]*.md ledger/decision-*-202611*.md | wc -l` 에서 이미 이관된 것(Y) 뺀 수. 추정 N = 46(현장 ls 집계 필요 · 플랜 승인 후 1회).

---

## 9. 라운드 분할 (30~45분)

각 라운드 **독립 머지 가능**. 앞 라운드 롤백 없이 뒤 라운드 중단 가능.

| R | 분 | 건드릴 파일 | 기계 판정 확인 항목 | 산출물 |
|---|---|---|---|---|
| **R1** | 40 | `scripts/ledger/reqs-check.mjs`(신규) · `scripts/test/reqs-check.test.mjs`(신규) · pre-commit 훅(허브 쉘) | `pnpm test scripts/test/reqs-check.test.mjs` 초록 · reason 없는 priority 이벤트 reject 1 케이스 통과 | reqs.jsonl · reqs-events.jsonl 포맷 + 검사기 |
| **R2** | 45 | `ledger/reqs.jsonl`(신규) · `ledger/reqs-events.jsonl`(신규) | 검사기 통과 · 레코드 38건 · asked_at 과 add 이벤트 at 일치 | 1차 이관(§8.1) |
| **R3** | 45 | `scripts/watch/reqs-view.mjs`(신규) · `scripts/ci-watch.mjs` (요구 구역 1회 호출 추가 · 머리 아래) · `scripts/test/reqs-view.test.mjs`(신규) | `node scripts/ci-watch.mjs --once` 에 요구 구역 8줄 출력 확인 · snapshot 테스트 통과 | 렌더 + 데이터 수집 경로 |
| **R4** | 40 | `scripts/watch/reqs-view.mjs`(모순/신선도 함수 추가) · test 확장 | 모순 7종 케이스 각 1 통과 · 띠 회색/노랑 임계 테스트 | computeReqAnomalies · renderHeader |
| **R5** | 40 | `scripts/watch/sources-local.mjs:scanR0Reviews` 수정 · `scripts/watch/pipeline-view.mjs:273-285` 수정 · `scripts/ci-watch.mjs` `r` 핸들러에 `resetFetchGuard()` 추가 · 관련 테스트 | R0-1201-T 거짓 review 재현 fixture 로 수정 전 FAIL → 수정 후 PASS · `r` 키 fetch 재발사 측정 | 거짓 버그 수정 + 즉시 반영 경로 |
| **R6** | 40 | `scripts/watch/reqs-view.mjs`(단축키·상세모달) · ci-watch 입력 디스패치 · 테스트 | `/` 검색 · `f` 분류 · `d` 상세 토글 각 1 케이스 · 전환 중 구역 외 화면 손상 없음 | UX + 상세모달 |
| **R7** | 30 | `ledger/ci-watch-reqs-latency-20261203.md` 실측 · README.md 운용 가이드 1절 추가 | §5.3 실측 ≤30초 3회 통과 · `r` 키 ≤1초 통과 | 실측 로그 + 운용 가이드 |

**Gate 규칙**: 각 라운드 PR 는 `pnpm run check:pr` 초록 + 테스트 통과 + spec drift 없음. 라운드 간 의존: R1→R2 (검사기 없으면 레코드 신뢰 못 함) · R2→R3 (데이터 없으면 렌더 무의미) · R3→R4~R6 병렬 가능 · R7 는 R5 이후.

---

## 10. 검증 및 기계 판정 요약

- **네이밍 3층**: 본 플랜은 플랫폼명(storeport) · 모듈명 변경 없음 → `scripts/naming-check.sh` 재검증 불필요.
- **R030 processes 필드**: 본 문서 자체는 docs-only. 코드 라운드(R1·R3~R6) PR 는 commits/PR 본문에 `processes: [ci-watch.reqs]` 또는 세부 L2 명시 — R1 라운드에서 `docs/feature-map.yaml` 에 `ci-watch.reqs` 노드 신설.
- **spec-guard**: `scripts/test/ci-watch-spec-guard.test.mjs` 가 CW-* ID 를 읽음 → R3 라운드 때 `CW-REQS` 추가.
- **feature-map 커버리지**: `.github/workflows/feature-map-check.yml` — R1~R6 PR diff 에 `scripts/watch/reqs-view.mjs` · `scripts/ledger/reqs-check.mjs` 등록 필수.
- **데이터 실존 자가 점검표**(Kyu 최우선 요구):
  1. 칸 17개 중 **자동 계산 11 · 오케 기록 6 · 표시 불가 0 이지만 "표시하지 않는 것" 목록 5건으로 설계에서 제외**.
  2. 자동 계산 11건 전부 § 2 표의 "근거(파일·함수)" 가 존재. 신규 파일(reqs-view.mjs)은 R3 라운드 전 미존재 — 라운드 완료 전까지 해당 칸을 화면에 **띄우지 않음** (빈 블록 금지).
  3. 오케 기록 6건 전부 reqs.jsonl / events 에서 직접 읽음 — 추론 없음.
  4. 상세모달 "원문 전체" = `source` 링크를 open · ci-watch 내부에서는 렌더 않음(터미널 폭 초과 위험). 전체 보기 는 사용자가 에디터에서.

---

## 11. 명세서 반영 (specs/screens/ci-watch.md)

본 계획 승인 후 다음을 명세서에 추가:

- 구역 순서 갱신: 머리줄 → **「요구」** → 허브 큐 → CI 큐 → 진행 중 → 오늘 완료 → 주의.
- 요소표에 `CW-REQS` 1행 추가 (ID · 승인된 모습 · 이 플랜 링크 · 구현 = R3 머지 후 채움 · 일치 여부 "일치 예정").
- 이력 끝에 `12-02 M0-1202-A: 「요구」 구역 설계 플랜(docs-only) — plans/ci-watch-reqs-20261202.md`.

본 커밋에서는 명세서에 **플랜 등재 1 행** 만 추가. 실제 CW-REQS 요소표 행은 R3 라운드가 머지될 때 "일치" 로 바꾼다.

---

## 12. 보존 요소 (영향 영역 체크)

- 8093/8095 포트 사용 금지 — 본 계획은 포트 사용 없음.
- ci-watch 실행 중인 프로세스 종료 금지 — R3 머지 후 사용자가 수동 재시작.
- 운영 DB 금지 — reqs.jsonl 은 relay 리포 파일, DB 아님.

## 13. 비의도 (하지 않는 것)

- 요구 원문 전체 ci-watch 내부 렌더(터미널 폭 문제 · 상세모달도 핵심 메타만).
- GitHub Issues 통합(기존 요구가 이미 ledger 에 있음 — 중복 저장 금지).
- LLM 분류/우선순위 추천(Kyu 결정 시점 그대로 기록).
- 이전(11-30 미만) 이력 일괄 이관(단계 이관 — 라운드 R7 이후 별도 발부).

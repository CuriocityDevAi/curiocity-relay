계획서 eeac9fc0d · 칸 17 중 자동 11 · 오케 기록 6 · 설계 제거 5 · 지연 원인 = ci-watch.mjs:68-70 GH_IDLE_REFRESH_MS=5분(러너 idle 또는 rate_limit<500 분기 1564-1567) → 원장은 maybeGitFetch 30초 경로 재사용으로 분리 · 진행칸 거짓 원인 = sources-local.mjs:275-302 scanR0Reviews 본문 첫10줄 `[MRTNK]\d-\d{4}-[A-Z]+` 정규식만으로 target 추출 · R0-* 제외 안 함(R0-1202-A 리포트에 "R0-1201-T 재발부" 언급 → R0-1201-T 가 review 칸 target 으로 오등록 · APPROVE 아니라 2h TTL 까지 101분 잔존) · 라운드 7

## PR
- https://github.com/CuriocityDevAi/curiocity-relay/pull/117 (branch `docs/ci-watch-reqs-plan` · 머지는 오케)

## 건드린 파일
- `plans/ci-watch-reqs-20261202.md` (신규 · 364줄)
- `specs/screens/ci-watch.md` (+3줄 · 구역 순서 안내 + 이력 1행)

## 핵심 설계 요약

### 1. 원장 포맷
- `ledger/reqs.jsonl` — 요구 snapshot(id/cat/title/asked_at/source/priority/state_manual/redot_count/edit_count/last_asked_at).
- `ledger/reqs-events.jsonl` — append-only(at/id/type/reason). `type=add|priority|edit|remention|hold|resume` · **모든 이벤트 reason 필수** · priority reason 없으면 검사기 reject(Kyu 15:57 규칙 ②).

### 2. 칸별 출처 (데이터 실존 증명)
- 자동 계산 11 (ID · 발부 · 진행 · 착지 · 리뷰 · 미발부 경과 · 🔴 · ✎ · 연결 PR · 연결 프롬프트 · 변경 이유 띠).
- 오케 기록 6 (cat · title · asked_at · priority · state_manual · 보류 이유/재개조건).
- 표시 불가 5 설계 제거 (예상 완료일 · 담당자 · 진행률% · 중복 건수 · 코멘트 수) — Kyu "거짓 배격" 원칙.

### 3. 모순 경보 ⚠ 7종
ISSUED-NOQUE · DONE-NOPR · HOLD-RUN · HOLD-STALE · PR-MERGED-OPEN · REMENTION-NOMOVE · PRIORITY-NOREASON(검사기 차단).

### 4. 반영 지연 ≤30초
- 현재 "GH 292초 전" = `GH_IDLE_REFRESH_MS = 5*60_000` (ci-watch.mjs:69). 러너 idle OR rate_limit<500 분기.
- 원장은 **별도 경로** = `sources-git.mjs:maybeGitFetch` (FETCH_INTERVAL_MS=30_000 · line 16, 22-37) 재사용. GH API 와 완전 분리.
- `r` 키에 `resetFetchGuard()` (sources-git.mjs:78-81) 추가 → 즉시 재발사.
- ETag/raw 미도입 — git fetch 30초가 이미 목표 달성 + raw CDN 더 느림.

### 5. R0-1201-T "리뷰 101분" 거짓 — 원인·수정 방향
- 뿌리 = `sources-local.mjs:275-302 scanR0Reviews` 가 리포트 본문 첫 10줄에서 `[MRTNK]\d-\d{4}-[A-Z]+` 정규식 매칭한 다음 `m.find(x => x !== reviewerId)` 로 "target" 추출. r0/R0-1202-A-report.md 본문의 "R0-1201-T 재발부" 가 target 으로 오인.
- 결과 = pipeline-view.mjs:222-245 에서 R0-1201-T 카드가 `column='review'` `predicted=true` `ageMin=101`. firstLine≠APPROVE 라 종료 조건 안 걸림 → 2h TTL 까지 잔존.
- 수정안 (R5 라운드): (1) target 후보에서 R0-* 제외 — R0 은 reviewer 뿐 (2) target 결정을 "본문 정규식" → "리포트 제목 고정 포맷 or PR 메타 head branch" 로 교체 · 불확실하면 null (3) target 유효성 = queue 존재 OR 오늘 pipeline 등장 확인 (4) PR 머지 이벤트로 review card 강제 종료 (5) predicted review TTL 2h → 40분.

### 6. 종료 신호 누락 동류 (영구 진행 위험)
- `queue` : 러너 crash → claim 미갱신시 영구 노출.
- `hub`   : allJson.current 안 지우면 영구 노출.
- `ci_pending` : 로컬 jsonl 수집 실패 시 영구 pending — PR 머지 상태로 즉시 종료 보강.
- `ci_running` : 로컬 jsonl 미기재 → GH run completed 상한 체크 보강.
- `review` : §5 수정으로 해결.
공통 가이드 = "종료 신호 2중화 — 자연 소멸 + 명시(머지/완료/실패) 어느 하나".

### 7. 이관 1차 범위 (R2 라운드)
audit-sim-reqs A1~A16 (16) + B1~B6 (6) + C1~C4 (4) + decision-kyu-sim-test S1~S8 (8) + decision-req-tracking ①~④ (4) = **총 38건 → R001~R038**. 11-30 이전 이력은 단계 이관(R7 이후 발부) · 하단 띠 "이전 미이관 N" 으로 수치만 표시.

### 8. 화면 설계
- 기본 8줄 (정렬: 우선순위 → 🔴 → 미발부 경과).
- 변경 이유 띠 1줄 (최근 24h priority/hold/resume 중 가장 새 것 · 없으면 띠 자체 숨김).
- 단축키: `l` 전체 · `/` 검색 · `f` 분류 · `d` 상세 · `r` 전역 즉시(기존 확장).
- 신선도 머리: `원장 <ver>@<sha> · N초 전` · 60초 초과 회색 · 300초 초과 노랑 ⚠.

### 9. 라운드 분할 (각 30~45분 · 독립 머지)
- R1 (40): 검사기 + pre-commit 훅 (scripts/ledger/reqs-check.mjs).
- R2 (45): 이관 38건 (ledger/reqs.jsonl + reqs-events.jsonl).
- R3 (45): 렌더 (scripts/watch/reqs-view.mjs + ci-watch.mjs 1줄 호출).
- R4 (40): 모순 7종 + 신선도.
- R5 (40): R0-1201-T 거짓 수정 + `r` 즉시 경로.
- R6 (40): 단축키 + 상세모달.
- R7 (30): 실측(≤30초 3회 · `r`≤1초) + 운용 가이드.

### 10. 데이터 실존 자가 점검
- 자동 계산 11 전부 § 2 표의 "근거(파일·함수)" 존재 — 신규 파일은 라운드 완료 전까지 해당 칸 화면 비표시(빈 블록 금지).
- 오케 기록 6 전부 reqs.jsonl / events 직접 읽음 — 추론 없음.
- 상세모달 "원문" = `source` 링크 open · ci-watch 내부 렌더 안 함(터미널 폭 초과 위험).

## 다음 행동 (오케)
1. PR #117 머지 승인.
2. R1 라운드 발부 (검사기 + 포맷 테스트).
3. 단계 이관 계획(R7 이후) 별도 발부.

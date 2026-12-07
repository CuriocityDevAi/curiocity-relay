M3-1207-I · PR #214 (+#215 동기화) · 분리 ✓ · 키 테스트 5/5 · 화면 동일 ✓ · 두 PR mergeable ✓ · 테스트 39/39

## 작업 내용

### 1. `scripts/watch/detail-view.mjs` 신규 (순수 함수 분리)
- `buildDetailLines(item, opts)` — `blockExpanded`·`promptsByReqId`·`reqIdsByPromptId`·`reqs`·`findQueueFilePath` 모두 파라미터로 주입. 외부 상태 의존 없음.
- `readPromptSummary(id, findPath)` — 파일 경로 조회 함수 주입 방식으로 테스트 가능.
- `fmtPromptStatusShort(prompt)` — 순수 함수.
- `applyDetailKey(state, key, context)` — 상태 + 키 → 새 상태 + action('render'|'exit'|'quit'|null). 순수 함수.
- `exitDetailState(state)` — Esc/q 처리 순수 함수. 스택 pop 또는 초기화.
- `createDetailState()` — 초기 상태 팩토리.
- `STAGE_COLS`, `STAGE_NAMES` — 상수 export.

### 2. `scripts/tower.mjs` 수정 (래퍼 호출로 교체)
- `detail-view.mjs` import 추가.
- `_STAGE_COLS`, `_STAGE_NAMES` → 모듈 import 별칭으로 교체.
- `_readPromptSummary`, `_fmtPromptStatusShort` → 래퍼 2줄씩으로 축소.
- `_buildDetailLines` → 현재 상태를 주입해 `buildDetailLines` 호출하는 13줄 래퍼.
- `exitDetailScreen` → `exitDetailState` 사용.
- stdin 키 핸들러의 상세 모드 블록 → `applyDetailKey` 로 교체 (60+ 줄 → 20줄).
- 동작 변경 없음. `tower --once` 출력 동일 확인.

### 3. `scripts/__tests__/detail-view.test.mjs` 신규 (39개 테스트)
키 조작 커버리지:
- ↑↓/j/k 블록 이동 — 끝에서 멈춤, 블록 없을 때 scroll 변경
- Enter: kyuText/okeySummary/reqText 펼침/접힘 토글
- Enter: prompt 블록 → 스택 push + currentItem 갱신 (프롬프트 상세 이동)
- Esc → action='exit' · `exitDetailState` 스택 pop + blockCursor 복원
- PgUp/PgDn scroll 조작
- 스냅샷: req/prompt 상세 고정 형식 회귀 보호

### 4. #215 브랜치 동기화
- `feat/tower-req-auto-state`에 `feat/tower-detail-expand` merge 완료. 충돌 없음.
- 두 PR `MERGEABLE` 확인: #214 `UNSTABLE`(CI 미완 허용), #215 `CLEAN`.
- 전체 테스트 85/85 통과 (#214 39개 + 기존 46개).

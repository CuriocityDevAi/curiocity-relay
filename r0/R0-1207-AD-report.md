R0-1207-AD · PR #219 · APPROVE · 섹션 삭제 ✓ · 연결 없는 진행 줄 ✓ · 머리 숫자 ✓ · 회귀 0 ✓ · CI ✓

## 검토 결과

### 1. 진행 중 섹션 삭제 ✓
- `ci-watch-render.mjs`: section 5 (CW-PROG) 50줄 완전 제거 (`─ 진행 중 (N)` 제목 + 프롬프트 행 렌더링 로직 전체)
- `selectedInProgIdx` 파라미터 제거 · `stageStrip`/`stageLabel`/`prDisplayStr` import 제거
- 테스트 `G-SECT`, `G-PROG`: "진행 중 섹션 없어야 함" 명시적 검증

### 2. 연결 없는 진행 프롬프트 → 요구 섹션 맨 아래 `—` 줄 ✓
- `tower.mjs`: `computeUnlinkedPrompts(allPromptEntries, promptsByReqId)` 신규 export
  - `isDone=true` 프롬프트 제외 ✓
  - `promptsByReqId` 에 포함된 linked 프롬프트 제외 ✓
- `reqs-view.mjs`: `renderReqsSection`에 `unlinkedPrompts` 파라미터 추가
  - `renderUnifiedReqRow({ type:'prompt', ...p })` 호출 → REQ·PX·MT·CTGR 열 모두 `—` 표시 ✓
  - 요구 행 아래(`shown` 순회 후) 삽입 ✓
- `--once` 모드에도 동일 로직 적용 (tower.mjs 하단) ✓

### 3. 머리 `●진행 N` = pipelinePrompts.length ✓
- `renderLayout` 내부 `totalInProgress = pipelinePrompts.length` 출처 변경 없음
- `buildFinalLines`: `nInProg` 변수 제거 · totalRows = `nReqs + nCI`로 단순화
- 커서 오프셋: `ciCursor = mainCursor - nReqs` (진행 중 오프셋 없음) ✓

### 4. 회귀 테스트 ✓
- `tower-m3-1207-k.test.mjs`: 7/7 pass
  - 진행 중 섹션 없음 · ●진행 3 · unlinkedPrompts ID 출력 · isDone 제외 · 커서 offset · 폭 112/157
- `ci-watch-spec-guard.test.mjs`: G-SECT/G-PROG/G-HEAD 갱신 → pass
- `ci-watch-w126.test.mjs`, `ci-watch-w131.test.mjs`: 진행구역 → 없음으로 갱신 → pass
- `tower-m2-1203-f.test.mjs`: selectedInProgIdx/filterCat 테스트 삭제 · 진행중없음 추가 → pass
- 갱신된 테스트 28개 모두 pass

### 5. CI ✓
- `charter`: SUCCESS
- `dup-gate`: SUCCESS

## 판정: APPROVE
요구 사항 4개 모두 충족. 코드 품질 양호(불필요 import 정리, 커서 로직 단순화), 테스트 커버리지 충분.

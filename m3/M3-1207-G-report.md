M3-1207-G · PR #214 · 한 줄 설명 ✓ · 연결 오류 0 ✓ · 블록 선택 ✓ · 원문 펼침 ✓ · 요약 펼침(목적+REQ) ✓ · 스피너 초록 ✓ · 테스트 46/46

## PR
https://github.com/CuriocityDevAi/curiocity-relay/pull/214  
브랜치: feat/tower-detail-expand → main  
커밋 3개

## 실기 항목

### C.9a 스피너 초록
- `reqs-view.mjs` `_fmtStepStr`: spinner 문자에 `C.green + spinner + C.reset` 적용
- `renderUnifiedReqRow` STEP 셀: `truncateWidth` → `truncateAnsiWidth` 교체 (ANSI 코드 폭 계산 오류 방지)
- 테스트: 진행 중 줄에 `\x1b[32m` 포함 · 멈춤/done 줄엔 없음

### A.2 연결 버그 수정
- 원인: `_buildDetailLines` req 상세에서 `_mainSelectableData.filter(type=prompt)` → 화면 내 전체 프롬프트 사용
- 수정: `_lastPromptsByReqId.get(req.id)` 사용 (원장 대사 R번호 ∪ reqs.jsonl prompt_ids 기준)
- R074 상세: M0-1207-B + M0-1207-O 2개만 연결 (관계없는 M1-1207-H · M2-1207-I · M3-1207-E 제거)
- 테스트: promptsByReqId에 없는 promptEntry → linked = 없음

### A.1 연결 프롬프트 한 줄 설명
- 형식: `    └ M0-1207-O : <title>  · <status>` (title = entry.title from readQueueTitle)
- 상태: isDone → `머지됨` / started + stepLabel → `${stepLabel} ${stepMins}m`
- 폭 초과 시 `truncateAnsiWidth` 으로 자름

### A.3 블록 선택
- ↑↓: 블록 커서 이동 (reverse video 하이라이트)
- PgUp/PgDn: 스크롤 (기존 그대로)
- 선택된 블록 라인에 `\x1b[7m...\x1b[0m` 적용
- 블록 목록: req 상세 → [Kyu 원문] + 연결 프롬프트 각 줄 / prompt 상세 → 각 [Kyu 원문] 요구 블록 + [오케 요약]

### A.4 원문 제자리 펼침
- `_detailBlockExpanded` Map (block index → boolean) 으로 개별 블록 상태 관리
- [Kyu 원문] 선택 후 Enter → `↓ Enter 펼침` / `↑ Enter 접기` 토글
- 접힌 상태: `  [Kyu 원문] ↓ Enter 펼침` + 원문 첫 줄 (truncated)
- 펼친 상태: 전체 text_versions current 텍스트 (여러 줄 줄바꿈)

### A.5 프롬프트 화면으로 이동
- prompt 블록에서 Enter → `_detailStack` push (item·blockCursor·scroll), _detailCurrentItem = prompt item
- Esc → 스택에서 pop → 요구 상세 복귀 (커서 위치 유지)

### B.6 프롬프트 상세 [Kyu 원문]
- 연결 req 출처: `data.reqRefs` (원장 대사) ∪ `_reqIdsByPromptId.get(id)` (prompt_ids 역방향)
- 요구별 블록: `  R074 · <req.title>` 헤더 + 원문 첫 줄 (collapsed)
- Enter → 전체 text_versions current 펼침

### B.7 오케 요약 펼침
- `[③ 오케 요약]` 블록: 선택 후 Enter → 목적(쉬운 말) 본문 + REQ 번호 줄 + ### 소제목
- 큐 파일에서 `## 목적` 섹션과 `## [REQ]` 섹션의 `^[0-9]+\.` / `^### ` 줄만 추출
- 전문 미표시 (Kyu 14:26 결정 준수)

## 테스트 결과
```
# tests 46
# suites 18
# pass 46
# fail 0
```
신규 7개: 스피너초록(2) · 연결오류0(2) · 타이틀(1) · 폭112/157(2)

## CI_WATCH_VERSION
1.45 → 1.46 (버전 이력 주석 업데이트)

PR #149 · 섞임 0 ✓ · 요구 검색 ✓ · 컬럼 5 ✓ · 어제까지만 ✓ · 테스트 9/9

## 변경 요약

### REQ1 — 섞임 버그 수정 ✓
- `_searchModeActive = false` 모듈 수준 추가 (line ~1582)
- `spinnerTickRender`: `_searchModeActive` 체크 추가
- `startCountdownTimer` 콜백: `_searchModeActive` 체크 추가
- `tick()`: `!_searchModeActive` 조건으로 `renderDiff` / `startCountdownTimer` 차단
- `enterSearchMode()`: `_searchModeActive = true` 설정
- `exitSearchMode()`: `_searchModeActive = false` 해제 + countdown 재시작

### REQ2 — 요구 검색 ✓
- `buildSearchIndex()` 에 `ledger/reqs.jsonl` 로드 추가 (type='req' 항목)
- `_extractReqRefs()` 함수: `원장 대사:` 줄 포함 본문 전체에서 `R\d{3}` + `R001~R034` 범위 파싱
- `reqToPrompts` 맵: 요구 ID → 연결 프롬프트 ID 목록
- `searchIndex()` 에 req 항목 매칭 추가 (ID 정확 / 제목·분류 키워드)
- 커서 선택 시 `linkedPrompts` 하위 줄 표시

### REQ3 — 컬럼 개편 ✓
- 헤더 줄: `REQ  PRMPT  STEP  PR#  DESC`
- `renderSearchResult()` 재작성: 기존 역할/상태 → REQ/PRMPT/STEP/PR#/DESC
- `fmtStepCol()` 신규 export: `2(작업-16m)` | `10(Done-25h17m)` | `—`
- STEP 20분↑ 노랑, 45분↑ 빨강
- PR# = `#146`(sp) | `fork#334` | `relay#89`

### REQ4 — 범위·정렬 ✓
- `buildSearchIndex()` 새 로직:
  - 진행 중 (`pipelineCards`): 날짜 무관 전부
  - 완료: 오늘+어제 MMDD 필터 (어제 00:00 WIB 이후)
  - 정렬: 진행 중(stepMins 내림) → 완료(doneAt 내림) → 요구(ID 오름)

### REQ5 — 요약 줄 · Tab · 커서 · Enter ✓
- 요약 줄: `진행 n · 오늘 끝 n · 어제 끝 n`
- `Tab`: 진행 중만 / 전부 전환 (`_searchTabInProgOnly`)
- `↑` / `↓`: `_searchCursor` 이동
- `Enter`: 커서 없으면 첫 번째 선택 → 상세 줄 표시

## 테스트
- `tower-m2-1203-e.test.mjs` 8/8 (신규)
- `ci-watch-m2-1129-k.test.mjs` 모두 통과 (기존 하위 호환)
- `ci-watch-spec-guard.test.mjs` 8/8
- 전체 9/9 pass

## PR
https://github.com/CuriocityDevAi/curiocity-relay/pull/149
branch: fix/tower-search-columns

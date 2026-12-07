M2-1207-F · PR #209 · 대표 폴백 ✓ · prompt_ids 연결 ✓ · R074/R078/R080 표시 ✓ · 테스트 37/37

## 변경 내용

### 1. `reqs-view.mjs` — `pickRepPrompt` 대표 폴백 (REQ 1)
- `_promptSortKey(p)`: ID의 MMDD-LETTER 추출 (`M0-1207-B` → `"1207B"`)
- `pickRepPrompt`: 진행 중 없을 때 `byRecent` (MMDD-LETTER 역순) 적용
- 이전: 진행 중 없으면 `byStep` 정렬 → 없는 경우 항상 첫 번째
- 이후: 진행 중 없으면 ID 날짜 기준 최신 발부가 대표

### 2. `tower.mjs` — `prompt_ids` union + `--once` 수정 (REQ 2)
- `_makeStubPromptEntry(id, repoRoot)`: 인덱스 밖 프롬프트 → claim JSON에서 최소 stub 생성
- `mergePromptIdRefs(promptsByReqId, reqs, promptEntryById)`: `reqs.jsonl`의 `prompt_ids` 배열을 `promptsByReqId`에 합산 · 중복 제거 · `export`
- `collectData()`: `promptEntryById` 맵 구축 → `mergePromptIdRefs` 호출
- `--once` 모드: 기존에 `promptsByReqId` 미전달 버그 수정 → `buildSearchIndex` + `mergePromptIdRefs` 호출 추가
- 버전: `1.42` → `1.43`

### 3. 테스트 (`tower-reqs-format.test.mjs`)
- REQ 1 — `renderUnifiedReqRow — 진행 중 없으면 가장 최근 대표` 3건
  - done 프롬프트만 → 가장 최근 ID 가 대표
  - 진행 중 있으면 진행 중이 대표 (폴백 미발동)
  - 연결 0개 → PRMPT · STEP · PR# = `—`
- REQ 2+4 — `mergePromptIdRefs — prompt_ids union` 4건
  - `prompt_ids` 만 있는 요구 → 맵에 연결
  - R-ref + `prompt_ids` 양쪽 → 중복 없음
  - `entryById` 에 없는 `prompt_id` → 무시
  - 여러 req에 같은 prompt → 각 req에 독립 연결

## --once 캡처 (REQ 5)

```
R001(12-01)  P0  2!  M0-1206-B+1    설계심     ✓(Done 29h30m)     #188     자유 테스트 / 시나리오 테스트 두 모드
R074(12-07)  P0      M0-1207-B      설계심     ✓(Done 10h39m)     #197     타임라인 = 화면 단위 박스(화면 바뀌면 →,…
R078(12-07)  P0      M0-1207-L+6    설계심     시작중              #210     정답 값 확인 — 승인 때 화면 값을 정답지(…
R080(12-07)  P1      M2-1207-F+2    기타       시작중              #209     tower 요구·/검색 포맷 통일(REQ·PX·MT·PRM…
```

- R001: `M0-1206-B+1` (연결 근거: 원장 대사 R-ref · `M0-1206-A` 포함 2건)
- R074: `M0-1207-B` (연결 근거: `reqs.jsonl prompt_ids`)
- R078: `M0-1207-L+6` (연결 근거: `reqs.jsonl prompt_ids` 7건 · 최신 `M0-1207-L` 대표)
- R080: `M2-1207-F+2` (연결 근거: `reqs.jsonl prompt_ids` 3건 · 최신 `M2-1207-F` 대표) ← 8행 이후 순위이나 렌더 정상

## 테스트 결과

```
# tests 37  # pass 37  # fail 0
```

사전 존재 실패 5건 (`reqs-view.test.mjs`): M2-1207-E 이전 `🔴 0` 헤더 형식 기대값 — 이번 작업과 무관.

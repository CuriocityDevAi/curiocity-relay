PR #150 · 선택 강조 ✓ · Enter 상세 ①②③ ✓ · Esc ✓ · 덧칠 0 ✓ · 테스트 16/16

## 구현 내용

### REQ1: 선택·강조·끝 멈춤
- ↑↓/j/k/`\x1bOA`/`\x1bOB` → 요구 줄 → 진행 중 줄 → CI 결과 줄 순으로 한 줄씩 이동
- 선택 행 전체 반전 강조 (`\x1b[7m...\x1b[0m`) — 기존 `►` 마커 제거
- 끝 멈춤 수정: `computeShownReqsCount` 로 nReqs 계산 → `Math.min(total-1, cursor)` 클램프
- ci-watch-render.mjs: `selectedInProgIdx`·`selectedCiIdx` 파라미터 추가 → 진행 중/CI 행 반전

### REQ2: Enter 상세 화면 (덧칠 0)
- `_mainDetailActive = true` 시 `spinnerTickRender`·`tick`·`startCountdownTimer` 모두 차단
- `buildFinalLines()` 첫 줄에서 `_mainDetailActive` 체크 → `_prevLines.slice()` 그대로 반환
- 상세 내용: ① 9단계 경과(현재 단계 ageMin, 20분↑ 노랑, 45분↑ 빨강) ② 관계(PR·level·reason) ③ 오케 요약·Kyu 원문(text_versions)·프롬프트 제목
- ↑↓/PgUp/PgDn 스크롤(`_mainDetailScroll`)
- req 행 선택 시: 상세 패널 + 현재 화면 내 prompt 목록 표시

### REQ3: Esc 복귀·f 머리줄
- Esc: `exitDetailScreen()` → `_prevLines=[]` 후 `renderDiff` 재그림, 선택 위치 유지
- Esc(상세 없을 때): 커서·필터 초기화
- f: `[f] 분류: 손님화면 (3/8)` 형식으로 머리줄에 크게 표시

### REQ4: 검색 Enter·폭 테스트
- 검색 모드 Enter: 결과 항목 → `_mainSelectableData`에 임시 주입 → `enterDetailScreen()` 연동
- 테스트: `tower-m2-1203-f.test.mjs` 16개 (폭 112/130 pty 포함)

## 테스트 결과
- 신규 16/16 통과
- 전체 773/778 통과 (5개 pre-existing 실패 동일, 신규 실패 0)

## 파일
- `scripts/tower.mjs` v1.38
- `scripts/watch/reqs-view.mjs`: `computeShownReqsCount` export, 반전 강조, `[f]` 머리줄
- `scripts/watch/ci-watch-render.mjs`: `selectedInProgIdx`·`selectedCiIdx` 파라미터
- `scripts/test/tower-m2-1203-f.test.mjs`: 신규 (16개)
- `scripts/test/reqs-view.test.mjs`: ► → 반전 강조 업데이트

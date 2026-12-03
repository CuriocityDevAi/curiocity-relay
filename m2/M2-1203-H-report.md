PR #151 · 범례 ✓ · 한글 경고 5 ✓ · 거짓 경고 n→m(프롬프트 R-ref+source+PR# 인정) · 테스트 68/68

## 작업 요약

### REQ 1 — 범례 1줄
- `renderReqsSection` 머리줄 바로 아래 `범례: P0=최우선 P1=다음 P2·P3=나중 · ●=Kyu 재언급 횟수 · ⚠=원장 불일치` 삽입
- 폭 112/130 모두 이내 (실측 ~74 display)

### REQ 2 — 경고 한글화 5종
- `ANOMALY_KO` 맵 추가
- `renderRow`: 행 오른쪽 끝 `⚠큐 연결 없음` 등 한글 레이블
- `renderDetailPanel`: `anomalies` 파라미터 추가 → 상세 화면 `⚠한글레이블` 1줄

### REQ 3 — 거짓 경고 줄이기
- `extractReqRefsFromText(text)`: 단독 R번호 + 범위 `R001~R034` 추출 (순수 함수)
- `buildLinkedPrIdsFromEvents(events)`: reason 안 `#\d+`·`PR#` → linkedPrIds
- `scanExtendedIssuedIds(repoRoot, reqs)`: 큐 파일 이름 + 프롬프트 본문 R-ref + source 파일명 일치
- `collectReqsData`에서 위 두 함수 호출 → `linkedPrIds` 반환값에 포함
- `renderReqsSection`에서 `data.linkedPrIds` → `computeReqAnomalies` 전달

### REQ 4 — 필터 위치 항상 표시
- `renderHeader`: filterCat=null → `[f] 분류: 전체 (1/9)` 항상 표시
- 설계심 → `(2/9)`, POS → `(3/9)`, ..., 기타 → `(9/9)`

## 테스트 결과
- reqs-view.test.mjs: 57/57 (신규 16건: T-LEGEND, T-ANOMALY-KO, T-EXTRACT-REFS, T-BUILD-LINKED-PR, T-SCAN-EXTENDED, T-FILTER-TOTAL 등)
- reqs-view-finallines.test.mjs: 4/4
- reqs-check.test.mjs: 7/7
- 합계: 68/68

## 변경 파일
- `scripts/watch/reqs-view.mjs` — ANOMALY_KO, extractReqRefsFromText, buildLinkedPrIdsFromEvents, scanExtendedIssuedIds, collectReqsData, renderHeader, renderDetailPanel, renderRow, renderReqsSection
- `scripts/tower.mjs` — v1.38 → v1.39, 이력 추가
- `scripts/test/reqs-view.test.mjs` — 신규 16 테스트
- `specs/screens/tower.md` — CW-REQS 행 갱신, 이력 추가

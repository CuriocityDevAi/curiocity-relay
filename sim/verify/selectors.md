# sim/verify/selectors.md — v3 셸 셀렉터 표

> 기준: sim/core/shell/app.js · M0-1201-A v3 + M0-1201-B 패치
> 형식: 항목 → 셀렉터 → 셸 파일:줄

## 헤더 / 전역

| 항목 | 셀렉터 | 파일:줄 |
|------|--------|---------|
| 셸 헤더 | `#root header.hdr` | app.js:642 |
| 보내기 버튼 | `#btn-send` | app.js:650 |
| 승인 버튼 | `#btn-approve` | app.js:659 |
| 지금 코드 버튼 | `#btn-code` | app.js:654 |
| 제안 버튼 | `#btn-prop` | app.js:655 |

## 제안 띠 (propVer > 0 일 때만)

| 항목 | 셀렉터 | 파일:줄 |
|------|--------|---------|
| 제안 띠 | `[data-testid-banner="prop-banner"]` / `.prop-banner` | app.js:678 |
| 서버 overlay 배지 | `[data-testid-overlay="server-overlay-on"]` | app.js:682 |
| 빌드 없음 뱃지 (띠) | `[data-testid-prop-nobuild="1"]` | app.js:682 |
| 시계 빨리 감기 10s | `[data-testid-clock-ff="10"]` | app.js:687 |
| 시계 빨리 감기 30s | `[data-testid-clock-ff="30"]` | app.js:688 |
| 지금 코드 복귀 (띠) | `.prop-banner .clear-btn` | app.js:691 |
| ⚠️ 조건 | 위 clock-ff 버튼은 `proposal.data.serverOverlay` 있을 때만 렌더 | app.js:685 |
| ⚠️ M0-1201-B | 빌드 없는 제안을 선택해도 propVer 유지 · 띠에 "빌드 없음 — 지금 코드 유지" 표시 | app.js:905-923 |

## 제안 드롭다운 (propOpen=true 일 때)

| 항목 | 셀렉터 | 파일:줄 |
|------|--------|---------|
| 드롭다운 | `.popover.props` | app.js:766 |
| 제안 행 | `[data-testid-prop-row^="prop-"]` / `.prop-row` | app.js:770 |
| 행 — 빌드 없음 | `.prop-row.no-build` / `[data-has-builds="0"]` | app.js:770 |
| 행 — 빌드 없음 뱃지 | `[data-testid-prop-row-nobuild="1"]` | app.js:780 |
| 행 — 테스트 뱃지 | `.prop-row-badge.test` | app.js:782 |

## 경로 지도 (map-wrap)

| 항목 | 셀렉터 | 파일:줄 |
|------|--------|---------|
| 지도 섹션 | `section.map-wrap` | app.js:1244/1324 |
| 지도 타이틀 | `.map-title` (text: '경로 지도') | app.js:1236 |
| 경로 선택 버튼 | `#btn-path-toggle` / `[data-testid-path-toggle="map-path-toggle"]` | app.js:1212-1213 |
| 단계 모드 버튼 | `[data-testid-map-mode="mode-step"]` | app.js:1199 |
| 화면 모드 버튼 | `[data-testid-map-mode="mode-screen"]` | app.js:1203 |
| 접기/펼치기 버튼 | `[data-testid-map-collapse]` (값: "collapse"/"expand") | app.js:1229 |
| 접힌 요약 줄 | `[data-testid-map-summary="summary"]` | app.js:1246 |
| 박스 열 | `.map-boxes-row` / `[data-testid-map-row="row"]` | app.js:1251 |
| 박스 | `[data-testid-map-box^="box-"]` | app.js:1306 |
| 칩 | `[data-testid-map-chip^="chip-"]` | app.js:1283 |
| 걸은 칩 | `[data-testid-map-chip^="chip-"].walked` | app.js:1281 |
| 되돌아간 화살표 | `[data-testid-map-back^="back-"]` | app.js:1311 |
| 재방문 표시 | `[data-testid-map-revisit^="revisit-"]` | app.js:1310 |
| 경로 팝오버 | `.popover.paths` | app.js:733 |
| 경로 행 | `.path-row` | app.js:742 |

## 프레임

| 항목 | 셀렉터 | 파일:줄 |
|------|--------|---------|
| POS 프레임 섹션 | `section.frame[data-app="pos"]` | app.js:843 |
| CD 프레임 섹션 | `section.frame[data-app="cd"]` | app.js:843 |
| POS iframe | `iframe#frame-pos` | app.js:830-831 |
| CD iframe | `iframe#frame-cd` | app.js:830-831 |
| 크기 조절 손잡이 | `.resize-handle` / `[data-handle="pos"]` | app.js:838-839 |
| 화면 전체 버튼 | `#btn-screen-pos` / `#btn-screen-cd` | app.js:803-806 |
| 이름표 오버레이 | `.name-label` / `[data-testid-label="{testid}"]` | app.js:969-978 |

## 부품 옆 팝오버 (sel.length > 0 일 때)

| 항목 | 셀렉터 | 파일:줄 |
|------|--------|---------|
| 팝오버 | `[data-testid-bubble-popover="bubble-popover"]` | app.js:1027 |
| 팝오버 textarea | `#draft-popover` / `[data-testid-bubble-popover-input="bubble-popover-input"]` | app.js:1032-1033 |
| 닫기 버튼 | `[data-testid-bubble-popover-cancel="bubble-popover-cancel"]` | app.js:1043 |
| 달기 버튼 | `[data-testid-bubble-popover-save="bubble-popover-save"]` | app.js:1048 |
| ⚠️ v3 변경 | 하단 고정 `.sel-bar` / `#draft` 제거됨 — 팝오버로 대체 | app.js:594-595 |

## 단계 기록 / 말풍선 목록

| 항목 | 셀렉터 | 파일:줄 |
|------|--------|---------|
| 단계 기록 섹션 | `section.steps-wrap` | app.js:1415 |
| 단계 카드 | `[data-step="{n}"]` / `[data-testid-step="step-{n}"]` | app.js:1395 |
| 요약 섹션 | `section.summary` | app.js:1490 |
| 말풍선 항목 | `[data-testid-bubble^="bubble-"]` / `.bubble-item` | app.js:1437 |
| 수정 버튼 | `[data-testid-bubble-edit^="edit-"]` | app.js:1453 |
| 삭제 버튼 | `[data-testid-bubble-del^="del-"]` | app.js:1457 |
| 인라인 편집 textarea | `[data-testid-bubble-edit-input^="edit-input-"]` | app.js:1469 |
| 인라인 저장 버튼 | `[data-testid-bubble-edit-save^="edit-save-"]` | app.js:1474 |
| 인라인 취소 버튼 | `[data-testid-bubble-edit-cancel^="edit-cancel-"]` | app.js:1479 |
| ⚠️ v3 변경 | `button[data-action="edit/delete"]` 없음 — `data-testid-bubble-*` 사용 | — |

## 되돌리기 토스트

| 항목 | 셀렉터 | 파일:줄 |
|------|--------|---------|
| 토스트 | `[data-testid-undo-toast="undo-toast"]` | app.js:1513 |
| 되돌리기 버튼 | `[data-testid-undo="undo-btn"]` | app.js:1515 |

## 상태 (window.__shell_state__)

| 키 | 설명 |
|----|------|
| `config` | sim-config.json 로드 여부 |
| `steps` | 기록된 단계 배열 |
| `currentStep` | 현재 단계 번호 |
| `sel` | 선택된 부품 목록 (팝오버 조건) |
| `bubbles` | 말풍선 목록 |
| `propVer` | 현재 제안 버전 (0=지금 코드) |
| `proposals` | 제안 배열 |
| `mapMode` | 'step' \| 'screen' |
| `mapOpen` | 지도 펼침 여부 |
| `editingBubbleId` | 인라인 편집 중인 말풍선 id |
| `undoBubble` | 삭제 되돌리기 대기 말풍선 |
| `armed` | 'send' \| 'approve' \| null |

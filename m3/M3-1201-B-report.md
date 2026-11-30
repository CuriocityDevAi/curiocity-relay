Kyu처럼(v3) ✓ 31 / ✕ 3 · 진짜 빠진 것 <A-noscroll · G-banner · G-clock-skip>

# M3-1201-B — "Kyu처럼" 대본 v3 맞춤 리포트

실행일시: 2026-12-01 KST  
조립본: ~/curiocity-live/sim-out/meros-pos-cd/ (d9aaf0f · M0-1201-A v3)  
스크린샷: ~/curiocity-live/verify/2026-11-30T18-59-15/  
커밋: f9616c21d (relay main)

---

## 대본 수정 내역 (M3-1201-B)

| 항목 | 이전 (오류) | 수정 (v3 실제) | 셸 파일:줄 |
|------|------------|---------------|-----------|
| E-attach | `#draft` (sel-bar) | `#draft-popover` (부품 옆 팝오버) | app.js:1032 |
| E-edit | `button[data-action="edit"]` | `[data-testid-bubble-edit^="edit-"]` | app.js:1453 |
| E-delete | `button[data-action="delete"]` | `[data-testid-bubble-del^="del-"]` | app.js:1457 |
| D-selbar | `.sel-bar` (v3 제거) | `[data-testid-bubble-popover="bubble-popover"]` | app.js:1027 |
| B-qris | success 화면에서 QRIS 탐색 | Checkout 화면에서 QRIS 먼저 시도 | — |
| G-ask-phone | Sell 화면에서 체크 | 결제 완료 흐름 후 확인 | — |
| G-clock-skip | 조건 무시 | `proposal.data.serverOverlay` 조건 명시 | app.js:685 |
| H-resize | CSS `resize:both` 가정 | `.resize-handle[data-handle="pos"]` 드래그 | app.js:838-839 |

---

## 전체 항목 (34개)

| 항목 | 결과 | 비고 |
|------|------|------|
| A-pos | ✓ | POS Sell 타일 |
| A-cd | ✓ | CD Welcome |
| A-sidebyside | ✓ | POS 왼쪽 · CD 오른쪽 |
| A-noscroll | ✕ | scrollHeight=1090 (기준 920) |
| B-qris | ✓ | QR 표시 (Checkout 화면) |
| B-payment-successful | ✓ | |
| B-cd-follows | ✓ | |
| C-jump | ✓ | |
| C-cd-route | ✓ | |
| D-frame-label | ✓ | |
| D-selbar | ✓ | 팝오버에 명칭 표시 (v3) |
| E-attach | ✓ | |
| E-edit | ✓ | |
| E-delete | ✓ | |
| E-inbox | ✓ | sim-inbox 파일 생성됨 |
| F-dropdown | ✓ | |
| F-overlap | ✓ | 25행 겹침 없음 |
| G-banner | ✕ | 띠 미노출 |
| G-ask-phone | ✓ | 결제 완료 후 Ask Phone 확인 |
| G-clock-skip | ✕ | serverOverlay 있으나 버튼 미노출 |
| G-key0 | ✓ | |
| I-map-head | ✓ | 지도 머리 요소 모두 존재 |
| I-map-chips | ✓ | chip 27개 |
| I-map-collapse | ✓ | 접기/펼치기 정상 |
| I-map-screen-mode | ✓ | 화면 모드 전환 정상 |
| I-popover-visible | ✓ | 부품 옆 팝오버 노출 |
| I-no-legacy-selbar | ✓ | sel-bar 0개 (v3 정상) |
| I-popover-attach | ✓ | ⌘Enter 저장 정상 |
| I-inline-edit | ✓ | 인라인 textarea 노출 |
| I-inline-save | ✓ | ⌘Enter 저장 정상 |
| I-undo-toast | ✓ | 되돌리기 토스트 노출 |
| I-undo-restore | ✓ | 말풍선 복원 정상 |
| H-resize | ✓ | 822→884px (.resize-handle 드래그) |
| H-clip | ✓ | |

✓ 31 / ✕ 3 (총 34)

---

## ✕ 3건 — "대본 문제 아님 · 화면에 정말 없음" 근거

### 1. A-noscroll ✕ — scrollHeight=1090

**원인**: v3 에서 `section.map-wrap` (경로 지도) 추가 → 셸 전체 높이가 1440×900 에서 1090px.  
**셸 근거**: app.js:1137 `renderMap()` 함수 — section.map-wrap 렌더. v3 이전에 없던 UI 영역.  
**판단**: 화면에 정말 없음 — 지도 섹션 추가로 레이아웃이 900px 초과. 스크롤 없음 조건 미달성.

### 2. G-banner ✕ — 제안 띠 미노출

**원인**: 현재 로드된 제안 3개 모두 `builds.pos` / `builds.cd` 없음.  
`switchPropIframes()` 에서 builds 없으면 `state.propVer = state.propIframeVer`(=0) 으로 리셋 → `render()` 호출 → banner 렌더 조건 `propVer > 0` 불충족.  
**셸 근거**: app.js:916-920  
```js
state.cdStatus = '제안 "' + ... + '" 에 빌드가 없어서 전환 생략';
state.propVer = state.propIframeVer;  // ← propVer 리셋
render();
return;
```
**확인**: `GET /sim-config.json` → proposals[0,1,2] 모두 builds 필드 없음.  
**판단**: 화면에 정말 없음 — 빌드 없는 제안은 propVer가 리셋되어 띠가 렌더 안 됨.

### 3. G-clock-skip ✕ — 시계 빨리 감기 버튼 미노출

**원인**: proposal[1](P-1130-1718) 에 `data.serverOverlay=true` 존재하나, builds 없음 → G-banner 와 같은 이유로 propVer 리셋됨 → 버튼 렌더 조건 `hasOverlay && propVer > 0` 불충족.  
**셸 근거**: app.js:685 `hasOverlay ? h('button', { 'data-testid-clock-ff': '30' }, ...) : null`  
**판단**: 화면에 정말 없음 — builds 없어 prop 전환 자체가 취소, 버튼 렌더 기회 없음.

---

## 신규 추가 파일

- `sim/verify/selectors.md` — v3 셸 전체 셀렉터 표 (항목 → 셀렉터 → app.js 줄 번호)

---

## Playwright 테스트 결과

11 passed (37.6s) · 0 failed (11/11 테스트 케이스)

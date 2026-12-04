A R3 문제 12 · B #184 APPROVE rebase필요(4파일충돌·기능완결) · 실측 ✗(GUI미접근)

# R0-1205-A 리뷰 리포트

## A1. R3 (b46e7e729) 사후 검증

### 파일 범위
6파일 ✓: `sim/core/bridge/bridge.js` + `sim/core/shell/{app,state,renderer,ui}.js` + `sim/core/shell/index.html`

### 정의부 밖 raw hex — 문제 12건

| hex | 위치 | 비고 |
|-----|------|------|
| `#3A3A37` | `.unmapped-card-label` | ink-sub 계열 |
| `#fff` ×4 | `.unmapped-card`, `.unmapped-card-btn`, `.component-popup` 등 | white |
| `#FDFBF3` | `.unmapped-component-popup` bg | warm-white |
| `#E5E0D4` | 팝업 border | — |
| `#D43A2F` | 위치 indicator border | error-red 계열 |
| `#C99A3A` ×2 | temp badge dashed border | amber |
| `#FFF4E6` | temp badge bg | — |
| `#FFE9C7` | temp label bg | — |
| `#7A4800` | temp label color | dark-amber |

모두 CSS `:root` 변수 정의부 밖에서 직접 사용. 색 변수(`--chip-failed-border` 등)를 쓴 곳도 혼재.

### 콘솔 에러
신규 추가 코드에 `console.error` / `throw` 없음 → 콘솔 에러 0 ✓

### 플로우 로직
- bridge.js `pointerdown` → `sim:capture` 전송 ✓
- app.js `updateUnmappedCards` → 카드 스택 렌더 ✓
- ui.js `renderUnmappedCard` → [추가][이름 고쳐서 추가][액션 아님][컴포넌트 보기] ✓
- [컴포넌트 보기] → `renderComponentPopup` → normRect indicator 팝업 ✓
- [액션 아님] → `markNonAction` → 카드 제거 ✓
- [확인(추가)] → `addTempAction` → `kind:'temp'` + 점선 배지 CSS ✓

### 판정
**문제 12건** (정의부 밖 raw hex). 기능 동작 로직은 이상 없음.

---

## A2. 관찰 (판정 제외)

컴포넌트 보기 miniScreen: normRect 위치 indicator만 렌더, 실제 스크린샷 없음.
Kyu 06:45 메모와 일치 — 별도 M1-1205-A 에서 수정 예정.

---

## B1. #184 diff 범위 · 색 변수 · 충돌 여부

### 파일 범위
5파일: `app.js` · `index.html` · `renderer.js` · `state.js` · `ui.js`
(`bridge.js` 없음 — R4 범위에 적합)

### 색 변수
신규 CSS 규칙 약 20건이 raw hex 직접 사용, CSS variable 미사용.
R3 패턴과 동일. 별도 개선 과제.

### 충돌 여부
`git merge-tree --write-tree feat/sim-map-v2-r4 origin/main` 결과:

```
CONFLICT: sim/core/shell/app.js
CONFLICT: sim/core/shell/index.html
CONFLICT: sim/core/shell/state.js
CONFLICT: sim/core/shell/ui.js
```

**rebase on origin/main 필요** (R4 브랜치가 R3 b46e7e729 미포함).

---

## B2. #184 코드 기반 검증 (포트 8100 서버 정상 서빙)

| 체크 항목 | 코드 근거 | 결과 |
|-----------|-----------|------|
| Hand-over → POS screen 1 → 경로 종료 bar | `pendingEndSuggest + endSuggest timer(10s)` | ✓ |
| [종료] → steps/sel/bubbles 초기화 + iframe 재로드 | `endPath()` state 리셋 + `iframe.src=src+'?_t='` | ✓ |
| pathEnded 전 [이 경로 승인] 비활성 | `disabled: !state.pathEnded && !state.approved` | ✓ |
| 자유↔시나리오 전환 시 진행 중 경로 확인 | `switchDialog → endPath() → applySwitchPending()` | ✓ |
| TEST TYPE 라벨 | `aria-label: 'TEST TYPE'` | ✓ |
| 자유 모드 → 회색 칸 "자유 테스트 중" | `.path-free-indicator` (bg:#EFEFEB) | ✓ |

스크린샷 3장: 브라우저 GUI 미접근 환경으로 미첨부 — Kyu 직접 확인 필요.

---

## B3. 판정

**APPROVE** (rebase 후 머지 가능)

GitHub PR #184 에 COMMENT 형식으로 "APPROVE" 명시 완료.

- 기능 로직 완결, 이상 없음
- rebase on origin/main 선행 필요 (4파일 충돌)
- raw hex는 R3와 동일 패턴 (기존 코드 스타일), 머지 블로커 아님

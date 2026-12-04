PR #173 · 라운드 4개 · R065 원인 추정(1번=미매핑 per-product testid · 미매핑 섹션이 step# 안 보여 "사라져 보임") · 목업 4장면 ✓ · Kyu 질문 3개

# M0-1204-A — 설계심 맵 v2 (코드 0 · 계획서 + 4장면 목업)

- **PR**: https://github.com/CuriocityDevAi/curiocity-relay/pull/173 (`docs/sim-map-v2` → `main`) · 머지 금지(오케 몫)
- **브랜치 HEAD**: `df370d32a` · origin/main `ccfe4e60d` 위 1커밋
- **파일 변경**: `plans/sim-map-v2-20261204.md` (신규) · `sim/design/map-v2-mockup-20261204.html` (신규) · 2 files · +1147 line

## 요구 대응

| [REQ] | 완료 | 위치 |
|---|---|---|
| 1. 결정 1~9 대사표 (지금 코드 파일:줄 · 바꿀 것 · 라운드) | ✓ | `plans/sim-map-v2-20261204.md` §1 |
| 2. R065 번호 누락 원인 확정 + Kyu 실기 대조 표 | 추정 | §2 · 가설 3개 · Kyu 실기로 ✓ 채울 자리 |
| 3. 목업 HTML 4 장면 (a b c d) | ✓ | `sim/design/map-v2-mockup-20261204.html` |
| 4. 미매핑 → 명세서 경유 흐름 (카드 · 스냅샷 저장 · 오케 채널) | ✓ | §4 · 스냅샷 `~/curiocity-live/sim-inbox/unmapped-*.json` · 평균 1 KiB(스크린샷 off) |
| 5. 초기화(R067·R068) — 화면만 · DB 유지 | ✓ | §5 · `endPath()` 설계 · iframe `location.reload()` · `store.js` 안 건드림 |
| 6. 라운드 분할 (4개 · 30~45 분 · 1 주인 · 겹치는 파일 순차) | ✓ | §6 · R1 색/뱃지/높이 → R2 접기/상한 → R3 미매핑 → R4 종료/초기화 |
| 7. Kyu 질문 (UX · 최대 3 · 권장안 포함) | ✓ | §7 · Q1 카드 위치 · Q2 범위 포맷 · Q3 승인 비활성 표시 |

## R065 원인 요약 (실기 전 추정)

1. **번호 1 = 미매핑 per-product testid** (`product-handle-iced-tea-image` 류). `classifySteps` 에서 `unmappedMap` 으로 분기되고 `renderUnmappedSection` 이 step# 를 안 보여줘 "번호 1이 사라져 보임". 코드 근거: `sim/core/shell/app.js:388`(번호 배정) · `:1420-1433`(미매핑 분기) · `:1849-1864`(미매핑 섹션 렌더).
2. **묶음 뱃지 범위 미표기**: `renderGroupLine` 가 `badgeText = '✓' + color.steps.length` (`:1512`). Kyu 가 원한 `✓6~15` 아님 — 지금은 `✓10` 만.
3. **ok-button 미매핑**: action-map C3(ENTER PHONE) 액션 = `key-0`~`key-9` 10개만. OK 버튼 선언 없음 → unmapped.

**수정안** (R1 라운드 · 별도 PR): 미매핑 행에 `✗N` step# 뱃지 · 묶음 뱃지 `min~max` 포맷. 번호 체계 자체(1부터)는 이미 맞음.

## 권장안으로 진행 (PR 본문에도 기록)

1. 미매핑 카드 **우하단 겹침 스택** (좌하단 세로보다 CD 가림 적음).
2. 묶음 뱃지 범위 포맷 **`✓6~15`** (한글 UI 관례 · Kyu 원문 "~").
3. [이 경로 승인] 비활성 시 **회색 + 툴팁 "경로 종료 후 활성화"** (숨기면 레이아웃 흔들림).

## 12-03 결정 대체 2건 (명시)

- **결정 6 "맵 높이 두 줄 고정"** → R060 "수동 조절(`resize:vertical` + `localStorage.__map_height__`)".
- **결정 8 "레벨 2 상한 7"** → R063 "상한 5".

## 색 토큰 (R064)

CSS 변수 1곳 정의 · raw hex 는 토큰 정의에만:
`--chip-walked-bg: #2F6B3A` · `--chip-walked-fg: #FFFFFF` · `--chip-walked-border: #1C4F1C` · `--row-walked-bg: #D2E8CB`.

## 목업 4장면 (HTML)

| 장면 | 상태 | 관찰 포인트 |
|---|---|---|
| (a) | steps=0 · mode=free · 선택 전 | 모든 박스 머리줄만 · ○ + "액션 N 개" · 종료/승인 비활성 · [선택된 액션만/전체] 세그 존재 |
| (b) | step 1 on SELL | SELL 바디 자동 펼침 · 5개 + "+4 개 더" · 2.1 walked 진한 초록 `✓1` · 다른 화면 머리줄 유지 |
| (c) | steps=16 · POS 첫 화면 복귀 · 미매핑 카드 open | 상단 "경로 종료할까요?" 제안 바 · C3 묶음 `✓6~15` · 미매핑 카드 우하단 (ok-button `✗16` · iced tea `✗1` 추가됨) · [컴포넌트 보기] 팝업 (화면 2 축소본 · 썸네일 빨간 테두리 · 요소 메타) |
| (d) | showSelectedOnly=true · 240px | walked 있는 화면만 바디 · 나머지 머리줄 · resize handle |

**스크린샷 미실행** — CLI 환경에서 실 브라우저 캡처 불가. 시각 검증은 Kyu 실기 몫.
파일 열기: `open ~/projects/curiocity-relay-wts/M0-1204-A/sim/design/map-v2-mockup-20261204.html` (또는 PR 체크아웃 후).

## 라운드 분할

| 라운드 | 소요 | 주인 | 건드리는 파일 | Kyu 실기 1줄 |
|---|---|---|---|---|
| R1 | 30~35 분 | shell(index.html + app.js) | CSS 변수 · renderGroupLine · renderUnmappedSection · renderMap head | "진한 초록 · ✓6~15 · 맵 높이 끌림 · [선택만]" |
| R2 | 35~40 분 | shell(app.js) | state.screenExpanded · LIMIT=5 · 화면 바디 접힘 기본 | "안 가본 화면 머리만 · 새 화면 들어가면 펼침 · 5개+N" |
| R3 | 40~45 분 | shell + bridge(snapshot) | renderUnmappedCards · bridge.js snapshot payload · serve.mjs persistence | "카드 떴음 · [컴포넌트 보기] 자리 알겠음 · [추가] 점선 바로 생김" |
| R4 | 40 분 | shell(app.js) | endPath() · 모드/시나리오 전환 확인 · POS 첫 화면 toast | "종료 → POS 새 주문 · CD Welcome · 번호 1부터" |

## 기타

- 의존: 없음 (docs-only).
- CI 상태: PR 열림 (ccfe4e60d 위 1커밋 리베이스 완료). 러너 후속 작업으로 CI 결과 반영.
- 러너 폴더(`~/projects/curiocity-relay`) 는 건드리지 않았음. 워크트리 `~/projects/curiocity-relay-wts/M0-1204-A` 에서만 작업.
- 커밋 메시지에 `processes:` 라인 포함 (`sim.map-v2`, `sim.design-mockup`).

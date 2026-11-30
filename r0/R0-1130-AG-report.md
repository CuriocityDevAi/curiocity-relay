# R0-1130-AG 설계심 갭 감사 리포트

갭 6건(v1 필수 4 · 나중 2) · 손님 화면 막힘 serve.mjs:258 alias 더블경로 → JS대신 HTML 반환 · 이름 표시 sel-bar 패널 내 (names 테이블 등록 testid에만)

---

## 대사표

| # | 요구 원문 | 시안 | 구현 | 근거 | v1 필수 |
|---|-----------|------|------|------|---------|
| 1 | 15:50 — POS·CD 나란히 | POS 820×500 · CD 520×500 → 가로 합 1340px ≤ 1440px 한 화면 | POS 1194×834 · CD 820×1180 → 가로 합 2014px > 1440px → flex-wrap 세로 쌓임 | 스크린샷 01·06·07·08; `shell/index.html:44` `.frames{flex-wrap:wrap}` | ✅ |
| 2 | 13:50 · 15:50 — 손님 화면(CD) 실제 가동 | CD 섹션에 번호 입력 화면 시뮬레이션 | CD iframe 완전 블랭크(노란 스플래시 고착) · 시크릿창 동일 | 스크린샷 03·04; console-logs.json `"Unexpected token '<'"` × 10건 | ✅ |
| 3 | 15:50 — Shift+클릭 1개 선택 시 **공식 명칭** 표시 | sel-bar: `ko` bold + `code` 모노 + `where` | sel-bar: names 테이블 등록 testid는 ko/code/where 표시 ✓ · 미등록 testid는 raw testid(예: `cd-preview-edge-strip · pos`) 표시 | shift-click-logs.json `"selBar text: 말풍선 대상…cd-preview-edge-strip · pos"`; `shell/app.js:583-590 nameOf()` | ✅ 부분 |
| 4 | 13:57 — 제안 선택 시 화면·값 실제 변화 + 강조 | 제안 보기: 칩 텍스트 변화 `번호 받음` → `번호 받음 · Budi` + 황금 하이라이트 | propVer 상태 변경·버튼 활성화만; iframe에 `sim:patch` 미전송 → 화면 불변; summary 패널은 "제안 ▾에서 버전을 고르면…" 고정 텍스트만 | 스크린샷 07·08 (POS 화면 동일); shift-click-logs.json `POS body has patch overlay: true`는 bridge.js overlay 초기화 div이고 실제 패치 아님; `shell/app.js:648-663 renderSummary()` | ✅ |
| 5 | 13:57 · 시안 `오케 정리 · 바뀐 점` | 단계 말풍선 클릭 → 그 단계 AI 요약 카드 · 전/후 비교 | 패널 존재; 말풍선 있어도 `summaryKo` 텍스트 표시 없음; proposals는 `setExpect/setMeta` 모델 패치 형식 (시각 diff 형식 아님) | `shell/app.js:659-663`; proposals 디렉토리 `P-1130-1718-v1.patch.json` op='setExpect' | ❌ 나중 |
| 6 | 15:50 ⑤ — 상단 말풍선 ON/OFF 토글 | `{{ armedMsg }}` armed 상태 표시만 (토글 없음) | 미구현 (셸·시안 모두 없음) | `shell/app.js` · `shell/index.html` 전체 | ❌ 나중 |
| — | 15:51 — 화면 가로·세로 비율 마우스로 끌어 변경 | `resize:both` 모서리 끌기 | `section.frame { resize:both }` → 구현됨 | `shell/index.html:47` | ✅ |
| — | 15:50 — 경로 고르면 드롭다운 닫힘 | 경로 선택 후 `pathOpen=false` | `state.pathId = p.id; state.pathOpen = false` | `shell/app.js:485` | ✅ |
| — | 13:57 — 단계 클릭 시 그 단계로 점프 | 단계 카드 클릭 → 서버 상태 복원 + replay | `jumpToStep(n)` 구현됨 | `shell/app.js:245-281` | ✅ |
| — | 말풍선 보내기 (오케에게 보내기) | ⌘O + Enter / 버튼 클릭 | POST `/sim/inbox` 구현됨 | `shell/app.js:284-301` | ✅ |
| — | 승인 | ⌘A + Enter / 버튼 클릭 | POST `/sim/approvals` 구현됨 | `shell/app.js:303-311` | ✅ |

---

## 갭 상세

### G1 — POS·CD 세로 배치 [v1 필수]
- **요구**: "상단 POS·손님 화면은 나란히" (v1 필수)
- **시안**: POS `flex:none;width:820px` · CD `flex:none;width:520px` → 합 1340px ≤ 1440px 뷰포트 → 한 행
- **구현**: POS 1194×834 · CD 820×1180 → 합 2014px > 1440px → `.frames{flex-wrap:wrap}` 에 의해 세로 쌓임
- **수정방향**: `sim/apps/meros-pos-cd/sim.config.json` 의 `pos.size` 를 `{w:820,h:500}`, `cd.size` 를 `{w:520,h:500}` 으로 조정하거나 셸 초기 뷰포트를 더 작게 클램프

### G2 — 손님 화면(CD) 시작 안 됨 [v1 필수]
- **요구**: "실제 POS·CD 나란히"에서 CD가 실제 화면 보여야 함
- **구현**: CD iframe이 노란 스플래시에 고착; 시크릿창 동일
- **콘솔 근거**: `"Unexpected token '<'"` × 10건 (console-logs.json `src:cd-direct`)
- **root cause**:
  - `cd/index.html` JS 번들 경로가 `/customer-display-web/cd/_expo/…` 형식
  - `serve.mjs:258` 처리: `sub = urlPath.replace(/^\/customer-display-web/, '')` → `/cd/_expo/…`
  - `safeJoin(OUT_DIR/cd, '/cd/_expo/…')` → `OUT_DIR/cd/cd/_expo/…` (더블 경로 · 존재 안 함)
  - fallback: `serveFile(res, OUT_DIR/cd/index.html)` → HTML 200 반환
  - 브라우저가 JS 위치에 HTML을 받으므로 파싱 실패 → React Native Web 초기화 불가
- **수정방향**: `serve.mjs:258` → `urlPath.replace(/^\/customer-display-web(\/cd)?/, '')`

### G3 — Shift+클릭 이름 표시 부분 구현 [v1 필수]
- **요구**: "하나만 선택하면 그 컴포넌트의 공식 명칭을 보여줘"
- **구현**: sel-bar에서 `nameOf(app, testid)` → names 테이블 조회 → ko/code/where 렌더 ✓
- **갭**: testid가 `pos.json`/`cd.json` 에 등록 안 된 경우 raw testid 표시 (예: `cd-preview-edge-strip`)
- **실증**: `selBar text: "말풍선 대상 · 1단계 · 1개 선택\ncd-preview-edge-strip · pos"`
- **Kyu 지적 "반영 안됨"의 원인 추정**: CD 시작 불가 → CD 요소 선택 불가 · POS에서 선택해도 names 미등록 testid 클릭 시 raw testid만 보임
- **수정방향**: `names/pos.json` · `names/cd.json` 커버리지 확인·보강

### G4 — 제안 선택 시 화면 visual diff 없음 [v1 필수]
- **요구**: "제안을 고르면 화면·값이 실제로 바뀌고 바뀐 곳이 강조"(13:57); v1 범위 "제안 비교(0/1)"
- **시안**: 제안 선택 시 POS 칩 텍스트 `번호 받음` → `번호 받음 · Budi` + 황금 아웃라인
- **구현**: `propVer` 변경·버튼 활성화; iframe에 `sim:patch` 미전송 → POS 화면 불변
  - `renderSummary` 는 proposals 있으면 "제안 ▾에서 버전을 고르면 비교가 여기에 올라와." 고정
  - `proposals/P-1130-1718-v1.patch.json` 은 `op:setExpect/setMeta` (모델 패치 형식; 시각 오버레이 아님)
- **수정방향**: proposals에 `op:text/highlight` 형식 visual patch 항목 추가, 셸에서 propVer 선택 시 iframe에 `sim:patch` 전송하는 코드 추가 (`shell/app.js render()` 내)

### G5 — 단계별 AI 요약 카드 미구현 [나중]
- 오케 정리 패널은 존재하지만 말풍선 → AI 요약 diff 연동 없음
- proposals가 model 패치 형식이므로 시각 카드 렌더 불가
- 23:20 v1 미룸 항목과 연관

### G6 — 말풍선 ON/OFF 토글 없음 [나중]
- 15:50 ⑤ 요구 항목; 시안에도 없고 구현에도 없음
- 23:20 v1 필수 목록에 미포함 → 나중

---

## 스크린샷 목록
| 파일 | 내용 |
|------|------|
| `01-main-initial.png` | 설계심 초기 — POS 로드, CD 블랭크(노란), 세로 배치 |
| `02-incognito-initial.png` | 시크릿창 — 동일 (CD 블랭크 재현) |
| `03-cd-direct.png` | CD `/cd/index.html` 직접 접근 — 노란 스플래시 고착 |
| `04-cd-direct-after-reload.png` | CD 리로드 후 — 동일 블랭크 |
| `05-mockup.png` | 시안 HTML (`Main.dc.html`) — template 미처리 raw 텍스트 (support.js 없음) |
| `06-after-shift-click.png` | Shift+클릭 직후 — POS 에 `cd-preview-edge-strip` 오렌지 아웃라인 |
| `07-prop-btn-click.png` | 제안 버튼 클릭 — `제안 1` 활성화, POS 화면 불변 |
| `08-after-proposal-select.png` | 키 `1` 로 제안 선택 — POS 화면 불변, visual diff 없음 |

---

## 보조 로그
- `evidence/console-logs.json` — CD `"Unexpected token '<'"` × 10, POS `[pos-screen] drop: order_id null`
- `evidence/shift-click-logs.json` — selBar 가시성 true, selBar 텍스트, propVer 전환, CD body len=2425 (스플래시 HTML)

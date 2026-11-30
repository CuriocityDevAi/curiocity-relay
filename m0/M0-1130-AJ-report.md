CD Unmatched 원인 iframe 을 /cd/index.html 로 열어 expo-router baseUrl(/customer-display-web) 과 안 맞음 — iframe 을 /customer-display-web/ 로 열도록 sim.config.json 의 apps[].mountPath + iframeUrlFor() 통일로 해소 · POS↔CD 연동 됨 (CD 가 Welcome → 폴링 → fake server state 변동 따라감) · 목록 겹침 0 됨 (bounding box 검사 통과) · 말풍선 수정·삭제·⌘Enter 됨 · 재현 대본 E2E 5/5 pass

# M0-1130-AJ — Kyu 실사용 4건 재현 · 리포트

## 요약
- 상태: 전체 **녹색 · 5/5 AJ 신규 · 20/20 shell E2E 전체**
- push: `f74a249cd` → `origin/main`
- worktree: `~/projects/curiocity-relay-wts/M0-1130-AJ` (detached)

## 근본 원인 (REQ 1 CD Unmatched Route)
- 지금까지 iframe 은 `/cd/index.html?_t=…` 로 열렸다. 그러나 CD 빌드의
  `app.config.ts` 는 `experiments.baseUrl = "/customer-display-web"` 이므로
  expo-router 는 현재 pathname (`/cd/index.html`) 에서 baseUrl 을 못 벗겨 내
  어떤 route 와도 안 맞음 → **Unmatched Route**.
- 실측 (서버 8095):
  - `GET /customer-display-web/`            → **Welcome** (OK)
  - `GET /customer-display-web/index.html`  → Unmatched Route
  - `GET /customer-display-web/cd/`         → Unmatched Route
  - `GET /cd/index.html`                     → Unmatched Route

## 수정 (파일:줄)
- `sim/apps/meros-pos-cd/sim.config.json` — 어댑터가 각 앱의 iframe 열림 URL 을
  `apps[].mountPath` 로 선언. CD = `"/customer-display-web/"`.
- `sim/core/shell/app.js:19-29` — `iframeUrlFor(app)` 추가. `mountPath` 가 있으면
  그 값 자체를 iframe URL (index.html 안 붙임), 없으면 기존 `/<app.id>/index.html`.
- `sim/core/shell/app.js:renderFramesInto` · `switchPropIframes` — `iframeUrlFor()`
  로 통일. reloadFrames 는 `data-src` 를 그대로 쓰므로 자동으로 따라간다.
- `sim/core/shell/app.js:35` — `SHELL_BOOT_VER` 를 `M0-1130-AJ` 로 올려 Kyu
  브라우저 프로필의 묵은 CD 토큰 자동 리셋.

## REQ 2 POS↔CD 연동
- CD 가 사실은 Welcome 조차 못 뜨던 것이 원인. 이제 Welcome → `cd-sync.tsx` 가
  `/customer-display/snapshots/active` 를 1초 폴링 → POS 가 fake server state 를
  바꾸면 CD 가 따라감 (장바구니/번호 입력/영수증 등 각 화면).
- 재현 스크린샷 (`aj-1-sidebyside-welcome.png`) 에서 CD 는 이미 phone 번호 입력
  화면을 표시 중 (POS active register-session · entering 스냅샷 반영).

## REQ 3 경로 목록 겹침 0
- `sim/core/shell/index.html` — 상단 `.path-toggle` 과 드롭다운 `.popover.paths
  .path-row` 모두 `grid-template-columns: max-content | minmax(0,1fr) |
  max-content (| max-content)` 로 교체. ID 는 mono + 배경 상자로 다른 칸과 시각
  분리.
- E2E `(c)` : bounding box 비교 → 수평 겹침 0 통과 · 드롭다운 각 row id ↔ title
  ↔ status 겹침 0 통과.

## REQ 4 상단 경로 ↔ 하단 단계 기록
- 상단 path-wrap 에 **"고른 목표 경로"** 라벨 (11px, 회색). 하단 steps 헤더에
  **"실제로 한 것 · 단계 기록 · … · 위 '고른 목표 경로' 와 비교"** 라벨.
- 각 단계 카드 하단에 ✓/✕/— 표시 (당장은 cell 매핑 테이블이 없으므로
  n > cells.length 일 때만 "✕ 경로 밖", 그 외 "— 매핑 보류" · Kyu 디자인 확정
  뒤 확장).
- 드롭다운 바닥에 선택된 경로의 cells 시퀀스를 표시, 현재 step 만큼 **굵게 파란색**
  으로 "걸은 칸" 표식. `serve.mjs` 가 `/sim-config.json` 응답에 `cells` 포함.

## REQ 5 말풍선 수정·삭제·단축키
- 단 말풍선 각 항목에 **수정 · 삭제** 버튼 추가 (`data-testid-bubble-edit` ·
  `data-testid-bubble-del`).
- 보낸 뒤 수정 → `dirty=true` → "수정됨 — 다시 보내기 필요" 라벨 (주황).
- 입력칸에서 **⌘Enter = 말풍선 달기**. 입력칸 밖에서 **C = draft textarea 포커스**
  (Figma 관례 · 선택된 대상이 있어야).
- 도움말 줄에 C · ⌘Enter 안내 추가. 말풍선 달기 버튼 라벨에 ⌘Enter 표기.

## REQ 6 [오케에게 보내기] 버그
- 과거 payload: `{ bubble: null, selection: [] }` (draft 가 저장 후 비워져 있었기
  때문).
- 수정 payload: `{ bubble, selection, bubbles: [...state.bubbles], … }` — 지금까지
  쌓인 **모든 말풍선** (text · targets · sent · dirty 포함) + 지금 작성 중 draft
  도 함께. 보내기 성공 시 draft 가 있으면 bubbles 로 append 해서 inbox 와 state
  모두에 보존.
- E2E 확인: inbox 파일에 `AJ-테스트-말풍선` 텍스트 포함되는 것 검증.

## REQ 7 E2E (재현 대본)
`sim/core/shell/__tests__/shell.m0-1130-aj.e2e.spec.mjs` (5 케이스 · 전부 녹색):
1. (a) CD iframe src = mountPath · 첫 로드 Welcome
2. (a) 점프 재로드 후에도 CD Unmatched 아님
3. (c) 경로 드롭다운 · 상단 상자 bounding box 겹침 0
4. (d) 말풍선 ⌘Enter 달기 · 수정 · 삭제 · inbox 에 text 포함
5. (c+d) 재현 대본 스크린샷

전체 shell E2E: **20/20 green** (AG · AH · AI · AJ · 기존 shell.e2e 포함).

## 스크린샷 (이 리포트 폴더)
- `aj-1-sidebyside-welcome.png` — 재현 대본 끝 화면 (POS sell · CD phone keypad = 따라옴)
- `aj-2-dropdown-no-overlap.png` — 드롭다운 · 겹침 0
- `aj-3-with-steps-and-cd.png` — 스텝 3개 기록 상태
- `aj-4-after-jump-step2.png` — 점프 재로드 후 CD 유지
- `aj-a-cd-welcome-first-load.png` · `aj-c-dropdown-no-overlap.png` ·
  `aj-final-pos-cd-sidebyside.png` — E2E 테스트 자동 생성

## 건드린 파일
- `sim/apps/meros-pos-cd/sim.config.json`
- `sim/core/shell/app.js`
- `sim/core/shell/index.html`
- `sim/core/build/serve.mjs`
- `sim/core/shell/__tests__/playwright.config.mjs`
- `sim/core/shell/__tests__/shell.m0-1130-aj.e2e.spec.mjs` (신규)

## 보존
- M0-AI (제안 전환 · overlay · 시계 빨리 감기) · M0-AH/AG/AF 수정 전부 유지 (E2E 녹색).
- 127.0.0.1 · 번들 커밋 금지 · 러너 재시작 없이 serve.mjs 만 재기동.

## 비고 — Kyu 로그 관찰
- Kyu 00:52 네 건 전부 대응. 2번 "손님화면이 POS 와 전혀 연동되어있지 않다" 는
  근본적으로 CD 자체가 Unmatched 로 안 떠 있었기 때문이었다. 이제 Welcome 뒤
  폴링이 돌므로 POS 조작 → 서버 state → CD 반영 선이 복원됨.
- 4번 상단-하단 매핑 표식은 cell 매핑 테이블 없이 1차 플레이스홀더만 깔았다.
  Kyu 가 "시각 지도형 단계 기록" 디자인을 확정하면 그 위에 맵을 얹는다.

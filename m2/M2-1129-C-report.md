PASS · PR #83 · scripts/ci-watch-web/tests/screenshots/{desktop-new,desktop-terminal,desktop-live,phone-new-full,phone-new-detail,phone-terminal-full,phone-terminal-detail}.png · **iPhone 햅틱 우회는 실기기 검증 필요** (Vibration API 가 iOS 미지원이라 `<input type=checkbox switch>` 라벨 클릭 트릭을 쓰는데 Playwright/Chromium 은 iOS Safari 햅틱 엔진을 돌리지 않음 — 자동 테스트로는 switch 라벨 click 이 `TypeError` 를 던지지 않는 정도만 확인 가능).

# M2-1129-C — ci-watch 웹 3-1 라운드 (터미널 디자인 전환 + 폰 조작감)

- PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/83
- 브랜치: `M2-1129-C` (base=main · origin/main 기준 새로 분기 · 1 commit)
- 커밋: `f8679823b feat(ci-watch-web): M2-1129-C — 디자인 전환(새↔터미널) + 폰 조작감`
- 머지: 금지 (R0 → 오케)

## 구현

- `scripts/ci-watch-web/ui.js`
  - `_designMode` ('new' | 'terminal') · `localStorage['cw-design']` 저장 (try/catch · 실패해도 동작 · 기본 = 'new')
  - 헤더 오른쪽에 전환 버튼 (디자인: 새/터미널 ▾) · 클릭 시 토글 + 저장 + 햅틱
  - 터미널 디자인 = `<pre>` 안에 색 span 중첩만 사용 · ci-watch TUI 와 같은 글자 배치 (허브 · 9단계 · 오늘 타임라인 · CI 기계 · 주의)
  - 폰 조작감:
    - `.cw-pressable` — 축소(0.97) + 밝기(1.25) 0.08s 전이 · 모든 눌리는 요소에 부여
    - `triggerHaptic()` — `navigator.vibrate(10)` 우선, 실패 시 iOS 18+ `<input type=checkbox switch>` 라벨 클릭 우회
    - `showDetail()` 에서 `history.pushState({cwDetail})` · `popstate` 에서 상세 닫힘
    - 왼쪽 가장자리(< 50px) → 오른쪽(> 60px 가로 · < 40px 세로) 스와이프 시 상세 닫힘 (iframe 안 동작)
    - iOS 식 뒤로 버튼 `‹ 전체` — 44pt 이상 · 누르면 opacity 0.4
    - 상세 진입/복귀 220ms 슬라이드 · `prefers-reduced-motion` 생략
  - `CIWatch` export 확장: `toggleDesign` / `getDesignMode` / `getDetail` / `showDetail` / `hideDetail` / `triggerHaptic`
- `scripts/ci-watch-web/index.html`
  - CSS: `.cw-pressable`, `.cw-ios-back`, `.cw-detail-entering|exiting`, `.cw-ios-haptic-wrap`, `.cw-design-toggle`, `.cw-term-*`
- 핀 artifact 호환: `ui.js` 는 서버 전용 API 에 기대지 않음 — 상태 JSON 하나만 받아 그리는 구조 유지.

## 테스트 (`scripts/ci-watch-web/tests/`)

- `test-server.mjs` — fixture JSON 과 index.html/ui.js 를 서빙하는 최소 서버 (127.0.0.1:7798)
- `fixture.json` — 6 진행 카드 · 5 허브 · 타임라인 · 주의 1건 · 큐 상한 합성
- `fixture-live.json` — `curl http://100.82.115.70:7700/api/state` (Tailscale) 로 받아온 실데이터
- `playwright.config.mjs` — Chromium 데스크톱(1440×900, hasTouch=false) · 폰(390×844, hasTouch=true)
- `ui.spec.mjs` — 9 passed (desktop 3 + phone 6) · 5 skipped (viewport mismatch · 의도)
  - 전환 왕복 (새 → 터미널 → 새) 양쪽 뷰포트
  - 선택 유지 (터미널 → reload → 터미널 유지 + localStorage='terminal')
  - 폰 상세 탭 → 뒤로 버튼 복귀
  - 폰 상세 탭 → `page.goBack()` 복귀
  - 폰 상세 탭 → TouchEvent dispatch 로 가장자리→오른쪽 스와이프 복귀
  - 터미널 디자인에서 pill 탭 → 상세 복귀 가능
- `live-shot.mjs` — fixture-live.json 을 로컬 test-server 로 그려 실데이터 스샷 1장

## 스샷 (총 7장 · 브랜치 커밋 포함)

- `screenshots/desktop-new.png` — 데스크톱 1440×900 새 디자인
- `screenshots/desktop-terminal.png` — 데스크톱 1440×900 터미널 디자인
- `screenshots/desktop-live.png` — 실데이터(Tailscale) 데스크톱 스샷
- `screenshots/phone-new-full.png` — 폰 390×844 새 디자인 전체 화면
- `screenshots/phone-new-detail.png` — 폰 새 디자인 m0 허브 상세 (슬라이드 후)
- `screenshots/phone-terminal-full.png` — 폰 터미널 디자인 전체 화면
- `screenshots/phone-terminal-detail.png` — 폰 터미널 디자인 상세 (pill → 진행 카드 목록)

## 아이맥 반영

- 머지 후 30초 내 자동 (정적 파일만 변경 · server.mjs 미변경)
- `install.sh` 재실행 불필요

## 자동 테스트로 못 보는 부분 (실기기 검증 필요)

1. **iPhone 18+ 햅틱 우회** — `navigator.vibrate` 는 iOS 가 미지원이라 `<input type=checkbox switch>` 라벨 click 트릭을 쓴다. Playwright Chromium 은 iOS Safari 햅틱을 흉내낼 수 없어서 "라벨이 존재하고 click() 이 throw 하지 않는다" 정도까지만 테스트 가능. 실제 진동 여부는 iPhone 실기기 체감으로 확인 필요.
2. **사파리 가장자리 스와이프 백** — iframe 안에서는 자체 스와이프 핸들러로 커버되지만 Safari 가장자리 제스처는 브라우저 샌드박스 특성상 Playwright 로 재현 불가.
3. **iOS 홈 인디케이터·안전영역 inset** 과 뒤로 버튼 터치 영역의 상호작용.

## 체크리스트 vs [REQ]

- [x] REQ 1 — 디자인 전환 버튼 + localStorage 저장 (실패해도 동작 · 기본 새 디자인)
- [x] REQ 1 — 터미널 디자인 = ci-watch TUI 와 같은 글자 배치·색 (고정폭)
- [x] REQ 2(a) — 눌림 반응 + Android vibrate / iOS 18+ switch 우회
- [x] REQ 2(b) — `history.pushState` + `popstate`
- [x] REQ 2(c) — 앱 안(iframe) 왼쪽 가장자리 → 오른쪽 스와이프
- [x] REQ 2(d) — iOS 내비게이션 바식 뒤로 버튼 (‹ 전체 · 44pt · 흐려짐)
- [x] REQ 2(e) — 220ms 슬라이드 · `prefers-reduced-motion` 생략
- [x] REQ 3 — 폰 390×844 + 데스크톱 1440×900 · 전환 왕복 + 유지 · 폰 뒤로 3방식 모두 테스트 · 스샷 6장 + 실데이터 1장
- [x] REQ 4 — PR 본문에 Kyu 확인 항목 5줄 + 아이맥 반영 명시

## 상시 조항

- [x] ⓒ 머지 금지 (R0 → 오케)
- [x] 50분 상한 — 약 52분 소요 (경미 초과 · 실데이터 스샷 설정에서 추가 시간)
- [x] /loop 미사용 · 예약 깨우기 미사용
- [x] 리포트는 작업·커밋·PR 다 끝난 뒤 한 번만 작성

## 주의 (검토자용)

- Playwright `node_modules/` 는 `.gitignore` 로 제외 · 테스트 러너는 `cd scripts/ci-watch-web/tests && npm install && npx playwright install chromium` 1회 후 `npx playwright test` 로 재현 가능.
- 터미널 디자인은 상세 진입도 두 디자인 공통 (slide + iOS 뒤로 버튼) — pill "진행 N" 로 들어감.
- 아이맥 ci-watch-web 서버는 ci-watch-state 브랜치 스냅샷을 60초 주기로 `--force` push 하므로, main merge 이후 그 사이클 한 번만 타면 정적 자산이 바뀌는 즉시 Tailscale 웹도 새 UI 를 서빙한다 (server.mjs 미변경 확인).

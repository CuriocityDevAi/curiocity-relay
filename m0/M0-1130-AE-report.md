가짜 서버 방식 인페이지 · 번들 파일 132개 11.15MB · 하위 경로 E2E 4/4 · 로컬판 유지

# M0-1130-AE — 설계심 아티팩트판 1단계

## 선택 요약 (가짜 서버 방식: 인페이지 fetch 가로채기)
1. Service Worker 는 claude.ai 아티팩트 sandboxing 상 등록 가능성이 불확실 — 호환 리스크.
2. in-page bridge 는 `dev-host.html` 로 이미 검증된 패턴 → 재사용으로 신규 코드 최소화.
3. `api.meros.id` 외부 호출 0 유지 — bridge 가 `/admin/* /customer-display/* /store/* /auth/*` 를 전부 가로챔.

## 번들 위치
- 절대 경로: `~/curiocity-live/sim-artifact/meros-pos-cd/`
- 진입 파일: `~/curiocity-live/sim-artifact/meros-pos-cd/index.html`
- 매니페스트: `~/curiocity-live/sim-artifact/meros-pos-cd/.manifest.json`

## 번들 파일 목록 (간략)
- `index.html` — 셸(설계심) 진입, 가짜 서버 + 저장 어댑터 셋업
- `shell/app.js` — 수정된 셸 앱 (`window.__sim_api__` 라우팅 + `window.__sim_iframe_base__` 대응)
- `pos/` — POS Expo dist (상대 경로 재작성 · `_expo/`, `assets/`, `favicon.ico`, `/customer-display-web/`)
- `cd/` — CD Expo dist (동일 상대화)
- `bridge.js` — 가로채기 bridge (iframe → parent postMessage 라우팅)
- `server.mjs` — 가짜 서버 번들 (store/clock/router + 76 routes + seed)
- `sim-config.json` — 베이크된 config + names + 25 featured paths + 1 proposal
- 합계 132 파일 · 11.15 MB · 가장 큰 파일 6.24 MB · 한계 (256 · 32MB/file · 64MB total) 안.

## 업로드 시 주의
- 폴더 통째 업로드하되 심볼릭 링크·`.DS_Store`·소스맵 제외. 생성 스크립트가 이미 걸러 냈다.
- 아티팩트는 하위 경로(`/x/y/...`) 아래에 열리므로 **절대 경로 사용 금지**:
  - HTML `<base href="./">` 자동 삽입됨.
  - `_expo/` chunk 안 `buildUrlForBundle` 이 `document.baseURI` 기준으로 패치됨 (이게 없으면 sub-path 에서 chunk 404).
  - 절대 `/customer-display-web/`, `/_expo/`, `/assets/`, `/pos/`, `/cd/` → 상대로 재작성.
- 저장(말풍선·승인·path-status)은 localStorage · 어댑터 인터페이스만 두어 2단계에서 아티팩트 DB 로 교체.

## 검증
- `cd ~/curiocity-live && python3 -m http.server 8197` → `http://127.0.0.1:8197/sim-artifact/meros-pos-cd/` (하위 경로 2단계) 로 열어 Playwright E2E 4/4 통과:
  - 셸 헤더 "설계심" 보임
  - 제안 라벨 `제안 1개 ▸` (베이크된 proposal 1개)
  - POS Sell · CD Welcome 두 iframe 렌더 (body 텍스트 존재)
  - 판매 1회 스텝 ≥ 3 (실제 4 스텝 기록됨)
  - 스텝 점프 (첫 스텝 카드 클릭 시 `__shell_state__.currentStep` 갱신)
- 로컬판 `node sim/core/build/serve.mjs` (127.0.0.1:8098) 동일 shell app.js 로 재시도 → 셸 헤더·제안 라벨·config 로드 전부 그대로.

## 건드린 파일
- `sim/core/build/assemble-artifact.mjs` (신규)
- `sim/core/shell/app.js` (저장 어댑터 + iframe base 간접화 · HTTP fallback 유지)

## 비변경 (확약)
- `sim/core/build/assemble.mjs` · `serve.mjs` · `dev-host.html` 손 안 댐.
- 제품 저장소(POS/CD app) 수정 없음. dist 복사 → 하위 경로용 재작성만.
- `~/curiocity-live/` 밖 파일 건드리지 않음. relay repo 에 아티팩트/dist/vendor 커밋 없음.

## 2단계 넘길 것 (오케 몫)
- 업로드(publish) 는 오케가 수행.
- localStorage → 아티팩트 DB 교체 (저장 어댑터 인터페이스만 바꾸면 됨).

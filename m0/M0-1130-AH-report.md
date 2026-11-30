손님 화면 Welcome 됨: serve.mjs 258 regex 를 `/^\/customer-display-web(\/cd)?/` 로 수정해 `/customer-display-web/cd/_expo/...` 요청이 OUT_DIR/cd/cd/_expo/... 가 아니라 OUT_DIR/cd/_expo/... 로 매칭. JS 자산도 Content-Type: application/javascript 로 서빙 (fallback 은 확장자 없는 요청에만 적용) · 나란히 됨 · 이름표 됨 · 미등록 0 (E2E 주입용 testid 는 미등록 라벨 재현만) · 제안 전환 됨 · E2E 11/11

# M0-1130-AH — 설계심 v1 갭 4건 수정

- 모델: opus · 2026-12-01 ~00:28 KST
- 워크트리: `~/projects/curiocity-relay-wts/M0-1130-AH` (detached HEAD)
- 선행 (대사): R0-1130-AG 리포트의 G1~G4 (v1 필수) · Kyu 23:30·23:34·23:39 밤샘 실전 검증

## 1. 코드 수정 (한줄 요약)

| 갭 | 수정 | 파일·심 |
|---|---|---|
| G2 CD 번들 경로 | `urlPath.replace(/^\/customer-display-web(\/cd)?/, '')` + 확장자 있는 요청은 index.html fallback 생략 | `sim/core/build/serve.mjs` 하단 alias 블록 |
| G1 나란히 한 화면 | `.frames { flex-wrap:nowrap }` + `frameDefault` (POS 820×500, CD 520×500) + `installShellFitWatcher` (좁은 창에서 두 프레임을 같은 비율로 축소) + `applyFrameSize` 가 frame-head 실측 (offsetHeight) | `sim/core/shell/index.html` · `sim/apps/meros-pos-cd/sim.config.json` · `sim/core/shell/app.js` |
| G3 프레임 내 이름표 | `nameOf()` 가 미등록 testid 는 `{ko:"이름 미등록", code:testid, missing:true}` 반환 + `state.missingNames` 로 수집 + `renderNameLabelsInFrames` 가 `.frame-body` 안에 선택된 각 부품 옆 (rect * scale 위치) 에 `.name-label` 오버레이. 여러 개면 번호표 | `sim/core/shell/app.js` · `sim/core/shell/index.html` (`.name-label` css) |
| G4 시제품 빌드 전환 | `assemble.mjs --proposal <id> --name/--note/--pos-dist/--cd-dist` 가 `OUT_DIR/proposals/<id>/{pos,cd}` 로 빌드 + `rewriteHtmlBase({rewriteCdLegacy:true})` 로 CD `/customer-display-web/cd/` 를 `/proposals/<id>/cd/` 로 재작성 + `sim/apps/meros-pos-cd/proposals/<id>.json` 메타 (builds 필드) 기록 · serve.mjs 가 sim-config 응답에 `id/builds` 포함 · 셸 `switchPropIframes` 가 `state.propVer` 바뀌면 iframe `data-src`/`src` 교체 후 현재 단계까지 replay · `.prop-banner` 로 "제안 N 보는 중 · 지금 코드와 다른 단계 n개" 띠 | `sim/core/build/assemble.mjs` · `sim/core/build/serve.mjs` · `sim/core/shell/app.js` · `sim/core/shell/index.html` |

## 2. 테스트용 가짜 제안

`node sim/core/build/make-test-proposal.mjs` (스크립트 추가) — 지금 POS/CD dist 를 /tmp 로 복사해 `<body>` 위에 노란 띠 (`[data-testid-proposal-marker="test-fake-v1"]`) 를 주입한 뒤 assemble `--proposal test-fake-v1` 로 넣는다. 결과는 `sim/apps/meros-pos-cd/proposals/test-fake-v1.json` + `OUT_DIR/proposals/test-fake-v1/{pos,cd}`.

## 3. E2E 결과 (실제 Chrome · 1440×900)

사전: `pkill -f sim/core/build/serve.mjs; node sim/core/build/assemble.mjs apps/meros-pos-cd; node sim/core/build/make-test-proposal.mjs; node sim/core/build/serve.mjs &`

실행: `cd sim/core/shell/__tests__ && SIM_SCREENSHOT_DIR=/Users/kyu.lee/.hub-runner/reports/m0/M0-1130-AH node_modules/.bin/playwright test`

- **11/11 passed** (24.4s · 3 workers)
- 신규 AH 4건 전부 통과 + 기존 AG 3건 + AF 1건 + AA 2건 + AD 1건 모두 통과 (M0-AG scale/handle/CD Welcome regress 0)

| 테스트 | 결과 |
|---|---|
| G2 실제 Chrome 시크릿 — CD JS=application/javascript · 요소 ≥ 5 · "Unexpected token '<'" 0건 | ✅ 1.8s |
| G1 1440×900 에서 POS·CD 나란히 + steps/summary 모두 y+h ≤ 900 | ✅ 747ms |
| G3 Shift+클릭 → 프레임 안 이름표 (등록·미등록 둘 다 · 번호표) · missingNames 수집 | ✅ 994ms |
| G4 키 N → `/proposals/test-fake-v1/pos/` 로 iframe src 전환 · .prop-banner 띠 · 가짜 제안 마커 iframe 내 가시 · 키 0 복귀 | ✅ 903ms |
| M0-1130-AG (a) stale 토큰 초기화 + CD Welcome 10초 유지 (2 회차 포함) | ✅ 22.0s |
| M0-1130-AG (b) 손잡이 드래그 · stage ⊂ body (large/small) | ✅ 976ms (frame-head 실측 fix 반영) |
| M0-1130-AG (c) stage = device 원본 (1194×834 · 820×1180) | ✅ 541ms |
| M0-1130-AF iframe 재사용 · render 반복 후에도 load=1 · CD Welcome 10초 유지 · 경로 UI overflow 없음 | ✅ 12.1s |
| M0-1130-AA (a) 3스텝 기록 → 점프 복원 | ✅ 815ms |
| M0-1130-AA (b) sim:select → 이름 표시 → ⌘O Enter → 인박스 파일 | ✅ 745ms |
| M0-1130-AD Kyu 실사용 — POS 로그인 없이 · CD main · 제안 1+ · POS 클릭 ≥ 3스텝 | ✅ 3.4s |

## 4. 스샷 (저장: `~/.hub-runner/reports/m0/M0-1130-AH/`)

- `ah-g1-sidebyside-1440x900.png` — POS·CD 나란히 · 1440×900 fullPage
- `ah-g2-cd-welcome.png` — CD Welcome 실제 Chrome
- `ah-g3-name-labels.png` — 프레임 안 이름표 (등록 `product-list` + 미등록 `this-testid-not-in-names-table`)
- `ah-g4-prop-banner.png` — 제안 전환 띠 + `test-fake-v1` 노란 띠 iframe 안 가시
- (기존 AG/AF 스샷 유지)

## 5. 보존

- M0-AF/AG (iframe 재사용 · scale · 손잡이 · 부팅 초기화) 전부 유지 · E2E regression 0
- 127.0.0.1 고정
- `sim/apps/*/server/**` · `sim/core/server/**` 미변경 (M3-1130-AB scope 배제)

## 6. 남은 것 (v1 미필 · 후속)

- names 자동 보강 (빌드-타임 소스 스캔) — 런타임 fallback (미등록 라벨 + missingNames 리포트) 만 적용. 스캐너 (R0-AB scope) 는 분리.
- 제안 server-patch (fake 서버 state 차이) — `--server-patch` 플래그 받지만 실제 적용 로직은 다음 단계 (M3-AB QRIS fake 와 함께).
- G5 (말풍선 → AI 요약 diff) · G6 (말풍선 토글) 은 R0-AG 에서 "나중" 로 분류됨 — 범위 밖.

## 7. 커밋

브랜치 상태 (detached HEAD) 에서 `git push origin HEAD:main` 으로 직접 착지.

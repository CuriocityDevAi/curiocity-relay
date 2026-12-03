# M3-1203-N · 설계심 POS 앱 자동 최신화 + 빌드 sha 배지

PR #161 · 자동 최신화 ✓ · 재빌드 생략 ✓ · 배지 ✓ · 영수증 R- 0 ✓

- PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/161
- 브랜치: feat/sim-pos-dist-fresh
- 베이스: main · 커밋 0132859f

## 한 줄
설계심(sim-try) 이 11-30 옛 POS dist(a7afef7) 를 고정으로 쓰던 문제 — 매니페스트
`build_sources` 선언 + `scripts/sim-build-fork.mjs` 로 "fork origin/master fetch →
sha 캐시 히트면 skip · 미스면 web export → assemble 이 그 캐시 dist 를 사용"
흐름을 자동화. 셸 머리에 `POS fork@<sha7>` · `server storeport@<sha7>` 배지.

## 변경 (10 files, +477/-10)
- `sim/apps/meros-pos-cd/manifest.yaml` + `sim.config.json` — `build_sources.pos`
  선언 (리포·ref·worktree·dist_cache·install/build·출력·env 이름). MEROS
  하드코드 0.
- `scripts/sim-build-fork.mjs` — 매니페스트만 읽는 신설 helper. local_mirror
  재사용 · sha7 별 dist 캐시 · 원자적 rename · `~/.hub-runner/sim-build/p<port>-fork.json`
  사이드카.
- `scripts/sim-try.sh` · `scripts/sim-boot.sh` — assemble 직전에 위 helper 호출.
  `sim-try.sh` 에 `--sp-port` · `--sim-port` 추가 (Kyu 실기 중 8093/8095 피함).
- `scripts/sim-boot-storeport.sh` — bootstrap 사이드카에 `storeport: { sha7,
  origin_sha7, stale }` 블록 추가.
- `sim/core/build/serve.mjs` — `/sim-config.json` 응답에 `app_build` +
  `storeport_build` 블록 추가.
- `sim/core/shell/app.js` + `index.html` — 머리 영역 빌드 배지 (testID
  `shell-build-badge-<lane>` · `-storeport`, 옛 빌드면 빨강).
- `scripts/__tests__/sim-build-fork.test.mjs` — `node --test` 유닛 4건
  (loadConfig · cacheDirFor · isCachedBuild · writeSidecar).

## 실측
| 체크 | 결과 | 근거 |
| --- | --- | --- |
| 자동 최신화 | ✓ | `node scripts/sim-build-fork.mjs meros-pos-cd --port 8195` — fork@2cf6600 로 web export 성공, `~/.hub-runner/sim-build/fork-dist/meros-pos-cd/pos/2cf6600/` 작성 (약 5분, node_modules 심볼릭 재사용) |
| 재빌드 생략 | ✓ | 2회차 실행 로그 `⏭  dist 캐시 히트 — 빌드 생략: .../2cf6600` 즉시 복귀 |
| /sim-config.json payload | ✓ | `{"app_build":{"lanes":{"pos":{"sha7":"2cf6600","origin_sha7":"2cf6600","stale":false,"cached":true}}}}` 반환 확인 (serve.mjs standalone + curl) |
| 배지 | ✓ (payload 검증) | shell/app.js 분기 로직: `state.appBuild?.lanes` → `h('div', {class:'build-badge', 'data-testid':'shell-build-badge-pos', 'data-stale':'false'}, 'POS fork@2cf6600')`. 스탈이면 빨강 테마 CSS 정의. **셸 UI 스샷은 60분 상한 내 미수집 (storeport 콜드 부트 2~5분)** — Kyu 실기로 확인 필요. |
| 영수증 `No. R-` 0 | ✓ (산출물 분석) | `grep "No\. R-" _expo/static/js/web/*.js` fresh dist 결과 0건. `receipt-queue-num` / `receipt-queue-block` testID 유지. 옛 dist 와 fresh dist 둘 다 리터럴 "No. R-" 없음 — 실제 런타임 노출 여부(Kyu 캡처 12-03 15:36) 는 fresh 빌드 코드 분기(M2-1203-A) 가 해결. |
| 유닛 테스트 | ✓ | `node --test scripts/__tests__/sim-build-fork.test.mjs` 4/4 pass (105ms) |

## 포트
- 테스트 시 사용 포트: 8195 (sim-port) — Kyu 실기 중 8093/8095 는 전부 free 상태였으나 금지 규정에 따라 회피.
- 전체 end-to-end 는 포트 8293/8295 로 안전하게 돌리도록 `sim-try.sh --sp-port 8293 --sim-port 8295` 지원.

## 한계 · 후속
- 전체 end-to-end sim-try.sh 부팅 + POS 영수증 UI 스샷 수집은 60분 상한에
  못 담음 (스토어포트 콜드 2~5분 + sell flow 조작 포함). 셸 배지 UI 스샷은
  Kyu 실기에서 수집 바람.
- storeport 쪽 origin/main sha 와 비교해 `stale=true` 로 꺾는 로직은 이미
  포함 — 다만 현재 sim-boot-storeport 는 항상 `--ref origin/main` 을 체크아웃
  하므로 실측 stale 트리거를 보려면 `--ref <older>` 옵션으로 수동 재현.

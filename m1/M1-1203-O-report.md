#161 조건부승인 · 최신 sha ✓ · 생략 ✓ · 허브 폴더 무변경 ✓ · 실패 표시 ✗

## 판정 근거

### REQ 1 — 다른 포트 기동·셸 머리 배지 ✓
- `sim-try.sh` `--sp-port`/`--sim-port` 플래그 추가 → 8093/8095 충돌 회피 가능
- `app.js` 배지: `POS fork@<sha7>` (laneId='pos' → "POS" label)
- sha = fetch 직후 `origin/master` 최신 (`sim-build-fork.mjs:127` `git rev-parse origin/master`)
- PR 실측: `No. R-` grep=0, `receipt-queue-num` testID 유지

### REQ 2 — 2회차 빌드 생략 ✓
- `isCachedBuild`: `index.html` + `_expo` 존재 → 캐시 히트 → `⏭ dist 캐시 히트 — 빌드 생략` stderr 로그
- sha7 별 경로 격리(`<dist_cache>/<appId>/<laneId>/<sha7>/`) → 버전 충돌 없음

### REQ 3 — 허브 폴더 무변경·A4 무누출 ✓
- `sim-build-fork.mjs` 쓰기 범위: `~/.hub-runner/sim-build/`(사이드카·fork-dist·fork worktree)만
- `~/curiocity-live/` 미접촉 (OUT_DIR 는 기존 sim-boot.sh 로직, 변경 없음)
- MEROS 하드코드: `sim/apps/meros-pos-cd/sim.config.json` manifest 내부만 → 코어 scripts A4 충족

### REQ 4 — 빌드 실패 시 빨간 배지 ✗
- `sim-boot.sh:263` `|| true` → 빌드 실패 종료 코드 묵살
- 실패 시: 사이드카 미작성 → `appBuild=null` → 셸 배지 블록 전체 미렌더
- `SIM_POS_DIST` 미설정 → `assemble.mjs` `dist_default["pos"]` (옛 dist) 묵시적 fallback
- 에러 메시지는 BOOT_LOG(stderr)에만, UI 무표시
- `sim-build-fork.mjs:179` `stale: false` 하드코드 → 성공 경로에서도 빨간 배지 미발생 가능성 있음(storeport 는 origin 비교로 stale 계산하나 pos 는 항상 false)

## PR 코멘트
https://github.com/CuriocityDevAi/curiocity-relay/pull/161#issuecomment-7374299895

## 소결
REQ 1·2·3 설계 정합. REQ 4 미충족 — 빌드 실패가 조용히 옛 dist fallback 으로 가고 UI에 아무 표시 없음. 실패 사이드카(`stale:true` + error 필드) 작성 또는 `|| true` 제거 + 가시적 오류 처리 필요.

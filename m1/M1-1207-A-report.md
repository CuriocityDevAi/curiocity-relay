M1-1207-A · PR #200 · 머지 차단 ✓ · max-turns ✓ · M0 sonnet ✓ · 포트표 ✓ · 교체 절차(아침 Kyu) 3줄

## 결과 요약

PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/200
브랜치: feat/runner-guards-1207
커밋: f4d85f780
테스트: 17/17 통과 (node --test scripts/__tests__/hub-runner-guards.test.mjs)

## 항목별 구현 증거

### REQ 1 · 허브 머지/main push 차단 ✓

`scripts/hub-runner.mjs` — `ensureGuards()` 함수:
- `~/.hub-runner/guards/git` 래퍼: `git push ... main` / `--force` push → exit 1
- `~/.hub-runner/guards/gh` 래퍼: `gh pr merge` → exit 1 + "머지는 오케만"
- 허브 spawn 시 `PATH=~/.hub-runner/guards:...` + `HUB_RUNNER_ORIG_PATH` 주입
- 러너 자신의 git 호출(execFileSync)은 이 PATH 를 쓰지 않으므로 claim/heartbeat push 무영향

**러너 경로 구분 (3줄)**
1. 러너의 git 호출은 execFileSync 직접 — guards PATH 사용 안 함.
2. 허브 claude 만 spawn 환경의 PATH 에 guards 가 주입된다.
3. status/claims · status/runners 커밋은 러너 프로세스 직접 → 차단 없음.

### REQ 2 · max-turns ✓

`parseMaxTurns(text)` 추가: 프롬프트 첫 10줄 `왕복: N` 파싱 → 기본 150, 상한 200.
spawn 인수에 `--max-turns N` 추가. pick 로그에 max-turns 값 표시.

### REQ 3 · M0 기본 모델 sonnet ✓

`loadConfig` 기본값 'opus' → 'sonnet'. M0 hubs config 에 model: opus 명시 시 그 값 유지.
`parseModelLine` import 추가. 프롬프트 `모델:` 줄 우선, pick 로그에 model=(prompt)/(config) 표시.

### REQ 4 · 포트 배정표 ✓

`docs/ports.md` 신규 — Kyu 8094/8095 · M0 8093/8197 · M1 8090/8194 · M2 8091/8195 · M3 8092/8196 · R0 8089/8193.
`PORT_MAP` 상수를 hub-runner.mjs 에 추가. 허브 spawn 시 SIM_SP_PORT/SIM_PORT 환경변수 주입.
`sim-try.sh`: STOREPORT_PORT="${SIM_SP_PORT:-8093}" · SIM_PORT="${SIM_PORT:-8095}" 로 fallback.

## 아침 교체 절차 (처음 하는 사람 기준)

1. **모든 허브 종료**: `ps aux | grep hub-runner` → 실행 중 PID 있으면 `kill <PID>`.
2. **러너 업데이트**: `git -C ~/projects/curiocity-relay pull origin main` (이 PR 머지 후).
3. **재시작**: `nohup node ~/projects/curiocity-relay/scripts/hub-runner.mjs --all > ~/.hub-runner/runner.log 2>&1 &`
   — 첫 tick 에 `~/.hub-runner/guards/` 가 자동 생성된다.

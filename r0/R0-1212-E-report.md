R0-1212-E · PR #251 · APPROVE · 차단 0

**REQ1 PATH** — `env -i PATH=/usr/bin:/bin SIM_AO_NO_PATH_AUGMENT=1 … --once` / PATH 미설정 `--deploy-now` → 한 줄 오류 + exit 3, STATE_DIR(mkdir 포함) 쓰기 0. 보강 ON(ssh 최소 PATH)이면 `--status` 정상. tailscale 만 없을 때도 exit 3.
**REQ2 state** — 1바이트·0바이트·`[]`·`null`·STATE 파일 소실 → 전부 `.good` 자동 복원 + 로그 1줄. `.good` 도 깨지면 `{}` 반환·디스크 불변. `write_state ''`/`'{bad'` 거부(rc=1). 별 프로세스 3 writer × 40회 + reader 120회 동시 → 읽기 손상 0 · 잔여 tmp 0 · `.good` 항상 유효.
**REQ3 재빌드** — 임시 git 로 재현: queue/status/ledger 커밋 → key 불변(재빌드 0) · `sim/` · `scripts/sim-*`(slot·build-fork 포함) · `scripts/port-map.txt` · sim-always-on.plist → 새 key. serve 가 import 하는 `scripts/sim-trace-to-playwright.mjs`·slot 이 쓰는 `sim-boot-storeport.sh`·`sim-build-fork.mjs` 모두 `scripts/sim-*` 에 포함. sim/·scripts/sim-* 가 런타임에 읽는 그 밖의 경로(docs/ports.md 는 주석뿐) 없음 → 누락 없음.
**REQ4 회귀** — `node --test scripts/__tests__/sim-always-on.test.mjs` 58/58 pass (B2·N1 포함).
**REQ5 운영 첫 적용** — 키 형식(`relay7-sp7-fork7`)은 그대로, relay 7자리만 "HEAD → 마지막 sim-경로 커밋" 으로 의미가 바뀜. 현 live 키 `3180398-…` 는 HEAD 였던 값(sim 커밋 아님)이라 머지 후 첫 tick 에 **1회** deploy(hold 규칙 적용) → commit 이 새 key 로 갱신 → 2회째 `up-to-date` (decide 재현). 영구 반복 없음. 어차피 이 PR 이 `scripts/sim-*` 를 바꾸고 main 에 미반영 sim 커밋(38a2193)이 이미 있어 재빌드는 불가피. 현 state.json 은 유효, `.good` 은 첫 write_state 에서 생성. launchd PATH·Air 의 tailscale(`/opt/homebrew/bin`) 확인 → self_update_exec 후 exit 3 루프 위험 없음.

**비차단 메모** (후속 가능)
1. `relay_build_sha`: ls-remote 는 되고 `git fetch` 만 실패하면 key 가 HEAD 로 폴백 → 형식 번갈아 불필요 재빌드 가능(간헐 장애 한정).
2. `write_state` tmp 가 `$$` 기반 — 한 프로세스의 동시 서브셸끼리는 충돌(실사용은 프로세스 분리라 무해).
3. `write_state '{}'` 는 유효 JSON 이라 통과 → live 가 비워진 `{}` 도 `.good` 이 됨(쓰는 쪽 버그 방어는 안 함).
4. `--help`/`--uninstall` 도 tailscale 필수 검사에 걸림. 루트 `seed` 경로는 현재 존재하지 않는 dead 항목(무해).
5. `--serve-setup` 은 lock 밖에서 state 를 read-modify-write(기존 동작).

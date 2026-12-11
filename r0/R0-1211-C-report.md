R0-1211-C · PR #238 · REQUEST_CHANGES · 차단 5 · 권고 8

대상 head e222fdd4f · https://github.com/CuriocityDevAi/curiocity-relay/pull/238
게시 방식: 자기 PR 이라 GitHub 가 REQUEST_CHANGES 를 거절 → COMMENT 리뷰로 게시(판정은 첫 줄). GitHub 상 머지 차단은 걸리지 않으므로 사람이 머지를 멈춰야 함.
코드 수정·커밋·push·머지 없음.

## 차단

**B1. `scripts/sim-always-on-slot.sh` 가 100644 로 커밋됨 (`sim-always-on.sh:119` 가 직접 실행)**
실패: 새 clone(Air `--install`)에서 `nohup: …sim-always-on-slot.sh: Permission denied` → 슬롯이 한 번도 안 뜸 (실측). 작성자 worktree 에는 +x 가 있었고(`core.fileMode=false`), 테스트는 가짜 `SIM_AO_SLOT_CMD` 라 못 잡음.
고침: `git update-index --chmod=+x` 또는 `/bin/bash "$SLOT_CMD"`.

**B2. `sim-always-on-decide.mjs:60-68` · `sim-always-on.sh:198` — recover 가 마지막 성공 sha 가 아니라 최신(실패한) sha 를 띄움**
실패: 새 sha 배포 실패(A 유지) 뒤 A 가 죽거나 재부팅 → 그 실패한 sha 로 recover 를 계속 반복, 정상이던 버전으로 못 돌아감 (가짜 슬롯으로 실측 · daemon 은 60초 간격). 첫 설치 빌드 실패도 같은 무한 재시도. 요구 "실패 시 이전 유지 · 같은 sha 무한 재시도 없음" 위반.
덧붙여 recover 판정은 curl 5초 헬스 실패만으로 live 를 내림 → 연속 N회 확인 권장.
참고: 성공 sha 를 되살리려면 relay 뿐 아니라 storeport/fork ref 도 고정해야 함(슬롯은 늘 origin/main·master 를 빌드).

**B3. `sim-always-on.sh:90-92` · `sim-always-on-slot.sh:52` — 빌드 중 타임아웃이면 빌드 프로세스가 고아로 남음**
실패: bash 는 `$(node sim-build-fork …)` 가 끝날 때까지 TERM trap 을 미룸 → 60초 뒤 슬롯 bash 만 KILL → 빌드 node 가 ppid=1 로 계속 실행 (실측). 메모리를 먹은 채 다음 시도와 같은 빌드 worktree 를 동시에 씀.
고침: 슬롯을 자체 프로세스 그룹으로 띄워 그룹째 종료, 또는 빌드를 `&` + `wait`.

**B4. `sim-always-on.sh:144-148` — `tailscale status` 실패를 "인증서 꺼짐"으로 보고 `return 0`**
실패: 배포 중 status 가 한 번 실패 → serve 는 옛 포트 그대로인데 배포 성공 처리 후 옛 슬롯 종료 → 접속 주소가 죽고, 로컬 헬스는 OK 라 자동 복구 없음 (가짜 tailscale 로 실측).
고침: deploy 에서는 실패(1) 반환해 이전 슬롯 유지.

**B5. `sim/core/store/channel.mjs:80-82` — 남의 rebase 까지 `--abort` → 말풍선이 소리 없이 사라짐**
실패: 채널 clone 에 중단된 rebase 가 남은 상태(rebase 중 슬롯 종료·전원 차단)에서 말풍선 저장 → detached HEAD 에 커밋 → pull 실패 → abort 가 그 커밋·파일을 버림 → 결과는 `pushed:true` (임시 리포 실측: 디스크 0 · origin 0 · 브랜치 커밋 0). 전환 중에는 A·B serve 가 같은 clone 을 써서 프로세스 간 직렬화도 없음.
고침: 커밋 **전에** `.git/rebase-merge|rebase-apply` 를 확인해 먼저 정리.

## 권고
1. `sim-boot-storeport.sh:103` 동시 상한 3 을 허브와 공유 — 상시가 1개(전환 중 2개) 점유 → 허브 부팅 거절 가능.
2. plist 에 `ExitTimeOut` 없음 — trap 은 최대 120초인데 launchd 기본 20초 → bootout 때 시험 DB·worktree 잔여 가능(코드 판단).
3. `HEALTH_TIMEOUT=300` 은 캐시 미스 빌드 + READY 240초보다 짧을 수 있음 → 정상 sha 가 영구 실패 처리. PR 실측은 캐시 히트뿐.
4. `self_update_exec` 는 `bash -n` 없이 exec — main 에 깨진 컨트롤러가 오면 daemon 재시작 루프.
5. `run_timeout` 의 `sleep` 이 `$()` 파이프를 붙잡아 serve 전환마다 20초 지연(실측 tick 26초).
6. 러너 `state.json` 의 `last_tick` 신선도 미확인 — 러너가 `current` 를 남기고 죽으면 계속 보류.
7. 채널 충돌(`approvals.jsonl` 양쪽 추가) 시 커밋은 보존되지만 이후 말풍선까지 전부 미전송(실측 3건 적체) — 알림 또는 우회 필요.
8. `--stop` 은 daemon 이 1분 안에 되살림 · `tick.lock` 은 재부팅 후 pid 재사용 시 영구 건너뜀 가능.

## 확인해서 문제없던 것
- 러너 state 경로·필드(`~/.hub-runner/status-wt/state.json` · `hubs.<n>.current`)는 가동 중 파일과 일치 · `memory_pressure` 파싱 형식 일치
- 배포 빌드 실패 → A 유지 · 같은 sha 재배포 안 함 (live 가 살아 있는 한)
- 상시 포트 8094~8098 은 허브 포트(8089~8093 · 8193~8197)와 겹치지 않음
- `tailscale serve --bg --https=443` 에 reset 없음 → 다른 포트 설정 유지(코드 판단 · 실행 안 함)
- diff 에 토큰·비밀 패턴 없음

## 테스트
`node --test scripts/__tests__/sim-always-on.test.mjs sim/core/store/__tests__/*.test.mjs` → tests 58 · suites 22 · pass 58 · fail 0 · 35.8s
`bash -n` sim-always-on{,-slot,-memlog}.sh · sim-boot-storeport.sh → OK / `plutil -lint` 2종 → OK
미실행: 실제 launchd load · tailscale serve · 실 슬롯 기동

## 테스트 실행 로그 (끝부분)
```
✔ 재시도: push 실패 후 복구 (391.95175ms)
ℹ tests 58
ℹ suites 22
ℹ pass 58
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 35794.313916
```

# 설계심 상시 운영 (Air) — M2-1211-F

> **켜고 끄기 · 1시간 자동 종료는 `docs/sim/ds.md`** (M1-1213-M). 꺼져 있는 동안 아래의 복구 · 재배포는 돌지 않고, 재부팅 뒤에는 꺼진 채 시작한다.

계획: `plans/sim-always-on-20261211.md` (M2-1211-E). 이 문서는 구현된 운영 절차다.

## 한눈에

- 접속: **https://air-m1.taild09147.ts.net/** (tailnet 안에서만 · `/` 셸 · `/pos/` 판매 · `/cd/` 손님)
- 상태 한 줄: `bash ~/curiocity-live/sim-always-on/relay/scripts/sim-always-on.sh --status`
  → `slot=A (sp 8094 · sim 8095) · sha=<relay>-<storeport>-<fork> · 마지막 재배포=… · <주소>`
- 로그: `~/.hub-runner/sim-always-on/ao.log` · 슬롯별 `~/.hub-runner/sim-always-on/logs/slot-*.log`
- 실패 표시: `~/.hub-runner/sim-always-on/last-fail.txt` (성공하면 지워짐)
- 메모리 기록(S0): `~/.hub-runner/mem-log/YYYYMMDD.ndjson` (5분) · 13GB 초과 줄은 `warn.log`

## 구성 파일

| 파일 | 역할 |
|---|---|
| `scripts/sim-always-on.sh` | 컨트롤러. `--daemon` `--once` `--deploy-now` `--status` `--stop` `--serve-setup` `--install` `--uninstall` |
| `scripts/sim-always-on-slot.sh` | 슬롯 1벌 기동(빌드 → 조립 → storeport → serve) · SIGTERM 으로 DB drop·worktree 제거까지 정리 |
| `scripts/sim-always-on-decide.mjs` | 순수 판단(복구·재배포·보류·헬스·state 반영) · 테스트 대상 |
| `scripts/sim-always-on-memlog.sh` | mem-log 1줄 수집 |
| `scripts/launchd/com.curiocity.sim-always-on.plist` | KeepAlive · RunAtLoad (재부팅 후 자동) · 채널 env |
| `scripts/launchd/com.curiocity.mem-log.plist` | 5분 주기 mem-log |

경로: 상시 전용 relay clone `~/curiocity-live/sim-always-on/relay` (러너 폴더와 별개) · 슬롯 worktree
`…/slots/{A,B}` · 조립 출력 `…/out/{A,B}` · 관찰 로그 `…/inbox/observer/http-proxy.jsonl` ·
말풍선 채널 clone `…/channel` · state `~/.hub-runner/sim-always-on/state.json`.

## 동작

- **슬롯**: A = storeport 8094 / 셸 8095 · B = 8096 / 8098 (`scripts/port-map.txt` · `docs/ports.md`).
- **1분마다** live 슬롯 헬스(`/` · `/pos/` · `/cd/` · storeport `/health` 모두 200). **연속 3회** 실패해야 죽음 판정 → **같은 슬롯에서 마지막 성공 버전(relay·storeport·fork 3개 sha 고정)으로 복구**(보류 규칙 없음). 복구 실패 3회면 중단(`--status` 에 `복구실패 … 3/3 중단`) · 원격에 실패 기록 없는 새 sha 가 있으면 그것으로 시도. 첫 설치 실패도 같은 sha 는 재시도 안 함(`실패보류`).
- **10분마다** `git ls-remote` 로 relay main · storeport main · fork master sha 확인. 다르면:
  1. 보류 검사 — 러너 `~/.hub-runner/status-wt/state.json` 에 진행 중 허브(`hubs.*.current`) · 최근 10분 설계심 요청(관찰 로그 mtime) · 메모리 여유 25% 미만 → 이번 회차 보류(`--status` 에 `보류 <사유>`)
  2. 대기 슬롯에 새 sha 로 기동 → 900초 안 헬스 OK(캐시 미스 빌드 기준 · 근거는 `sim-always-on.sh` HEALTH_TIMEOUT 주석) → `tailscale serve --bg --https=443` 을 새 슬롯으로 전환 → 옛 슬롯 내림
  3. 실패(헬스 · `tailscale status/serve` 실패 포함) → 새 슬롯 내림 · **옛 슬롯 그대로** · `failed` 기록 → 같은 sha 는 재시도 안 함(다음 sha 또는 `--deploy-now`)
- 컨트롤러 자기 갱신: 상시 clone 이 main 보다 뒤면 reset 후 `exec` (실행 중 슬롯은 유지).
- 전환 직후 열려 있던 탭은 세션 토큰이 바뀌어 승인·bump 가 403 → **새로고침 1회**.
- storeport 시험 DB 는 기동마다 새로(fallback_seed). 말풍선·기준은 채널 리포에 남는다.

## 사람이 ssh 로 불러도 안전하게 (M2-1212-E)

- **경로 자립**: 스크립트 맨 앞에서 PATH 를 보강(`/opt/homebrew/bin` · `~/.local/bin` · `~/.bun/bin` · nvm 최신 · Tailscale.app). `node`·`git`·`tailscale` 중 하나라도 없으면 **아무것도 쓰기 전에** 한 줄 오류 + `exit 3`. 그래서 `ssh air 'bash …/sim-always-on.sh --status'` 를 PATH 없이 불러도 된다.
- **state 보호**: 쓰기 = 임시 파일 → JSON(객체) 검증 → rename. 빈 값·깨진 JSON 은 거부(기존 파일 유지). 성공본은 `state.json.good`. 읽을 때 손상(빈 파일·파싱 실패)이면 `.good` 으로 자동 복원하고 로그 1줄(`state.json 손상 → .good 복원`). `.good` 도 없으면 빈 상태로 판단하되 파일은 건드리지 않음.
- **재빌드 조건**: relay key 는 `RELAY_SIM_PATHS`(`sim/` · `seed/` · `scripts/sim-*` · launchd plist · `port-map.txt`) 를 바꾼 **마지막 커밋**의 sha. `queue/` · `status/` · `ledger/` · `m*/` 리포트 커밋은 key 를 바꾸지 않아 재빌드 없음. 상시 clone 이 없거나 fetch 실패면 기존처럼 main HEAD. storeport·fork 는 그대로 main/master 변경 시.
- `--status` 끝에 `다음 재빌드=없음(최신 …)` 또는 `다음 재빌드 대상=<key> (relay <sha>) · 이유=<action>:<reason>`.

## 말풍선 저장

- 채널 = 비공개 `CuriocityDevAi/curiocity-sim-channel` · https (gh credential helper) · 작성자 `sim-air-bot`
  (launchd env `GIT_AUTHOR_*`/`GIT_COMMITTER_*` + 채널 clone repo-local 설정 이중).
- push 전 `pull --rebase --autostash` (MBP 로컬 설계심과 동시 사용 대비). rebase 실패 시 이 pull 이 시작한 rebase 만 되돌림 → 실패하면 pending · 다음 기동 때 `flushPending`.
- 저장 **전에** 중단된 rebase/merge/cherry-pick 정리(HEAD 를 `refs/sim-rescue/*` 로 보존 → 원래 브랜치로 → 남은 커밋 cherry-pick · 남의 커밋 버리지 않음). 슬롯 A·B 동시 쓰기는 `.git/sim-channel.lock` 으로 직렬화.
- push 적체(충돌) 시 `--status` 에 `⚠ 채널 미전송 N건` · 로그만(텔레그램 경보 없음).

## 설치 (PR 머지 후 · MBP 에서 한 줄씩)

```bash
# 1) 설치 (relay·채널 clone + launchd 2종 · 첫 기동 1~2분)
ssh air 'git clone -q https://github.com/CuriocityDevAi/curiocity-relay.git ~/curiocity-live/sim-always-on/relay 2>/dev/null; bash ~/curiocity-live/sim-always-on/relay/scripts/sim-always-on.sh --install'
# 2) 기동 확인
ssh air 'sleep 90; bash ~/curiocity-live/sim-always-on/relay/scripts/sim-always-on.sh --status; tail -5 ~/.hub-runner/sim-always-on/ao.log'
# 3) HTTPS 중계 (기동 성공 시 자동 · 수동 재설정)
ssh air 'bash ~/curiocity-live/sim-always-on/relay/scripts/sim-always-on.sh --serve-setup'
# 4) 접속 확인
curl -sI https://air-m1.taild09147.ts.net/ | head -1
open https://air-m1.taild09147.ts.net/
# 5) 말풍선 1개 남긴 뒤 채널 커밋 확인 (작성자 sim-air-bot)
gh api 'repos/CuriocityDevAi/curiocity-sim-channel/commits?per_page=1' -q '.[0].commit.author.name + " · " + .[0].commit.message'
```

Tailscale HTTPS 가 꺼져 있으면 `--serve-setup`/ao.log 에 클릭 단계가 찍힌다:
관리 콘솔 https://login.tailscale.com/admin/dns → **HTTPS Certificates → Enable HTTPS** → `--serve-setup` 재실행.

제거: `sim-always-on.sh --uninstall` (+ `tailscale serve --https=443 off`). 즉시 재배포: `--deploy-now`.

## 주의

- Air 에서는 8094/8095 · 8096/8098 을 상시 서버가 쓴다. Kyu 의 `sim-try.sh` 는 MBP 에서 돌린다.
- `sim-boot-storeport.sh` 동시 상한: 허브 3 · 상시(`SIM_BOOT_POOL=always-on` · lock `ao-p<port>.pid`) 2 별도 — 상시가 허브 몫을 잠식하지 않음.
- 슬롯은 자체 프로세스 그룹으로 뜸 → 정지 시 리더 정리(최대 120초) 후 그룹째 회수(빌드 node 고아 없음). launchd `ExitTimeOut` 300초.
- 미구현: cloudflared 웹훅 터널(QRIS 완료 알림) · 개발 DB 복사 모드 · airstat 한 줄(S6).

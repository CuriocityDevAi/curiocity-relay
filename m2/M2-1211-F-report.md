M2-1211-F · 설계심 상시(Air) · 테스트 58/58 · 실기동 OK · PR #238

## 요약
- PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/238 (브랜치 M2-1211-F · 커밋 e222fdd4f · 머지 안 함)
- worktree: ~/projects/curiocity-relay-wts/M2-1211-F (러너 폴더는 건드리지 않음)
- 계획 plans/sim-always-on-20261211.md 의 S0(mem-log) · S2(상시+launchd) · S3(port-map) · S4(채널 pull --rebase) · S5(tailscale serve) 구현

## 파일
- 신규: scripts/sim-always-on.sh (컨트롤러 · --daemon/--once/--deploy-now/--status/--stop/--serve-setup/--install/--uninstall)
- 신규: scripts/sim-always-on-slot.sh (슬롯 1벌: 빌드→조립→storeport→serve · SIGTERM 정리)
- 신규: scripts/sim-always-on-decide.mjs (순수 판단: recover/deploy/hold/none · 헬스 · state 반영 · 상태 한 줄)
- 신규: scripts/sim-always-on-memlog.sh + scripts/launchd/com.curiocity.mem-log.plist (5분 · ~/.hub-runner/mem-log/YYYYMMDD.ndjson · 13GB 초과 warn.log)
- 신규: scripts/launchd/com.curiocity.sim-always-on.plist (KeepAlive · RunAtLoad · SIM_CHANNEL_REPO=https · GIT_AUTHOR_*/COMMITTER_*=sim-air-bot · SIM_CHANNEL_DIR)
- 수정: sim/core/store/channel.mjs (tryPush 전 pull --rebase --autostash · 실패 시 rebase --abort 후 push)
- 수정: scripts/port-map.txt (8098 슬롯 B 셸 등재 + 상시 슬롯 주석) · docs/ports.md (상시 A/B 행)
- 신규: docs/sim/always-on.md (설계심 상시 운영 절)
- 테스트: scripts/__tests__/sim-always-on.test.mjs · sim/core/store/__tests__/channel-rebase.test.mjs

## REQ 대응
1. 상시 기동: launchd KeepAlive+RunAtLoad · 1분마다 live 헬스 → 죽으면 같은 슬롯 recover (보류 규칙 미적용)
2. 자동 재배포: 10분마다 ls-remote(relay main · storeport main · fork master) → 새 sha 면 대기 슬롯 기동 → 헬스(/ /pos/ /cd/ sp/health 200, 300초) OK → tailscale serve 전환 → 옛 슬롯 내림 · 실패 → 새 슬롯 내림 · A 유지 · failed 기록 · last-fail.txt · 같은 sha 재시도 안 함. 보류: 러너 state.json hubs.*.current · 관찰 로그 mtime 10분 · memory_pressure 여유 25% 미만(빌드 피크 대비)
3. 접속: --serve-setup / 전환 시 `tailscale serve --bg --https=443 http://127.0.0.1:<sim>` · CertDomains 비어 있거나 serve 가 인증서 안내를 내면 Kyu 클릭 단계 출력
4. 말풍선: plist env(https · sim-air-bot) + --install 이 채널 clone 에 repo-local user · push 전 pull --rebase
5. mem-log: free_pct · used_gb(active+wired+compressed) · swap_used_mb · top8 RSS · 13GB 초과 warn
6. --status 한 줄: `slot=A (sp 8094 · sim 8095) · sha=<relay>-<storeport>-<fork> · 마지막 재배포=<시각> <action> OK|FAIL · [실패보류] · [보류 사유] · https://air-m1.taild09147.ts.net/`

## 실행 로그 (발췌)
테스트:
```
node --test scripts/__tests__/sim-always-on.test.mjs sim/core/store/__tests__/*.test.mjs
ℹ tests 58 · pass 58 · fail 0
(rebase 테스트는 pullRebase 호출을 끈 코드에서 pass 0 · fail 2 확인 → 회귀 검출 유효)
bash -n 3종 OK · plutil -lint 2종 OK · sim-naming-check rc=0 · sim-charter-check rc=0
```
실기동 (Air · 임시 포트 A=8097/8099 · B=8096/8098 · SIM_AO_TAILSCALE=off · SIM_CHANNEL=off · 상태 디렉토리 ~/curiocity-live/sim-always-on-m2test):
```
[10:42:59Z] recover → 슬롯 A · ad05e3f-062e467-84e3a7e (no-live)      ← 실 ls-remote sha
[10:43:20Z] 슬롯 A 헬스 OK (20 s) · ✓ live = 슬롯 A     (총 24.4초 · fork/CD dist 캐시 히트)
200 /  · 200 /pos/ · 200 /cd/ · 200 :8097/health
RSS: medusa 711MB · serve 55MB
--status → slot=A (sp 8097 · sim 8099) · sha=ad05e3f-062e467-84e3a7e · 마지막 재배포=… recover OK · https://air-m1.taild09147.ts.net/
--once(재) → 변경 없음 (출력 없음, rc=0)
--stop → LISTEN 0 · 시험 DB 0 · sim worktree 0
(2차) A 기동 → relay sha 만 다르게 → --once: "보류: hub-busy:m2:M2-1211-F"  ← 실 러너 state 로 보류 동작 실측
--deploy-now → 슬롯 B 8096/8098 헬스 OK(20 s) → 슬롯 A 정지 → ✓ live = 슬롯 B
200 :8098/ · /pos/ · /cd/ · :8096/health · 000 :8099/ (A 내려감)
--stop → LISTEN 0 · DB 0 · WT 0 · boot 프로세스 0 · 임시 상태 디렉토리 삭제
```
memory_pressure 여유: 시작 86% → 두 슬롯 전환 직후 85%.
tailscale status: CertDomains=["air-m1.taild09147.ts.net"] → HTTPS 인증서 켜진 것으로 보임(serve 자체는 미실행).

## 미검증 (명시)
- launchd 실제 load(bootstrap) · 재부팅 후 자동 기동 · daemon 루프 장시간 · 컨트롤러 자기 갱신(exec) 경로
- `tailscale serve` 실제 설정 · https 주소 브라우저 접속(MBP/iPad)
- 실채널(curiocity-sim-channel) 에 Air 에서 말풍선 커밋·push (테스트는 로컬 bare 리포로만)
- 캐시 미스 빌드(2.7GB 피크) 중 재배포 · 허브 5칸 동시 부하 시 메모리
- --install 실행 (PR 머지 전이라 main 에 스크립트 없음 → Kyu/오케 소관)

## 알아둘 점
- 러너가 이미 ~/.hub-runner/status-wt/mem-log.ndjson 에 메모리(used_gb·pressure)를 남기고 있었음. 이번 mem-log 는 별도 파일(~/.hub-runner/mem-log/)로 상위 RSS 를 포함하고, used_gb 를 active+wired+compressed 로 계산하므로 러너 값(~15GB, 캐시 포함 추정)보다 낮게 나온다(실측 7.4GB). 13GB 경보는 이 정의 기준.
- Air 에서는 8094/8095·8096/8098 을 상시 서버가 점유 → Air 위 수동 sim-try 는 다른 포트 필요(docs/ports.md 에 명시). 허브는 env 로 자기 포트를 받으므로 영향 없음.
- sim-boot-storeport 동시 상한 3: 허브 설계심 2 + 상시 A 가동 중이면 B 기동이 거절 → A 유지(설계대로 안전).
- 커밋 작성자: Air 에 git user 미설정이라 커밋에 -c user.name=KyuuuLee 지정.

## 이연 순증감
- 해소(+0 → 구현): 계획 S0 · S2 · S3 · S4 · S5
- 신규 이연 +2: S6 airstat 한 줄(상시 설계심 live sha·마지막 실패) · 셸 머리 배지에 last-fail 표시
- 유지: S1 은 --install 에 흡수 · S7(cloudflared/QRIS) · S8(dev-db 복사) 는 계획대로 Kyu 손 · iMac 예비는 Kyu 17:33 "나중"
- 순증감: −5 (계획 항목 해소) +2 (신규) = 순 −3

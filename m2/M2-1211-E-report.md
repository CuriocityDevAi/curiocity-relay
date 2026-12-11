M2-1211-E · 권장 Air · 설계심 메모리 약 1.2GB (빌드 순간 +2.7GB) · 말풍선 저장 = GitHub 비공개 리포 CuriocityDevAi/curiocity-sim-channel (bubbles/ · 기준은 paths/<id>/expected.json) · PR #235

## 산출물
- relay PR #235 https://github.com/CuriocityDevAi/curiocity-relay/pull/235 · 브랜치 M2-1211-E · 파일 1개 `plans/sim-always-on-20261211.md` (코드 수정 0 · 머지 안 함)

## 핵심
1. 구성: sim-build-fork(1회성 빌드) → assemble → sim-boot-storeport.sh(medusa develop :8094 + 시험 DB) → serve.mjs :8095 (+ 선택 cloudflared 웹훅 터널). 진입점 = scripts/sim-try.sh. Kyu 슬롯 8094/8095 는 허브 포트(8089~8093 · 8193~8197)와 겹치지 않음.
2. Air 실측: M1 16GB · memory_pressure 여유 87% (설계심 기동 중 85%) · 스왑 0 · AC · sleep 0. 허브 5칸 최대치는 mem-log 가 없어 **미검증** (추정 12~14GB).
3. 말풍선·기준은 이미 비공개 채널 리포에 자동 커밋·push 되는 구조(PR #116). relay 로 옮길 필요 없음. 단 Air 에서는 (a) SSH clone 실패(Host key verification failed) → SIM_CHANNEL_REPO 를 https 로, (b) git user.name 미설정 → GIT_AUTHOR/COMMITTER env 가 필요. push 전 pull 이 없어 MBP 와 동시에 쓰면 pending 이 됨 → 후속 코드 티켓 후보. 시나리오 기준 지문은 localStorage 라 기기마다 다름.
4. 재배포: launchd 10분 주기 sha 확인 → blue/green 슬롯(A 8094/8095 · B 8096/8098[port-map 등재 필요]) → 헬스 OK 일 때 tailscale serve 대상 전환 · 실패 시 A 유지. 사용 중(최근 10분 요청)이면 보류. 전환 뒤 열린 탭은 세션 토큰이 바뀌어 403 → 새로고침 1회 필요. 시험 DB 는 매 기동 새로 만들어짐.
5. 접속: tailscale serve → https://air-m1.taild09147.ts.net/ · tailnet 기기 전부 Kyu 계정이라 로그인 벽 생략 가능(초대·공개 도메인 시 필수). iPad(ipad163) 는 Tailscale offline 143일 → 출국 전 로그인 필요.
6. 판정: Air 권장. 의존성이 이미 있고 오늘 실기동에 성공했다. iMac 은 zero-cloud CI 유일 경로라 장애 범위가 큼. 조건 = mem-log 1주 실측에서 13GB 를 넘으면 iMac 재검토. iMac 칸은 "오케 제공 수치" 자리로 비워 둠.

## 실측 명령·출력 요약
- `/usr/bin/time -l node scripts/sim-build-fork.mjs meros-pos-cd --port 8095` → 41.11s real · max RSS 2.70GB · rc=0 (fork 84e3a7e · CD 062e467)
- `sim-boot-storeport.sh --port 8094 --ref origin/main` → READY 8094 062e467 (약 20초 · fallback_seed — ~/.curiocity/dev-db.env 없음)
- serve 8095 (SIM_CHANNEL=off 로 측정) → / · /pos/ · /cd/ 200 · medusa /health 200
- RSS: medusa npm 81 + cli 261 + 서버 693MB · serve 61MB · PG 시험 DB 백엔드 55MB → 합 약 1.15GB
- 종료 확인: 8094/8095 LISTEN 0 · storeport_sim_8094 DB 0 · sim worktree 0
- `ssh -T git@github.com` → Host key verification failed · `git ls-remote https://…curiocity-sim-channel.git` → OK
- 채널 리포: PRIVATE · bubbles 103건 · 마지막 push 12-07 13:26Z (MBP · KyuuuLee)
- `tailscale status` → air-m1.taild09147.ts.net · MagicDNS true · serve 설정 없음

## 미검증
- 허브 5칸 동시 최대 메모리 · Tailscale HTTPS 인증서 활성 여부 · MBP/iPad 브라우저의 실제 Tailscale 경유 접속 · cloudflared/QRIS 경로(Air 에 cloudflared·xendit env 없음) · iMac 전부(SSH 금지)

## 부수 흔적
- Air 에 fork dist 캐시를 새로 만듦: ~/.hub-runner/sim-build/{fork,fork-dist,storeport-cd-dist} (sim-try 가 재사용하는 정상 캐시) · ~/curiocity-live/sim-out/meros-pos-cd-p8095 조립물

## 이연 순증감
- +3 (후속 후보: S0 Air mem-log 설치 · S2 sim-always-on.sh+launchd 구현 · S4 channel push 전 pull --rebase) · 해소 0 → 순 +3

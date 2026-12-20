M1-1219-BM · relay #394 · head 937301961 · care · wing 켜고 끄기 남는 것 0 · CI 초록

쉬운 말 결론
1. PR #394(굽기 · 묶음 켜기)에 main 을 합쳤다. `sim-up.mjs` 가 부딪힌 곳은 둘 다 살렸다 — 이 PR 의 굽기와 main 의 건강 확인 · Host 막기.
2. 이 가지로 `ds care on` · `ds wing on` 을 켜고 껐다. 둘 다 떴고(11초 · 49초), 끈 뒤 남은 프로세스 · 포트 0. 상담봇은 열쇠 값이 아니라 파일 자리만 받는다.
3. CI 6개 초록(sim-e2e 는 건너뜀), 지금 main 과 다시 부딪히지 않는다. 머지는 R0 · 오케 몫.

## 한 일
- 작업 자리: `~/projects/curiocity-relay-wts/M1-1219-BM` (origin/M1-1219-BE 에서 시작한 가지 `M1-1219-BM`).
- `git merge origin/main` → 부딪힘 2곳:
  - `scripts/sim-up.mjs`: `bootBackends({ adapter, shas, … })` (이 PR) + `me.health` 계산 · `save()` (main) + env 에 `...screens` (이 PR) 와 `SIM_HOSTS` (main) 를 함께 둠. status 쪽(굽는 중 줄 + 건강 확인)은 저절로 합쳐짐.
  - `.github/workflows/sim-unit-floor.txt`: 796(이 PR) / 798(main) → 합친 뒤 센 값 **805**.
- 머지 커밋 937301961 을 `M1-1219-BM` 과 `M1-1219-BE` 에 push(PR #394 는 앞으로 감기로 갱신). PR #394 본문에 "main 맞춤" 한 줄 추가.
- main 과 비교한 차이는 3파일뿐: `scripts/sim-up.mjs` · `sim/core/boot/__tests__/sim-up.test.mjs` · `sim-unit-floor.txt`. 다른 파일 안 건드림.

## 실측 증거
- `cd sim && npm run test:unit` → 종료 0 · `sim-unit 초록 · 파일 61개 · 돈 시험 805개 · 바닥 값 805 · 문제 0건`
- `node --test sim/core/boot/__tests__/sim-up.test.mjs` → pass 20 · fail 0
- `bash scripts/sim-charter-check.sh --mode report` → `TOTAL:36` (main 과 같음, 늘지 않음)
- 켜고 끄기 (환경: SIM_UP_HOME=스크래치 · SIM_UP_PORT=18741 · SIM_CHANNEL=off · SIM_AO_STATE/HOME=빈 자리. 상시 8094/8095 · 실채널 · 러너 폴더 안 씀):
  - `sim-up.mjs care on` → 종료 0 · 11초 · `/` 200 · `care status` = 켜짐(건강 확인 2곳 통과). 서버 프로세스 env 에 `CAREAGENT_AI_KEY_FILE=~/.config/curiocity/app-keys/careagent-admin` (자리만, 값 없음) — main `boot.json` 그대로. `care off` → `남은 프로세스 0 · 남은 포트 0`, 기록한 pid 5개 모두 없음, 포트 18741/8374–8376 비었음.
  - `sim-up.mjs wing on` → 종료 0 · 49초 · `/` 200 · status 켜짐. `wing off` → `남은 프로세스 0 · 남은 포트 0`, 18741/8385–8388 비었음, `~/.hub-runner/sim-boot/` 목록 전후 같음.
  - 첫 wing 시도는 다른 세션의 Wing 이 8386 을 쥐고 있어 sim-up 이 "건드리지 않고 멈춘다"(종료 3)로 멈춤 — 설계대로. 그 세션이 내린 뒤 다시 켬.
  - 로그: /private/tmp/claude-501/s/714660992191/scratchpad/care-on.log · wing-on.log
- CI (head 937301961): charter · sim-unit · toy/replay · dup-gate · result 성공 · sim-e2e 건너뜀. `git merge-tree origin/main HEAD` → 최신 main 과 부딪힘 없음.

## 범용 5항
1. intake app 필드: 해당 없음(intake 안 건드림).
2. 레인 수 무관: 해당 없음(화면 코드 안 건드림). #394 시험은 칸 셋 · 넷 그대로.
3. whereOf 레인 3개: 해당 없음(안 건드림).
4. 단계 사진 레인 무관: 해당 없음(안 건드림).
5. 앱 이름 · 경로 금지: charter 합계 36 = main 36, 늘지 않음.

## 선택 3줄
- 선택지: A 새 가지 `M1-1219-BM` 으로 새 PR · B 머지 커밋을 `M1-1219-BE` 에 push 해 #394 를 갱신 · C 둘 다 push
- 채택: **C** (새 PR 은 열지 않음)
- 이유: R0 승인이 #394 에 있어 그 PR 을 머지 가능하게 하는 게 목적이고, 규칙대로 자기 작업 가지 `M1-1219-BM` 에도 같은 커밋을 올려 둠.

## 알아 둘 것
- 작업 중 실수: 명령 끝에 `git checkout origin/main -- .` 를 잘못 붙여 작업 자리가 main 판으로 덮였다. 커밋 전이었고 내 새 워크트리 안이라 `merge --abort` 후 같은 풀이를 다시 적용해 복구(위 시험은 복구 뒤 다시 돌림). 다른 자리 영향 없음.
- off 뒤 `SIM_UP_HOME/<앱>/run` 에 로그와 sim.zip 이 남는다(말풍선 · 기록 보존, 원래 설계).
- 소요: 약 40분 (20분 목표 넘김 — 다른 세션 Wing 포트 대기 · 실수 복구).

## 이연 순증감
- 새로 미룬 것 0 − 끝낸 미룬 것 0 = **0**

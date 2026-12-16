M2-1217-H · 착지 · token-meter Air 설치 켜짐 · 소급 6일 · runner_paths PR #319

쉬운 말 결론
1. Air 에서 토큰이 다시 세진다 — 측정기를 Air 에 올리고 한 번 돌렸더니 12-16 기록 10건이 전부 실제 숫자(device: air)로 바뀌어 relay 에 올라갔다(a7c3f3e71).
2. 덮였던 12-11~12-16 이 되살아났다 — "로그 없음" 149건 → 0건. 남은 숫자 없는 7건은 원래 잴 수 없는 오케-클라우드 일감이다(edeeeb03f).
3. Kyu 는 맥북프로를 열 때 아래 "Kyu 맥북프로 명령" 3줄을 붙여 넣어 그쪽 측정기를 끄면 된다(안 꺼도 #317 덕에 덮어쓰지는 않지만 쓸모가 없다).

## Kyu 맥북프로 명령
```
launchctl bootout gui/$(id -u)/com.curiocity.token-meter
mv ~/Library/LaunchAgents/com.curiocity.token-meter.plist ~/Library/LaunchAgents/com.curiocity.token-meter.plist.off
launchctl list | grep token-meter || echo token-meter-off
```
(마지막 줄이 `token-meter-off` 를 찍으면 내려간 것. 첫 줄이 "No such process" 를 내도 이미 꺼져 있다는 뜻이라 괜찮다.)

## REQ 별 실측

**1. 최신 받기** — 러너 폴더 `~/projects/curiocity-relay` 에서 `git pull --ff-only` → "Already up to date." exit 0 · HEAD = origin/main = `773e32dd4` · `git merge-base --is-ancestor 322a3ac HEAD` → 참(#317 포함). (러너 폴더에는 러너 자신의 claim 미커밋 변경이 있어 그 밖의 조작은 하지 않음.)

**2. 작업 clone** — `~/projects/curiocity-relay-tokens` 없음 → `git clone` exit 0 (HEAD 773e32dd4). `~/.hub-runner/config.json` 없음 → device = 기본값 `air` (extract 출력 "device=air" 로 확인). 기기 이름 `scutil --get ComputerName` = AIR-M1.

**3. 설치**
- `cp …/com.curiocity.token-meter.plist ~/Library/LaunchAgents/`
- `plutil -lint` → OK · exit 0
- `launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/com.curiocity.token-meter.plist` → exit 0
- `launchctl list | grep token-meter` → `-	0	com.curiocity.token-meter`
- 다른 launchd 항목(hub-runner · sim-channel-watch · peer-watch 등)은 손대지 않음.

**4. 첫 실행** — `launchctl kickstart gui/$(id -u)/com.curiocity.token-meter` exit 0 · 이후 `launchctl list` 마지막 종료 코드 0.
`~/.hub-runner/token-meter.log` 새 줄:
```
[2026-12-16T22:17:16Z] token-meter run start
To https://github.com/CuriocityDevAi/curiocity-relay.git
   773e32dd4..a7c3f3e71  HEAD -> main
[2026-12-16T22:17:22Z] token-meter run done
```
- run.sh 는 날짜를 UTC 로 잡으므로 "오늘" = 2026-12-16(UTC). `status/tokens/2026-12-16.jsonl` = 10건 · 숫자 있는 건 10 · log-not-found 0 · `"device":"air"` 10. 커밋 `a7c3f3e71`(측정기가 직접 push).
- 2026-12-17(UTC) 파일은 UTC 자정 이후 다음 30분 주기에 생긴다 — 미검증.

**5. 소급** — 작업 clone 에서 `node scripts/token-meter/extract.mjs --since 2026-12-11 --until 2026-12-16` exit 0 ("ccusage sessions loaded: 406").

| 날짜 | 전 건수 | 전 log-not-found | 후 건수 | 후 log-not-found | 후 실제 숫자 |
|---|---|---|---|---|---|
| 12-11 | 22 | 21 | 22 | 0 | 17 |
| 12-12 | 15 | 14 | 77 | 0 | 76 |
| 12-13 | 49 | 49 | 206 | 0 | 206 |
| 12-14 | 80 | 79 | 82 | 0 | 81 |
| 12-15 | 2 | 2 | 2 | 0 | 2 |
| 12-16 | 4 | 4 | 10 | 0 | 10 (첫 실행에서 이미 복구 · 소급은 변화 없음) |
| 합 | 172 | 169 | 399 | 0 | 392 |

숫자 없는 7건 = 전부 `"note":"oke-cloud: 측정 불가"`(원래 잴 수 없는 종류). Air 에 로그가 모두 남아 있어 6일 전부 바뀌었다. 건수가 는 것은 #317 이후 extract 가 Air 기기 일감 전체를 세기 때문(전에는 맥북프로에서 돌아 일부만 기록). 기존 파일은 손으로 고치지 않음 — extract.mjs 가 덮어쓴 것만.
커밋 `edeeeb03f` "feat(token-meter): M2-1217-H 12-11~12-15 소급 집계" → origin/main push (082aacda0..edeeeb03f).

**6. runner_paths PR** — PR #319 https://github.com/CuriocityDevAi/curiocity-relay/pull/319 · 가지 `M2-1217-H` · 커밋 `a8a954560` · worktree `~/projects/curiocity-relay-wts/M2-1217-H`.
- 변경: `gh_runner_watchdog.runner_paths` 블록(4줄)과 앞 줄 쉼표만 제거(diff 1+ 5−). `hub-runner-v8.11.mjs:5281` `wdCfg.runner_paths || GH_WATCHDOG_DEFAULT_PATHS` 실측 확인.
- `node -e require(runner-config.json)` 파싱 OK · `node --test scripts/test/hub-runner-gh-watchdog.test.mjs` → tests 37 · pass 37 · fail 0.
- CI(charter · dup-gate · sim-unit) 발의 시점 pending — 결과 미검증. 머지하지 않음.
- 선택지: (A) 블록 삭제 · (B) 새 경로 4개로 갱신 → A 채택: 기본값을 `gh-runner-watchdog.mjs` 한 곳만 정본으로 두면 장비가 바뀔 때 두 곳을 맞출 일이 없다.
- 주의: PR 본문 `processes: [hub.runner.gh-watchdog]` 는 relay `docs/feature-map.yaml` 에 없는 id — 게이트가 잡으면 오케가 id 를 고쳐야 함(미검증).

**7. 맥북프로** — 위 명령만 준비 · 실행하지 않음(접속 안 함).

## 알아둘 것
- 어설션 테스트 추가 안 함: [BUILD] 가 `scripts/**` 수정 금지라서. 기존 watchdog 테스트 37개 통과로 갈음.
- 측정기 자동 push 가 `main` 에 직접 올린다(run.sh 설계). 이번 소급 커밋도 같은 경로(status/tokens 만)로 올렸다 — 허브 git 가드에 막히지 않음(두 번 다 push 성공).

## 이연 순증감
새로 미룬 것 1(맥북프로 측정기 끄기 = Kyu 몫) − 끝낸 미룬 것 1(plan.json held "token-meter · watchdog · 기기 라벨" 중 Air 설치 · 소급) = **0**.

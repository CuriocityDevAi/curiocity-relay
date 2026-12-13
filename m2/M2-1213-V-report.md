M2-1213-V · **허브가 일하는 중에 머지해도 안전하다** (단, #263 은 반드시 "Create a merge commit") · #261 새 head `d7f558885462059fedde2c7226ec0af3af2fbf71`

## 쉬운 말 결론
1. 러너는 모든 허브가 쉴 때만 스스로 새 버전으로 바뀌고, 돌고 있는 허브 창은 죽지 않습니다. 감시 장치(peer-watch)는 머지 뒤 5분 안에 바로 바뀝니다.
2. 두 PR 의 충돌은 미리 풀어 올렸습니다. 머지 순서는 #263 → #261 입니다. **#263 을 squash 로 합치면 충돌이 다시 납니다.**
3. Kyu 가 꼭 설치할 것은 없습니다. Air 에 권장 설정 한 줄만 있습니다(아래).

## 오케가 머지할 때
- `gh pr merge 263 --merge` 를 먼저, 그다음 #261. 모의 머지: merge commit 이면 충돌 0 · squash 면 `scripts/hub-runner-v8.11.mjs` 충돌. 이 리포는 평소 squash 를 쓰지만 merge commit 도 허용돼 있습니다.
- #261 현재 상태: `MERGEABLE` / `CLEAN` · CI `charter` · `dup-gate` 통과.
- #261 head 가 `fc29395` → `d7f5588` 로 바뀌었습니다(내용은 #263 병합 + 버전 줄). 이전 head 에 받은 승인이 그대로 유효한지는 오케가 판단하세요.
- #261 브랜치에는 이제 #263 커밋이 들어 있습니다. #261 을 먼저 머지하면 #263 까지 같이 들어갑니다.

## 1. 머지하면 무슨 일이 일어나나 (줄 번호 = `d7f5588`)
| 질문 | 답 | 근거 |
|---|---|---|
| 러너가 스스로 바뀌나 | 예. 설치 명령 불필요. 10분마다(기본값) main 과 비교 → 사전 시험 → 링크 교체 → 종료 → launchd 가 다시 켬 | `scripts/hub-runner-v8.11.mjs:5874` · `6052` · `scripts/lib/self-update.mjs:67` · `scripts/hub-runner-install.sh:270` (KeepAlive) |
| 언제 | 러너가 맡긴 허브가 하나도 없고 처리 중인 claim 도 없을 때. 일하는 중이면 "보류" | `hub-runner-v8.11.mjs:5811` · `5469`(busy 등록) · `5513`(해제) |
| 허브 claude 가 죽나 | 아니오. 교체 때는 맡긴 허브가 없고, 허브 창은 러너와 다른 프로세스 묶음의 tmux 에 있음 | Air `ps`: tmux pid 975 · ppid 1 · pgid 975 / 러너 pgid 13914 · plist 에 `AbandonProcessGroup` 없음(러너 묶음만 정리) |
| 일감이 버려지거나 두 번 도나 | 코드상 아니오. 쉴 때만 교체. 시작 때 남은 `started` claim 은 done 또는 blocked 로 정리할 뿐 다시 투입하지 않음 | `hub-runner-v8.11.mjs` `recoverOrphanStartedClaimsAtStart` |

- 허브가 계속 바쁘면 교체가 그만큼 늦어질 뿐입니다.
- 러너가 옛 버전인 동안에도 `claim.mjs` · `tower.mjs` 처럼 새로 실행되는 스크립트는 폴더가 갱신되는 즉시 새 파일입니다. `claim.mjs` 의 새 동작(`device` 칸)은 `~/.hub-runner/config.json` 이 없으면 전과 같습니다.
- #263 은 그 설정 파일이 없으면 Air 가 전처럼 전 허브를 맡습니다. iMac 전환(`docs/imac-hub.md`)은 별도 절차이고 머지만으로는 옮겨지지 않습니다.
- **지난 교체 기록**(`~/.hub-runner/launchd.err.log`): v8.11.7 → v8.11.10 은 사전 시험 실패로 12-12 새벽~오전에 여러 번 막혔다가(v8.11.9 로는 켜진 기록 없음), 12-12 10:29 WIB 에 종료 → 약 2초 뒤 새 버전 기동 → 2초 뒤 heartbeat OK.
- **이번에는 막히지 않을 것으로 봅니다**: 합친 파일의 사전 시험 33개를 LANG 없는 환경에서 돌려 실패 0.
- **감시 장치 peer-watch**: 설치 명령 불필요. 5분마다 `git reset --hard origin/main` 후 실행하므로 허브가 바빠도 5분 안에 새 코드입니다(Air plist `ProgramArguments` 확인). 한 번 돌고 끝나는 작업이라 끊길 것이 없습니다.
- **mem-watch**: peer-watch 가 불러 쓰는 코드라 같이 바뀝니다. 러너의 메모리 값 · `alert_watch` 는 러너가 교체된 뒤에 바뀝니다. 그 사이 iMac 은 `alert_watch` 가 없으면 문자를 보내지 않습니다(`scripts/watch/alert-watch.mjs` `decideAlertWatch`).
- **mem-log** 는 별도 폴더(`sim-always-on`)의 스크립트라 이 머지와 무관합니다.
- 이미 켜 둔 tower 화면은 옛 코드 그대로입니다. 껐다 켜면 새 화면입니다.

## 3. 충돌 풀기
- `scripts/hub-runner-v8.11.mjs` 1곳: 버전 주석(v8.11.12 1줄 + v8.11.13 2줄)을 모두 남기고 `const RUNNER_VERSION = 'v8.11.13';` 하나만. `node --check` 종료 0.
- `git push origin M2-1213-V:M0-1212-H` 종료 0. #263 브랜치와 main 은 건드리지 않음. 새 PR 없음.

## 시험 결과
명령: `HOME=<임시> node --test --test-reporter=tap scripts/__tests__/*.test.mjs scripts/test/*.test.mjs`

| 대상 | 전체 | 통과 | 실패 | 종료 |
|---|---|---|---|---|
| 합친 것 `d7f5588` | 1355 | 1335 | 20 | 1 |
| #261 병합 전 `fc29395` | 1337 | 1317 | 20 | 1 |
| #263 `75f928a` | 1280 | 1261 | 19 | 1 |

- **병합으로 새로 생긴 실패 0** (합친 것의 실패 이름은 모두 두 부모 중 하나에 있음). 통과 +18 = 새로 들어온 시험.
- 실패가 M2-1213-U 의 14건이 아니라 20건입니다. 같은 조건의 병합 전 `fc29395` 도 20건입니다. 늘어난 6건은 임시 HOME 때문으로 추정하며 확인하지 않았습니다.
- 사전 시험: `env -i`(LANG 없음)로 33개 플래그 실패 0.
- `node scripts/peer-watch.mjs --selftest`: 9/9 · sync 3/3 · 종료 0.
- 로그: `/private/tmp/claude-501/s/379013747071/scratchpad/` 의 `merged.tap` · `fc29395a.tap` · `75f928a0.tap` · `pw.log` (임시 폴더라 지워질 수 있음).

실패 20건 목록(합친 것):
- M0 · M2 · M3 fixture — 감지 + resets_at ISO
- plan.json
- `scripts/test/ci-watch-m2-1129-k.test.mjs` · `runner-alerts.test.mjs` · `tower-m2-1203-e.test.mjs`
- T-5d · T-5e · T-5f · T-GH1 · T-GH2 · T-GH3 · T-GH4 · T-K1 · T-L2 · T-L4 · T-P1 · T-P3
- W10-no-duplicate

## 4. 머지 뒤 Kyu 가 칠 것 (Air 에서)
필수 설치는 없습니다. 아래 1번은 권장 설정이며 머지 전에 해도 됩니다. 지금 Air 에는 안 들어가 있음을 확인했습니다.

1. **어느 창**: Air 의 터미널 앱에서 새 창(허브 창 말고).
   **붙여넣기**: `git -C ~/.peer-watch-relay config http.lowSpeedLimit 1 && git -C ~/.peer-watch-relay config http.lowSpeedTime 20`
   **정상**: 아무 글자도 안 나오고 다음 입력 줄이 뜹니다. 재시작 불필요. (인터넷이 답이 없을 때 감시 장치가 통째로 멈추는 것을 막습니다.)
2. **확인(선택)**: 같은 창에 `git -C ~/.peer-watch-relay config --get-regexp http.lowspeed`
   **정상**: `http.lowspeedlimit 1` 과 `http.lowspeedtime 20` 두 줄.
3. **확인(선택, 허브가 모두 쉰 뒤 10분쯤)**: 같은 창에 `grep -a "시작 · v8" ~/.hub-runner/launchd.err.log | tail -1 | cut -c1-60`
   **정상**: `[hub-runner-v8.11.13 ...` 로 시작. 옛 번호면 아직 허브가 일하는 중이거나 막힌 것입니다(tower 머리줄에 `대기` 또는 `막힘` 표시).

## 미검증
- 실제 머지 뒤의 Air 러너 교체 · 실제 텔레그램 발송 · 실제 메모리 위험 상태.
- 사전 시험은 임시 HOME · 임시 tmux 소켓에서 돌렸고, launchd 안에서 돌린 것은 아닙니다.
- #263 · #261 의 코드 전체 리뷰는 이번 범위가 아닙니다(머지 영향과 충돌만 확인).
- #263 의 iMac 전환 절차.

## 참고
- 과제의 "10분 안에 리포트 초안"은 프롬프트의 "리포트는 마지막에 한 번만 저장" 때문에 따르지 않고 한 번에 올렸습니다.
- 작업 worktree: `~/projects/curiocity-relay-wts/M2-1213-V`.

## 이연 순증감
0 (새로 미룬 것 0 · 끝낸 미룬 것 0)

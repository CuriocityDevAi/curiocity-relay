M1-1211-J · fetch 5분 · 시간당 최대 12회 · 링크 보호 · 테스트 35/35 · PR #239

PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/239 (브랜치 M1-1211-I · 커밋 800c0c204 · 머지 안 함)

## 한 일
- REQ1: fetch 간격 30초 → 300초 (`TOWER_GH_FETCH_SEC` · 하한 60초). tower 실행 중에만 받고 화면 새로고침은 로컬 사본만 읽음. `r` 키는 즉시 1회, 마지막 fetch 60초 안이면 무시.
- REQ2: tower 의 git fetch 는 `main runner-status ci-watch-state` 한 번 하나뿐. tower 는 `maybeGitFetch` 를 부르지 않고 있었고, `r` 키의 `resetFetchGuard()` 는 쓰이지 않는 가드를 리셋하던 코드라 제거. 시간당 상한 테스트: 자동 12 · `r` 연타 60. (`ci-watch-v2.mjs` 의 `maybeGitFetch` 는 별도 도구라 안 건드림)
- REQ3: 임계 Air 10분 · iMac 12분 유지. 근거: 나이를 "사본 받은 시각 − heartbeat 시각" 으로 계산해 5분 간격이 나이에 섞이지 않음 (감지는 최대 5분 늦음).
- REQ4: 아래 「링크 원인」
- REQ5: PR 본문 첫 줄에 "GitHub 호출: 시간당 최대 12회" 추가.

## 링크 원인 (12-11 20:53)
- `scripts/__tests__/hub-runner-symlink-main.test.mjs` 가 러너를 `--all --once --dry-run` 으로 실 HOME 에서 실행. dry-run 이 self-update 를 막지 않아 `hub-runner.mjs` → M1-1211-I worktree. M1-1211-I 의 전체 `node --test`(13:53:10Z) 시각과 일치.
- `--selftest-selfupdate-busy-wait` 도 `ci-watch.mjs` 링크를 실행 중인 폴더로 바꿈 (임시 HOME 에서 재현).
- 같은 시각 main-guard 가 M1-1211-I worktree 의 미커밋 변경을 rescue 처리 (`~/.hub-runner/rescue/20261211T135326Z`).
- 수정: dry-run 은 self-update·boot pending 처리 안 함 · selftest 는 ci-watch 배포 안 함 · 실 홈 `~/.hub-runner` 링크는 git worktree 를 가리킬 수 없음 · 위 테스트는 임시 HOME·임시 리포로 격리.
- 재발 방지 테스트는 수정 전 러너에서 실패("hub-runner.mjs 링크가 생김"), 수정 후 통과.
- 러너에는 머지 후에 반영됨. 머지 전에는 main 의 위 테스트를 돌리면 같은 일이 다시 날 수 있음.

## 참고 — GitHub 호출
- "12회" 는 git fetch 만. tower 의 기존 `gh` API 대기열 조회(러너 작업 중 30초 · 쉴 때 5분)는 이번 범위 밖이라 그대로이며, GitHub 호출을 더 줄이려면 이쪽이 다음 대상.

## 로그
- tower-gh-truth + symlink-main: 35/35
- 관련 테스트(링크 원인과 무관한 파일 + guards · sim-procs · symlink-main): 743 중 733 통과 · 10 실패. 실패 파일을 `bbbff2d97` 에서 돌려 실패 목록 동일 확인. `scripts/test/hub-runner-*` · claim-push-recover · ci-health · ci-wait · sim-build-fork 는 안 돌림.
- 실데이터 `collectData()`: `데이터 출처: GitHub · 기준 21:07 WIB (0분 전) · Air 러너 갱신 21:06 WIB` · air ok 1분 · imac online 3분
- selftest 37/37 (preflight 32 + selfupdate 5 · 각각 임시 HOME):

```
node --check → status=0
selftest --selftest-stale-lock → status=0 [selftest-stale-lock] OK · 사망 PID lock 즉시 stale 처리 · 10분 대기 없음
selftest --selftest-merge-fail3 → status=0 [selftest-merge-fail3] OK · 연속 3회 → summarized=true · 4회 반복 억제 · 키 변경 시 리셋
selftest --selftest-report-path-off → status=0 [selftest-report-path-off] OK · flag off → false · 기본 on · ${ABS_PATH} 치환 정상
selftest --selftest-main-guard-d → status=0 [selftest-main-guard-D] OK
selftest --selftest-main-guard-e → status=0 [selftest-main-guard-E] OK
selftest --selftest-head-moved-unrelated → status=0 [selftest-head-moved-unrelated] OK · HEAD 이동 + report 미터치 → head-moved 안 됨 (timeout)
selftest --selftest-safe-push-detached → status=0 [selftest-safe-push-detached] OK · detached + feature-branch 모두 not-on-main 거부
selftest --selftest-watchdog-fork-wake → status=0 [selftest-watchdog-fork-wake] PASS · 4 checks
selftest --selftest-login-expiry → status=0 [selftest-login-expiry] OK
selftest --selftest-pane-busy-ext → status=0 [selftest-pane-busy-ext] OK
selftest --selftest-report-intermediate → status=0 [selftest-report-intermediate] OK
selftest --selftest-proxy-land-busy → status=0 [selftest-proxy-land-busy] OK
selftest --selftest-pane-busy-stable → status=0 [selftest-pane-busy-stable] OK
selftest --selftest-bug1-cwd-fix → status=0 [selftest-bug1-cwd-fix] OK · tryAppendKnowledgeMemo 3건 모두 cfg.cwd 사용
selftest --selftest-bug2-early-collect → status=0 [selftest-bug2-early-collect] OK · 60min 미달 조기 수거 코드 확인
selftest --selftest-bug3-dispatch-guard → status=0 [selftest-bug3-dispatch-guard] OK · relay started claim dispatch 보류 코드 확인
selftest --selftest-bug4-shell-report-done → status=0 [selftest-bug4-shell-report-done] OK · shell-pane 리포트 존재 시 done 분기 확인
selftest --selftest-bug5-untracked-pull → status=0 [selftest-bug5-untracked-pull] OK · untracked-only autostash pull 코드 확인
selftest --selftest-prompt-file → status=0 [selftest-prompt-file] OK · 프롬프트 파일 전달 구현 확인
selftest --selftest-continuation-stuck → status=0 [selftest-continuation-stuck] OK · 이어쓰기 프롬프트 복구 구현 확인
selftest --selftest-guard-git-block → status=0 [selftest-guard-git-block] OK · git+gh guard 존재 · 실행 비트 확인
selftest --selftest-guard-gh-block → status=0 [selftest-guard-gh-block] OK · gh pr merge 차단 확인
selftest --selftest-max-turns-parse → status=0 [selftest-max-turns-parse] OK
selftest --selftest-bug7-relay-report-early-recover → status=0 [selftest-bug7-relay-report-early-recover] OK · relay-report 조기 착지 구현 확인
selftest --selftest-m1206c-untracked-quarantine → status=0 [selftest-m1206c-untracked-quarantine] OK · untracked 2건 quarantine 이동 → pull 성공 · 파일 보존 확인
selftest --selftest-m1210a-note-let → status=0 [selftest-m1210a-note-let] OK · const 재할당 TypeError 재현 + let 분리로 report_src append 성공
selftest --selftest-m1210a-state-reset → status=0 [selftest-m1210a-state-reset] OK · 상태 파일 reset → merge 성공 · 백업 보존 · mode-only 무시 확인
selftest --selftest-m1211b-status-wt-heal → status=0 [selftest-m1211b-status-wt-heal] OK · 일반 폴더 → quarantine → worktree add 성공 · 쓰기 가드 확인
selftest --selftest-m1211b-tmux-backend → status=0 [selftest-m1211b-tmux-backend] OK · tmux=true · display=tmux/display_backend=tmux → tmux
selftest --selftest-m1211c-paste-send → status=0 [selftest-m1211c-paste-send] OK · 읽기 전용 client 붙은 칸 paste send+ctrl-c+Enter 실행 · send-keys 거절(client is read-only) · 실패 
selftest --selftest-m1211c-stale-claim → status=0 [selftest-m1211c-stale-claim] OK · m2 stale=M2-1129-X,M2-1130-S · 47h·done·타허브 제외 · note 원문 보존
selftest --selftest-m1211i-model-pick → status=0 [selftest-m1211i-model-pick] OK · opus/sonnet/없음/대문자 5건 · pick·spawn 같은 함수
selftest --selftest-selfupdate-busy-wait → status=0 [selftest-selfupdate-busy-wait] OK · busy 상태에서 self-update 보류
selftest --selftest-selfupdate-ciwatch → status=0 [selftest-selfupdate-ciwatch] OK · symlink·no-op·소스갱신투명·래퍼 4 분기 정상
selftest --selftest-selfupdate-rollback → status=0 [selftest-selfupdate-rollback] OK · confirm→bootCount=1 · 2차=rollback · currentScript 불일치=stale
selftest --selftest-selfupdate-detect → status=0 [selftest-selfupdate-detect] OK · (a) 동일 (b) bytesDiffer (c) renamed 세 경로 감지
selftest --selftest-selfupdate-loop-guard → status=0 [selftest-selfupdate-loop-guard] OK · 같은 sha 재시도 안 함 · 새 sha 는 시도 · event_written 갱신
```

- 실행 후 링크:

```
readlink /Users/kyu.lee/.hub-runner/bin/hub-runner.mjs
/Users/kyu.lee/projects/curiocity-relay/scripts/hub-runner-v8.11.mjs
readlink /Users/kyu.lee/.hub-runner/bin/ci-watch.mjs
/Users/kyu.lee/projects/curiocity-relay/scripts/ci-watch.mjs
```

## 이연 (순증감 +3 · 해소 0)
1. `hub-runner-install.sh` 를 worktree 에서 실행하면 여전히 링크가 바뀜 (셸 `ln` 이라 이번 보호 밖).
2. 러너를 dry-run 없이 worktree 에서 띄우면 main-guard 가 그 worktree 를 되돌릴 수 있음.
3. 안 돌린 `scripts/test/hub-runner-*` 등이 실 HOME·실 리포를 건드리는지 미점검.

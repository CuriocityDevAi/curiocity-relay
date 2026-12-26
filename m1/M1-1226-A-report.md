M1-1226-A · #425 main 위로 ✓ · v8.11.16 · 시험 통과 54/54 · preflight status=0 ✓ · CI ✓

## 쉬운 말 결론
1. #425 를 #415 가 들어간 main 위로 다시 올렸고, 러너 번호는 v8.11.16 입니다. 충돌은 풀렸고 CI 검사 3개(charter · dup-gate · sim-unit)가 모두 초록입니다.
2. 머지는 하지 않았습니다. 승인(R0-1226-A)은 옛 커밋 `9803c0d` 에 대한 것이고, 새 커밋은 `e731663` 입니다. 달라진 것은 충돌 줄 · 번호 · 시험 단언뿐입니다.

## 미검증
- 실제 러너가 새 코드로 갈아타는 것과 tower 화면. 머지 뒤 `all.json` 의 `runner` 가 `v8.11.16+…` 인지 보면 됩니다.

## 한 것
- PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/425 (가지 `M1-1225-A` · `--force-with-lease` 로 push · 새 PR 없음)
- rebase 를 골랐습니다. 충돌이 버전 줄 한 곳뿐이고 커밋 2개가 그대로 남아 승인받은 내용과 비교하기 쉽습니다.
- `hub-runner-v8.11.mjs`: #415(v8.11.15) · #425(v8.11.16) 설명 주석을 둘 다 남기고 번호를 올렸습니다. 첫 커밋 제목의 번호도 v8.11.16 으로 맞췄습니다.
- `hub-runner-drain-restart.test.mjs`: 버전 단언을 v8.11.16 으로 바꿨습니다.
- 묶음 해시는 이제 파일 36개이고, `machine-guard.mjs` · `device-config.mjs` 가 들어 있습니다. "실제 러너 본체" 시험도 통과했습니다.
- PR 본문에 새 preflight 로그를 붙이고, 옛 번호와 "#415 와 겹치는 줄" 절을 지금 상태로 고쳤습니다.

## 시험
- 지정 6개 파일: 54/54 통과 · 종료 코드 0.
- 러너 · tower · ci-watch 관련 시험 파일 95개: 이 PR 은 빨강 6개. 6개 모두 rebase 바닥인 main(`569aa535d5`)에서도 실패한 시험 이름까지 같습니다.
  - `ledger-check` · `tower-v4` · `ci-watch-m2-1129-k` · `ci-watch-v2` · `tower-m2-1203-e` · `hub-runner-usage-limit`
- main 에서만 빨강: `runner-alerts`(이 PR 이 고침). `self-update-bundle` 은 main 에 없는 새 시험입니다.

## 본 문제 (고치지 않음)
- `scripts/test/hub-runner-usage-limit.test.mjs` 3건이 main 에서도 빨강입니다. 기대값은 `2026-11-30`, 실제는 `2027-11-30` 입니다. 그 날짜가 지나 다음 해로 풀이되는 것으로 보이며, 원인 코드는 확인하지 않았습니다. #425 본문의 옛 빨강 5개 목록에는 없던 것입니다.

## 이연
- 순증감 +1 (위 `hub-runner-usage-limit` 날짜 시험).

## 실행 로그 · preflight
```
HEAD e731663a25341386df7db8bfdfc87ea581be155e
selftests=37 (기본 목록)
node --check hub-runner-v8.11.mjs → status=0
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
selftest --selftest-m1211c-paste-send → status=0 [selftest-m1211c-paste-send] OK · 읽기 전용 client 붙은 칸 paste send+ctrl-c+Enter 실행 · send-keys 거절(client is read-only) · 실패 사유="tmux paste-buffer 실패: can't find pane: %99999"
selftest --selftest-m1211c-stale-claim → status=0 [selftest-m1211c-stale-claim] OK · m2 stale=M2-1129-X,M2-1130-S · 47h·done·타허브 제외 · note 원문 보존
selftest --selftest-m1211i-model-pick → status=0 [selftest-m1211i-model-pick] OK · opus/sonnet/없음/대문자 7건 · pick·spawn 같은 함수
selftest --selftest-m1212i-device → status=0 [selftest-m1212i-device] OK · 설정 없음/만/빼고/깨짐 · 화면 없는 실행 한글 보존
selftest --selftest-selfupdate-busy-wait → status=0 [selftest-selfupdate-busy-wait] OK · busy 중 비우기 · 끝난 뒤 apply
selftest --selftest-selfupdate-drain-gate → status=0 [selftest-selfupdate-drain-gate] OK · 비우는 중 pickNext 앞에서 건너뜀 · apply 예외면 집기 재개
selftest --selftest-m1213v-append-keep → status=0 [selftest-m1213v-append-keep] OK · append 줄이 safePull 뒤에도 남고 heartbeat 커밋으로 올라감
selftest --selftest-m1213x-outage → status=0 [selftest-m1213x-outage] OK · 끊김 20분 · 일감 2개 · 일시정지 · 두 기기가 같은 상태 파일을 다르게 바꿈 모두 복귀 첫 tick 에 풀림
preflight ok=true status=0
exit=0
```

## 실행 로그 · 지정 시험 6개
```
ℹ tests 54
ℹ pass 54
ℹ fail 0
ℹ skipped 0
```

## 실행 로그 · 넓은 비교의 빨강
```
[pr] files=95
scripts/__tests__/ledger-check.test.mjs rc=1  pass 17 fail 1 
scripts/__tests__/tower-v4.test.mjs rc=1  pass 55 fail 1 
scripts/test/ci-watch-m2-1129-k.test.mjs rc=1  pass 0 fail 1 
scripts/test/ci-watch-v2.test.mjs rc=1  pass 69 fail 14 
scripts/test/hub-runner-usage-limit.test.mjs rc=1  pass 7 fail 3 
scripts/test/tower-m2-1203-e.test.mjs rc=1  pass 0 fail 1 
[main] files=95
scripts/__tests__/ledger-check.test.mjs rc=1  pass 17 fail 1 
scripts/__tests__/tower-v4.test.mjs rc=1  pass 55 fail 1 
scripts/test/ci-watch-m2-1129-k.test.mjs rc=1  pass 0 fail 1 
scripts/test/ci-watch-v2.test.mjs rc=1  pass 69 fail 14 
scripts/test/hub-runner-usage-limit.test.mjs rc=1  pass 7 fail 3 
scripts/test/runner-alerts.test.mjs rc=1  pass 0 fail 1 
scripts/test/self-update-bundle.test.mjs rc=1 
scripts/test/tower-m2-1203-e.test.mjs rc=1  pass 0 fail 1 
```

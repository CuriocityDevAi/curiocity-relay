M1-1225-A · 재현 ✓ · PR #425 · 시험 통과 65/70 파일(남은 5개는 main 에서도 같은 빨강) · preflight status=0 ✓

이 PR 이 머지되면 러너는 자기가 불러 쓰는 `scripts/lib` 파일만 바뀌어도 새 코드로 갈아탑니다. 지금 도는 옛 러너도 이번 머지는 감지합니다.
해결된 claim push 경보는 러너가 스스로 지우고, 아직 안 풀린 경보는 tower 문제 칸에 보입니다.

- PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/425 (커밋 9803c0d8e9 · CI 3개 통과 · 충돌 없음)
- 미검증: 실제 러너의 갈아타기 · 실제 경보 파일 삭제 · tower 실제 화면. 머지 뒤 `all.json` 의 `runner` 가 `v8.11.15+…` 이고 `claim_push_alert` 가 null 이면 된 것입니다.

## 원장과 다른 점
- "lib 만 고친 머지 78건" 은 맞지 않습니다. 78개는 `scripts/` 전체 커밋 수이고, `scripts/lib` 를 바꾼 것은 2개(#359 · #411)입니다. 둘 다 `ci-health.mjs` 이고, 러너가 실제로 못 받은 것은 이 둘입니다.
- "경보를 지우는 코드 없음" 은 지금 러너(v8.11)에서는 맞습니다. 옛 v8.8 에는 done · cancelled 때 지우는 코드가 있었습니다.

## 한 일
1. **재현**: 가짜 git ref 에서 lib 만 바꾸면 옛 판정은 `changed=false` 였습니다. 실제 이력(6cdab37 → origin/main)도 같았습니다.
2. **갱신 감지**: 본체와 import 로 이어진 lib 34개를 묶어 비교합니다. 디스크가 origin 보다 뒤처져 있으면 기다립니다.
3. **preflight**: 고칠 필요가 없었습니다. 깨진 lib 와 없는 lib 는 본체 `node --check` 를 통과하지만 시동 import 에서 막힙니다. blocked event 기록 함수가 파일을 남기는 것까지 시험했습니다.
4. **버전**: 러너 v8.11.15 · tower 1.65.
5. **경보**: 실패한 claim 이나 그 뒤 claim 이 origin 에 있으면 파일을 지웁니다. 지금 남아 있는 M2-1219-DI 경보도 해제 대상으로 판정됐습니다.
6. **시험 수리**: `runner-alerts` 의 옛 단언 2개는 main 에서도 빨강이어서 지금 문구에 맞췄습니다.

## #415 와의 관계
- 충돌은 `hub-runner-v8.11.mjs` 버전 번호 위 설명 주석 1곳입니다. 어느 쪽이 먼저 머지돼도 됩니다.
- 나중 쪽은 주석을 둘 다 남기고 번호를 v8.11.16 으로 올리면 됩니다(`hub-runner-drain-restart.test.mjs` 의 번호도 함께).

## 이연 순증감: 0 (해소 2 · 새로 2)
- 해소: 대조표 15 · 16 (머지 뒤 확정)
- 새로 ①: 되돌리기 안전망이 같은 파일 이름의 갱신에서는 옛 코드로 돌아가지 못합니다. `prev_abs` 와 `next_abs` 가 둘 다 `hub-runner-v8.11.mjs` 이기 때문입니다. 코드를 읽고 안 것이고 실행해 보지는 않았습니다. 이 PR 이전부터 그랬습니다.
- 새로 ②: main 에서 이미 빨강인 시험 파일 5개 — `ledger-check` · `tower-v4` · `ci-watch-m2-1129-k` · `ci-watch-v2` · `tower-m2-1203-e`. 임시 HOME 에서 쟀으므로 일부는 환경 탓일 수 있습니다.

## 명령과 로그
모든 시험은 임시 HOME 에서 돌렸고, 러너 폴더와 `~/.hub-runner` 의 실제 파일에는 쓰지 않았습니다(이 리포트 제외).

재현 — `node --test scripts/test/self-update-bundle.test.mjs` (수정 전 코드)
```
✔ 재현: 본체 해시만 넘기면(옛 방식) lib 만 바뀐 머지는 up-to-date (265.790625ms)
ℹ tests 1
ℹ suites 0
ℹ pass 1
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 408.931541
```

실제 이력 판정
```
옛 판정 · 6cdab37 → origin/main: {"changed":false,"reason":"up-to-date"}
새 판정 · 6cdab37 → origin/main: {"changed":true,"bytesDiffer":false,"libsDiffer":true,"changedFiles":["scripts/lib/ci-health.mjs"]}
옛 판정 · 6cdab37 → 이 PR: {"changed":true,"bytesDiffer":true}
남아 있는 M2-1219-DI 경보 → 해제 대상: true
```

최종 커밋에서 다시 돌린 핵심 시험 — `node --test <파일>`
```
exit=0 ℹ pass 8 ℹ fail 0  scripts/test/self-update-bundle.test.mjs
exit=0 ℹ pass 15 ℹ fail 0  scripts/__tests__/hub-runner-drain-restart.test.mjs
exit=0 ℹ pass 7 ℹ fail 0  scripts/test/claim-push-recover.test.mjs
exit=0 ℹ pass 1 ℹ fail 0  scripts/test/runner-alerts.test.mjs
```

관련 시험 전체 (rebase 전 같은 코드 · 파일별 종료 코드)
```
exit=0 pass=14 fail=0 scripts/__tests__/alert-notify.test.mjs
exit=0 pass=7 fail=0 scripts/__tests__/ci-watch-web-today.test.mjs
exit=0 pass=25 fail=0 scripts/__tests__/cmds.test.mjs
exit=0 pass=6 fail=0 scripts/__tests__/hangul-keys.test.mjs
exit=0 pass=15 fail=0 scripts/__tests__/hub-runner-drain-restart.test.mjs
exit=0 pass=29 fail=0 scripts/__tests__/hub-runner-guards.test.mjs
exit=0 pass=1 fail=0 scripts/__tests__/hub-runner-preflight-env.test.mjs
exit=0 pass=5 fail=0 scripts/__tests__/hub-runner-sim-procs-cleanup.test.mjs
exit=0 pass=3 fail=0 scripts/__tests__/hub-runner-symlink-main.test.mjs
exit=0 pass=2 fail=0 scripts/__tests__/hub-runner-timeout-job-procs.test.mjs
exit=1 pass=17 fail=1 scripts/__tests__/ledger-check.test.mjs
      ✖ 리포의 지금 ledger/plan.json 이 검사기를 통과하고 tower 검사도 새 문제 없음
    ✖ failing tests:
    ✖ 리포의 지금 ledger/plan.json 이 검사기를 통과하고 tower 검사도 새 문제 없음
    ✖ 하위 호환 — tower 가 쓰는 watch/plan.mjs 가 새 칸을 그대로 받아들임
exit=0 pass=29 fail=0 scripts/__tests__/ledger-sync.test.mjs
exit=0 pass=13 fail=0 scripts/__tests__/peer-watch-telegram.test.mjs
exit=0 pass=15 fail=0 scripts/__tests__/plan-drift.test.mjs
exit=0 pass=17 fail=0 scripts/__tests__/tower-ci-runners.test.mjs
exit=0 pass=43 fail=0 scripts/__tests__/tower-computed.test.mjs
exit=0 pass=24 fail=0 scripts/__tests__/tower-export-size.test.mjs
exit=0 pass=18 fail=0 scripts/__tests__/tower-export-v2.test.mjs
exit=0 pass=11 fail=0 scripts/__tests__/tower-export-waits.test.mjs
exit=0 pass=54 fail=0 scripts/__tests__/tower-gh-truth.test.mjs
exit=0 pass=20 fail=0 scripts/__tests__/tower-origin.test.mjs
exit=0 pass=2 fail=0 scripts/__tests__/tower-public-names.test.mjs
exit=0 pass=55 fail=0 scripts/__tests__/tower-reqs-format.test.mjs
exit=0 pass=8 fail=0 scripts/__tests__/tower-today-count.test.mjs
exit=1 pass=55 fail=1 scripts/__tests__/tower-v4.test.mjs
      ✖ 리포의 초기값이 스키마를 지킨다 · 망가진 파일은 문장으로 알린다
    ✖ failing tests:
    ✖ plan.json
    ✖ 리포의 초기값이 스키마를 지킨다 · 망가진 파일은 문장으로 알린다
exit=0 pass=6 fail=0 scripts/test/ci-watch-deploy.test.mjs
exit=0 pass=9 fail=0 scripts/test/ci-watch-hubqueue-claim.test.mjs
exit=0 pass=15 fail=0 scripts/test/ci-watch-k.test.mjs
exit=0 pass=17 fail=0 scripts/test/ci-watch-m0-1202-e.test.mjs
exit=1 pass=0 fail=1 scripts/test/ci-watch-m2-1129-k.test.mjs
    ✖ failing tests:
    ✖ scripts/test/ci-watch-m2-1129-k.test.mjs
exit=0 pass=49 fail=0 scripts/test/ci-watch-machines.test.mjs
exit=0 pass=1 fail=0 scripts/test/ci-watch-prompt-id.test.mjs
exit=0 pass=3 fail=0 scripts/test/ci-watch-restart-loop.test.mjs
exit=0 pass=7 fail=0 scripts/test/ci-watch-s.test.mjs
exit=0 pass=7 fail=0 scripts/test/ci-watch-spec-guard.test.mjs
exit=0 pass=10 fail=0 scripts/test/ci-watch-stall.test.mjs
exit=0 pass=5 fail=0 scripts/test/ci-watch-stop.test.mjs
exit=0 pass=5 fail=0 scripts/test/ci-watch-t.test.mjs
exit=1 pass=69 fail=14 scripts/test/ci-watch-v2.test.mjs
    ✖ failing tests:
    ✖ T-5d: buildPipelineView — 리포트 PR URL → pr 칸, CI jsonl → ci_result
    ✖ T-5e: buildPipelineView — PR URL 있고 CI 매칭 없음 → ci_pending (예측)
    ✖ T-5f: buildPipelineView — pipeline.jsonl merged + 11분 전 → 숨김, doneToday 증가
    ✖ T-GH1: all.json in_progress → ci_pending 카드 ci_running 으로 승격
    ✖ T-GH2: ci_pending 카드가 어떤 pool 에도 없으면 storeport-heavy queuedPrs 에 추가
    ✖ T-GH3: fetchForkRuns 주입 → fork-heavy inProgressItems 추가, 카드 ci_running 승격
    ✖ T-GH4: fetchForkRuns 주입 → fork-heavy queuedPrs 추가, CI 큐 FH 1 표시
    ✖ T-K1: R0 done claim + APPROVE 리포트 → ciJobsDoneToday 증가, inProgress 제외
    ✖ T-L2: done+open PR → inProgress 유지
    ✖ T-L4: ci_pending + DIRTY merge → 주의에 "충돌 — rebase 필요" 표시
    ✖ T-N1: buildExtendedView — origin/main done claim → doneToday 반영 (stale 방지)
exit=0 pass=1 fail=0 scripts/test/ci-watch-w.test.mjs
exit=0 pass=10 fail=0 scripts/test/ci-watch-w110.test.mjs
exit=0 pass=15 fail=0 scripts/test/ci-watch-w111.test.mjs
exit=0 pass=15 fail=0 scripts/test/ci-watch-w112.test.mjs
exit=0 pass=13 fail=0 scripts/test/ci-watch-w113.test.mjs
exit=0 pass=10 fail=0 scripts/test/ci-watch-w114.test.mjs
exit=0 pass=11 fail=0 scripts/test/ci-watch-w115.test.mjs
exit=0 pass=14 fail=0 scripts/test/ci-watch-w119.test.mjs
exit=0 pass=13 fail=0 scripts/test/ci-watch-w121.test.mjs
exit=0 pass=4 fail=0 scripts/test/ci-watch-w122.test.mjs
exit=0 pass=32 fail=0 scripts/test/ci-watch-w123.test.mjs
exit=0 pass=3 fail=0 scripts/test/ci-watch-w125.test.mjs
exit=0 pass=5 fail=0 scripts/test/ci-watch-w126.test.mjs
exit=0 pass=4 fail=0 scripts/test/ci-watch-w131.test.mjs
exit=0 pass=8 fail=0 scripts/test/ci-watch-w157.test.mjs
exit=0 pass=5 fail=0 scripts/test/ci-watch-w158.test.mjs
exit=0 pass=10 fail=0 scripts/test/ci-watch-web-restart.test.mjs
exit=0 pass=7 fail=0 scripts/test/claim-push-recover.test.mjs
exit=0 pass=13 fail=0 scripts/test/hub-runner-device.test.mjs
exit=0 pass=1 fail=0 scripts/test/hub-runner-main-guard.test.mjs
exit=0 pass=10 fail=0 scripts/test/hub-runner-report-marker.test.mjs
exit=0 pass=4 fail=0 scripts/test/imac-hub-install.test.mjs
exit=0 pass=4 fail=0 scripts/test/reqs-view-finallines.test.mjs
exit=0 pass=57 fail=0 scripts/test/reqs-view.test.mjs
exit=0 pass=1 fail=0 scripts/test/runner-alerts.test.mjs
exit=0 pass=8 fail=0 scripts/test/self-update-bundle.test.mjs
exit=0 pass=12 fail=0 scripts/test/tower-m0-1203-j.test.mjs
exit=0 pass=7 fail=0 scripts/test/tower-m1-1206-e.test.mjs
exit=1 pass=0 fail=1 scripts/test/tower-m2-1203-e.test.mjs
    ✖ failing tests:
    ✖ scripts/test/tower-m2-1203-e.test.mjs
exit=0 pass=12 fail=0 scripts/test/tower-m2-1203-f.test.mjs
exit=0 pass=7 fail=0 scripts/test/tower-m3-1207-k.test.mjs
```

preflight (`runPreflight` 전 항목 · 최종 커밋 · `env -i HOME=<임시> PATH=…`)
```
HEAD 9803c0d8e9bcbc44ebe2a7fe3624a61307b27af4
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
selftest --selftest-m1211c-paste-send → status=0 [selftest-m1211c-paste-send] OK · 읽기 전용 client 붙은 칸 paste send+ctrl-c+Enter 실행 · send-keys 거절(client is read-only) · 실패 사유="tmux paste-buffer 실패: can't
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

어설션 파일: PR 안의 `scripts/test/self-update-bundle.test.mjs` (새 파일 · 8개)

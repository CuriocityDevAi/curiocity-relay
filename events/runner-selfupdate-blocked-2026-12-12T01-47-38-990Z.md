# runner-selfupdate-blocked 2026-12-12T01-47-38-990Z

러너: v8.11.7
사유: preflight 실패 · stage=selftest:--selftest-m1211c-paste-send
원 target: hub-runner-v8.11.mjs
원 sha: 5a26da0d0ef6c26be7b9360d847d032aff3766688b8dc47c210aa14842277542

## preflight 로그
```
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
selftest --selftest-m1211c-paste-send → status=1  · stderr: [selftest-m1211c-paste-send] FAIL · Enter 실행 미확인(ctrl-c 미동작 또는 줄바꿈 미변환) · 화면: ^C | sh-3.2$ echo PASTE-$((40+2)) | PASTE-42 | sh-3.2$
```

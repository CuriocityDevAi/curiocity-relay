M1-1211-I · tower 출처 GitHub · 러너 모델 반영 · 테스트 26/26 · PR #239

PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/239 (브랜치 M1-1211-I · 머지 안 함)

## 한 일
- REQ1 Air 러너: `origin/runner-status:all.json` 사용 (ci-watch-state 의 allJson 과 비교해 `at` 이 최신인 쪽). 원인은 tower 의 fetch 가 `main` 만 받아서 MBP 의 runner-status 가 옛 상태로 남았던 것 → 이제 `main runner-status ci-watch-state` 를 30초마다 fetch. fetch 가 실패하면 노랑 `러너 확인 불가(마지막 성공 HH:MM)` 로 표시하고 "러너 응답 없음" 경보는 띄우지 않음.
- REQ2 iMac CI: `origin/main:status/ci-box/imac.json` 만으로 판정(12분 · listener_count). MBP 로컬 파일과 launchctl 은 판정에 안 씀. MBP 러너는 `꺼짐(정상)` 회색. Air 의 ci_runners 가 라벨 이름(`mac-heavy`×3)만 담는 tick 이 실제로 있었는데, 이때 iMac 칸이 OFF 로 보이던 것도 함께 고침(리스너가 4개 이상이면 빠진 iMac 풀 4개를 online 으로 채움).
- REQ3 ■주의: blocked claim 을 표시. 시작 추정 시각(at · `원 at=` · `elapsed=` · ID 의 MMDD 중 가장 이른 값)이 48h 를 넘거나 stale-auto 인 claim 은 숨김.
- REQ4 러너 v8.11.8: `resolveItemModel` 함수 하나를 pick 과 spawn 이 함께 씀. 12-11 실측: M2-1211-E 는 실제로 opus 로 돌았고(Air 로그 `pick · model=opus(prompt)`, started note `model=opus`), done note·all.json 만 pick 단계의 허브 기본값 sonnet 으로 **잘못 기록**됐음 → 이제 둘이 같음.
- REQ5 머리 둘째 줄: `데이터 출처: GitHub · 기준 HH:MM WIB (N분 전) · Air 러너 갱신 HH:MM WIB`.
- 문서: docs/tower.md v1.49 절 · docs/hub-runner.md 일감별 모델 절.

## 테스트 로그
- `node --test scripts/__tests__/tower-gh-truth.test.mjs` → tests 26 · pass 26 · fail 0
- 러너가 뜨지 않는 테스트 48개 파일: 이 브랜치 tests 704 · pass 695 · fail 9 / origin/main 기준선 tests 678 · pass 669 · fail 9 — 실패 9건이 같음(T-Q1·T-W6·T-K1·T-N1·T-N2·W10-no-duplicate·ci-watch-m2-1129-k·runner-alerts·tower-m2-1203-e · 이미 있던 것 · 이번 범위 밖). 새로 깨진 테스트 0.
- 실데이터 렌더 20:57 WIB: `runner v8.11.7  heartbeat 0분전` / `데이터 출처: GitHub · 기준 20:57 WIB (0분 전)` / ■주의 5(48h 안의 blocked) / MBP 꺼짐(정상)×4 · iMAC 쉼×4
- 러너 preflight selftest:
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
selftest --selftest-m1211c-paste-send → status=0 [selftest-m1211c-paste-send] OK · 읽기 전용 client 붙은 칸 paste send+ctrl-c+Enter 실행 · send-keys 거절(client is read-only) · 실패 사유="tmux paste-buffer 실패: can'
selftest --selftest-m1211c-stale-claim → status=0 [selftest-m1211c-stale-claim] OK · m2 stale=M2-1129-X,M2-1130-S · 47h·done·타허브 제외 · note 원문 보존
selftest --selftest-m1211i-model-pick → status=0 [selftest-m1211i-model-pick] OK · opus/sonnet/없음/대문자 5건 · pick·spawn 같은 함수
preflight 32/32
```
  (`--selftest-stale-lock` 은 Air 에서 실행 중인 러너의 lock 때문에 HOME 을 임시 폴더로 따로 잡고 돌림 → OK)

## ⚠ 사고 1건 (Kyu 확인 필요)
- 1차 전체 테스트 때 `scripts/test/*` 의 러너 테스트(hub-runner-* 계열)가 worktree 를 REPO_ROOT 로 써서 main-guard 를 실제로 돌림 → 내 worktree 를 origin/main 으로 hard reset(커밋 안 한 수정은 `~/.hub-runner/rescue/20261211T135326Z/files` 에서 전부 되살림) + **origin/main 에 `events(runner-…): main-guard events · 1건` 커밋 4개가 push 됨** (295f97812 · e3715068b · cf134b74d · c342c2919 · 각각 events/runner-main-guard-*.md 5줄). 내가 직접 main 에 push 한 것은 아님. main push 가 금지라서 되돌리지 않았음 · 지울지는 오케가 판단.
- 그 뒤로는 러너가 뜨는 테스트 파일을 빼고 돌림. 러너 테스트가 worktree 에서 실제 main-guard·push 를 하는 문제는 따로 일감이 필요함(다음 일 후보).

## 미검증
- MBP 에서 실제로 tower 를 띄워 보는 확인(PR 본문 체크리스트) — Air 에서는 같은 코드에 실데이터로 렌더만 확인함.
- GitHub fetch 실패 화면은 단위 테스트로만 확인(도달 불가 origin) · 실망에서 끊어 보지는 않음.
- 다음 opus 일감의 done note `model=opus` 는 러너가 v8.11.8 로 self-update 된 뒤에야 확인 가능.

## 이연 순증감
- +1: 러너 selftest·테스트가 worktree 에서 main-guard 를 돌리고 origin/main 에 events 를 push 하는 문제 (테스트 격리)
- +1: Air 러너 ci_runners 수집에 라벨 이름(mac-heavy×3)이 섞이는 문제 (러너 쪽 · 이번엔 tower 에서 iMac heartbeat 로 보정만 함)
- 0: 기존 tower 테스트 9 실패 — 기준선과 같음 · 늘거나 줄지 않음
- 순증감 +2

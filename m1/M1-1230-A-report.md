M1-1230-A · 도는 잡 in_progress ✓ · 대기 분 = 진짜 대기만 ✓ · runner_idle 거짓 경보 없음 ✓ · display storeport:main ✓ · 새 시험 9/9 · 기존 시험 새 실패 0 ✓ · preflight status=0 ✓ · tower v1.69 · PR #450

이제 돌고 있는 CI 잡은 "도는 중"으로, 정말 기다리는 잡만 "대기"로 셉니다. 그래서 러너가 일하는데 "놀고 있다"고 울리던 거짓 경보와 감시견의 "멈춤" 오판이 없어집니다.
PR 은 머지 전이고, 머지 뒤 Air 러너에 실제로 반영되는 것은 아직 확인하지 않았습니다(미검증).

PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/450 (base main · CI 3개 초록: sim-unit · charter · dup-gate · 머지 안 함)

## 알아둘 점
- 재현 시각의 "71분"은 고친 뒤에도 71분입니다. #1029 의 heavy-mac-cd 가 08:25:23Z 부터 09:36:52Z 까지 정말 기다렸고, 만들어진 시각이 shard 1 과 같습니다. 달라지는 것은 도는 잡 0개 → 1개와 runner_idle 사라짐입니다. 대기가 길다는 queue_wait 경보는 그대로 나옵니다.
- 잡이 30분 넘게 돌면 전에는 놓치던 long_job 경보가 이제 나올 수 있습니다. shard 하나가 35~36분이라 자주 보일 수 있습니다.

## 원인 확인 (가설 맞음)
12-30 09:54Z 에 진짜 GitHub 응답으로 같은 모양을 잡았습니다. run 의 status 는 queued, 그 안의 shard 1 은 in_progress 였고, in_progress 목록에는 이 run 이 없었습니다.
```
09:51:19 list=queued storeport run=52724888421 run.status=queued jobs=route=in_progress; changes-filter=queued; markers-and-forbidden=queued
09:54:26 list=queued storeport run=52724888421 run.status=queued jobs=heavy-mac-pos-shard (1)=in_progress; heavy-mac-cd=queued; heavy-mac-pos-shard (2)=queued
```
같은 응답을 옛 코드(old) · 새 코드(new)에 넣은 결과 (api = 호출 수 · 같음):
```
old 2026-12-30T09:54:39.587Z {"heavy":{"queued":1,"oldest":1,"pr":"storeport:main","running":[]},"light":{"queued":0,"oldest":null,"pr":null,"running":[]},"api":19,"alerts":[]}
new 2026-12-30T09:54:42.247Z {"heavy":{"queued":1,"oldest":1,"pr":"storeport:main","running":["heavy-mac-pos-shard (1) 1m"]},"light":{"queued":0,"oldest":null,"pr":null,"running":[]},"api":19,"alerts":[]}
```

## 새 시험 (착지 직전에 직접 돌림)
```
✔ queued run 안의 도는 잡은 in_progress · 대기는 진짜 기다리는 잡만 (3.337083ms)
✔ 기다리는 잡도 71분째면 대기 71분이 맞지만 runner_idle · stuck 은 아니다 (1.546416ms)
✔ 대기 kind 도 기다리는 잡으로만 정한다 (1.292917ms)
✔ 기다리는 잡이 없으면 대기 0 (1.259416ms)
✔ waiting 잡도 대기로 센다 (1.259208ms)
✔ pending 잡도 대기로 센다 (1.136125ms)
✔ 같은 run 이 두 목록에 다 나와도 도는 잡은 한 번만 (0.9625ms)
✔ 정말 아무 잡도 안 돌면 runner_idle · stuck 은 그대로 나온다 (1.383458ms)
✔ tower 대기 줄 이름: PR 없으면 저장소:가지 · PR 이면 저장소#번호 (0.086917ms)
ℹ tests 9
ℹ suites 0
ℹ pass 9
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 110.750667
exit 0
```

## 기존 시험 46개 파일 (ci-health · gh-runner-watchdog · tower · 임시 HOME)
main 과 이 가지 모두 862개 중 845 통과 · 17 실패, 실패 이름이 똑같습니다. 두 쪽 다 종료 코드는 1입니다(아래 원래 빨간 것 때문).

main 에서 원래 빨간 것:
```
리포의 초기값이 스키마를 지킨다 · 망가진 파일은 문장으로 알린다
plan.json
scripts/test/ci-watch-m2-1129-k.test.mjs
scripts/test/tower-m2-1203-e.test.mjs
T-5d: buildPipelineView — 리포트 PR URL → pr 칸, CI jsonl → ci_result
T-5e: buildPipelineView — PR URL 있고 CI 매칭 없음 → ci_pending (예측)
T-5f: buildPipelineView — pipeline.jsonl merged + 11분 전 → 숨김, doneToday 증가
T-GH1: all.json in_progress → ci_pending 카드 ci_running 으로 승격
T-GH2: ci_pending 카드가 어떤 pool 에도 없으면 storeport-heavy queuedPrs 에 추가
T-GH3: fetchForkRuns 주입 → fork-heavy inProgressItems 추가, 카드 ci_running 승격
T-GH4: fetchForkRuns 주입 → fork-heavy queuedPrs 추가, CI 큐 FH 1 표시
T-K1: R0 done claim + APPROVE 리포트 → ciJobsDoneToday 증가, inProgress 제외
T-L2: done+open PR → inProgress 유지
T-L4: ci_pending + DIRTY merge → 주의에 "충돌 — rebase 필요" 표시
T-N1: buildExtendedView — origin/main done claim → doneToday 반영 (stale 방지)
T-N2: buildExtendedView — origin/main done+no-PR → inProgress 0건 (stale 방지)
T-P1: Kyu 픽스처 — storeport light 잡 → storeport-light, fork 잡 → fork-heavy
T-P3: fork PR → storeport 풀에 배정되면 pool_assign_error (REQ-2 어설션)
```

## self-update preflight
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
selftest --selftest-m1211c-paste-send → status=0 [selftest-m1211c-paste-send] OK · 읽기 전용 client 붙은 칸 paste send+ctrl-c+Enter 실행 · send-keys 거절(client is read-only) · 실패 사유="tmux paste-buffer 실패: can't find pane: %99999"
selftest --selftest-m1211c-stale-claim → status=0 [selftest-m1211c-stale-claim] OK · m2 stale=M2-1129-X,M2-1130-S · 47h·done·타허브 제외 · note 원문 보존
selftest --selftest-m1211i-model-pick → status=0 [selftest-m1211i-model-pick] OK · opus/sonnet/없음/대문자 7건 · pick·spawn 같은 함수
selftest --selftest-m1212i-device → status=0 [selftest-m1212i-device] OK · 설정 없음/만/빼고/깨짐 · 화면 없는 실행 한글 보존
selftest --selftest-selfupdate-busy-wait → status=0 [selftest-selfupdate-busy-wait] OK · busy 중 비우기 · 끝난 뒤 apply
selftest --selftest-selfupdate-drain-gate → status=0 [selftest-selfupdate-drain-gate] OK · 비우는 중 pickNext 앞에서 건너뜀 · apply 예외면 집기 재개
selftest --selftest-m1213v-append-keep → status=0 [selftest-m1213v-append-keep] OK · append 줄이 safePull 뒤에도 남고 heartbeat 커밋으로 올라감
selftest --selftest-m1213x-outage → status=0 [selftest-m1213x-outage] OK · 끊김 20분 · 일감 2개 · 일시정지 · 두 기기가 같은 상태 파일을 다르게 바꿈 모두 복귀 첫 tick 에 풀림
OK · 자기 자신으로 node --check + 3 selftest 통과
exit 0
```

## 고치지 않고 적어만 두는 것 (이번 범위 밖)
1. tower 의 `fetchQueuedForRepo` 도 run 단위로만 봅니다. 도는 잡이 있는 queued run 을 통째로 대기에 넣고, 대기 분을 run 이 만들어진 때부터 셉니다. tower 화면의 대기 분은 여전히 부풀 수 있습니다.
2. `heavy.queued` 는 잡 수가 아니라 run 수입니다. 09:54Z 에 기다리는 잡은 2개였지만 1로 나옵니다.
3. run 이 in_progress 로 나오면 그 안의 기다리는 잡은 대기에 안 잡힙니다.

## 이연 순증감
+3 (위 1~3) · 해소 0 → 순증 +3

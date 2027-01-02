M1-0102-A · relay PR #457 head 7fca0cc · timed_out 가르기 ✓ · 추가 API 호출 최대 31/바퀴(기본 9회 쓴 바퀴 기준 · 합계 40 이내) · 시험 7/7 · 새 실패 0 ✓ · runPreflight status=0 ✓

제한 시간을 넘겨 죽은 CI 잡은 이제 "취소"가 아니라 "실패"(`timed_out`)로 적혀 tower 성공률에 잡힙니다.
사람이 끊었거나 새 커밋에 밀린 잡은 지금처럼 취소로 남습니다. 머지하고 러너가 갱신된 뒤 새로 적는 잡부터 적용되고, 옛 기록은 그대로입니다.

- PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/457 (머지 안 함 · PR 에 걸린 CI 검사 없음)
- 기계 판정용 어설션: `scripts/test/ci-timed-out-m1-0102-a.test.mjs`
- 이연 순증감: 0

## 선택지
1. 선택지: (가) check-run 주석 읽기 · (나) 돈 시간을 제한 시간과 비교(추가 호출 0).
2. 채택: (가). 주석의 `exceeded the maximum execution time` 문구만 봅니다.
3. 이유: 실제로 45분 돌다 밀려서 취소된 잡(156981126389)이 있어 시간만으로는 못 가립니다.

## API 호출
- 대상: `cancelled` · 러너 이름 있음 · `run_min > 0` · jsonl 에 아직 없는 잡. 잡마다 한 번이고 러너가 재시작해도 다시 묻지 않습니다.
- 따로 둔 상한은 없고 그 바퀴에 남은 예산이 상한입니다. 기본 9회를 쓴 바퀴면 최대 31회, 합계는 40을 넘지 않습니다. 끊긴 잡이 없으면 0회입니다.
- 다른 조회가 모두 끝난 뒤 남은 예산만 쓰고, 오래 돈 잡부터 봅니다.
- 예산이나 시간(20초)이 모자라거나 조회가 실패하면 `cancelled` 로 적고 다시 보지 않습니다.

## 함께 바뀌는 것
- 시간 초과한 `heavy-cloud` 잡이 `cloud_today`(오늘 클라우드로 넘긴 수)에 들어갑니다. 그 코드는 원래 `timed_out` 을 세고 있었습니다.
- 시간 초과한 잡은 `wasted_min` 과 `cancelled` 개수에서 빠집니다.
- 이미 적힌 옛 jsonl 줄은 고치지 않습니다.

이연 순증감: 0

## 실제 잡으로 확인 (주석은 실제 GitHub API · 기록은 임시 폴더)
```
156981126389 heavy-mac-pos 45 GitHub=cancelled → 기록=cancelled
164407546572 heavy-cloud 35.3 GitHub=cancelled → 기록=timed_out
api_calls 8 주석 조회 2
```
## 새 시험
```
✔ 시간 초과 주석 → timed_out (3.516959ms)
✔ 새 커밋에 밀린 취소 → cancelled ("시간 초과" 가 든 한글 주석에 속지 않는다) (1.306542ms)
✔ 0분 취소 · 러너를 못 받은 취소 · 취소가 아닌 잡 → API 안 부름 (1.398834ms)
✔ 예산 초과 → 남은 만큼만 오래 돈 잡부터 보고 · 나머지는 cancelled · 다음 바퀴에 다시 안 봄 (3.239625ms)
✔ 이미 적은 잡은 재시작 뒤에도 다시 묻지 않고 옛 줄도 그대로 (2.870875ms)
✔ 주석 조회가 실패해도 기록은 cancelled 로 남고 다음 잡은 본다 · 한도 초과면 멈춘다 (2.397458ms)
✔ summarizeToday 는 timed_out 을 실패로 센다 (0.840666ms)
ℹ tests 7
ℹ pass 7
ℹ fail 0
```
## 관련 시험 (ci-history · ci-health · ci-watch · ci-wait · tower · self-update)
실패 16건은 main(85d19f1883)과 이름까지 같습니다. 새 실패 0.
```
main
# tests 563
# pass 547
# fail 16
PR head
# tests 570
# pass 554
# fail 16
--- 양쪽 공통 실패
not ok - scripts/test/ci-watch-m2-1129-k.test.mjs
not ok - scripts/test/tower-m2-1203-e.test.mjs
not ok - T-5d: buildPipelineView — 리포트 PR URL → pr 칸, CI jsonl → ci_result
not ok - T-5e: buildPipelineView — PR URL 있고 CI 매칭 없음 → ci_pending (예측)
not ok - T-5f: buildPipelineView — pipeline.jsonl merged + 11분 전 → 숨김, doneToday 증가
not ok - T-GH1: all.json in_progress → ci_pending 카드 ci_running 으로 승격
not ok - T-GH2: ci_pending 카드가 어떤 pool 에도 없으면 storeport-heavy queuedPrs 에 추가
not ok - T-GH3: fetchForkRuns 주입 → fork-heavy inProgressItems 추가, 카드 ci_running 승격
not ok - T-GH4: fetchForkRuns 주입 → fork-heavy queuedPrs 추가, CI 큐 FH 1 표시
not ok - T-K1: R0 done claim + APPROVE 리포트 → ciJobsDoneToday 증가, inProgress 제외
not ok - T-L2: done+open PR → inProgress 유지
not ok - T-L4: ci_pending + DIRTY merge → 주의에 "충돌 — rebase 필요" 표시
not ok - T-N1: buildExtendedView — origin/main done claim → doneToday 반영 (stale 방지)
not ok - T-N2: buildExtendedView — origin/main done+no-PR → inProgress 0건 (stale 방지)
not ok - T-P1: Kyu 픽스처 — storeport light 잡 → storeport-light, fork 잡 → fork-heavy
not ok - T-P3: fork PR → storeport 풀에 배정되면 pool_assign_error (REQ-2 어설션)
```
## runPreflight 직접 호출 (임시 HOME · PR head 워크트리)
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
selftest --selftest-m1211c-paste-send → status=0 [selftest-m1211c-paste-send] OK · 읽기 전용 client 붙은 칸 paste send+ctrl-c+Enter 실행 · send-keys 거절(client is read-only) · 실패 사
selftest --selftest-m1211c-stale-claim → status=0 [selftest-m1211c-stale-claim] OK · m2 stale=M2-1129-X,M2-1130-S · 47h·done·타허브 제외 · note 원문 보존
selftest --selftest-m1211i-model-pick → status=0 [selftest-m1211i-model-pick] OK · opus/sonnet/없음/대문자 7건 · pick·spawn 같은 함수
selftest --selftest-m1212i-device → status=0 [selftest-m1212i-device] OK · 설정 없음/만/빼고/깨짐 · 화면 없는 실행 한글 보존
selftest --selftest-selfupdate-busy-wait → status=0 [selftest-selfupdate-busy-wait] OK · busy 중 비우기 · 끝난 뒤 apply
selftest --selftest-selfupdate-drain-gate → status=0 [selftest-selfupdate-drain-gate] OK · 비우는 중 pickNext 앞에서 건너뜀 · apply 예외면 집기 재개
selftest --selftest-m1213v-append-keep → status=0 [selftest-m1213v-append-keep] OK · append 줄이 safePull 뒤에도 남고 heartbeat 커밋으로 올라감
selftest --selftest-m1213x-outage → status=0 [selftest-m1213x-outage] OK · 끊김 20분 · 일감 2개 · 일시정지 · 두 기기가 같은 상태 파일을 다르게 바꿈 모두 복귀 첫 tick 에 풀림
ok=true stage=- 항목=38/38 status0=38
```

## 미검증
- 실제 러너의 정기 수집 안에서 `timed_out` 이 적히는 모습은 머지 뒤에야 볼 수 있습니다. 실제 잡 2건은 주석만 실제 API 로 읽고 실행 목록은 손으로 넣어 확인했습니다.
- 공통 실패 16건의 원인은 조사하지 않았습니다. main 에도 똑같이 있고, 양쪽 모두 임시 HOME 으로 돌린 결과입니다.

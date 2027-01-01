M1-0101-A · relay PR #452 · mac-heavy 오늘 58.3 → 85.7 · 새 시험 8/8 · 새 실패 0 ✗ (1건: H-3) · preflight status=0 ✓
취소한 잡을 성공률에서 빼서 mac-heavy 의 거짓 빨강(58.3%)이 85.7% 로 바로잡혔고, 계산 기준도 한 함수로 모았습니다.
다만 옛 규칙을 기대하는 기존 시험 1개(H-3)가 새로 빨갛고, 수정 금지 파일이라 그대로 두었으니 머지 전에 결정이 필요합니다.

PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/452

## 결정 필요
`scripts/test/ci-health.test.mjs:205` 의 기대값을 50 → 100 으로 바꿔도 되는지. 권장: 바꾼다. 이 시험은 cloud success 1 · cancelled 1 을 50% 로 기대해 새 규칙과 함께 통과할 수 없습니다. 지시서 [BUILD] 가 파일 3개 밖 수정을 금지해 손대지 않았습니다.

## 한 일
- `scripts/lib/ci-history.mjs`: `calcSuccessStats` 로 기준을 모으고 `cancelled` 개수 필드를 더함.
- `scripts/watch/thresholds.mjs`: `recomputeSuccessRate` 가 같은 함수를 씀. 반환 모양은 그대로.
- `ci-history-success-rate-m1-1231-a.test.mjs`: cancelled 기대값을 바꾸고 까닭을 주석에 적음. 01-01 재현 시험 1개를 더함.
- 함께 바뀐 것: `recomputeSuccessRate` 가 `neutral` 을 더는 실패로 세지 않음(01-01 cloud 66.7 → 100).

## 이연 순증감
+1 (H-3 기대값)

## 미검증
- 실제 tower 화면(7700)은 열어 보지 않음. 숫자는 `summarizeToday` 를 실제 기록에 돌려 확인.
- PR 의 GitHub CI 결과는 확인하지 않음.
- preflight 는 러너 기본 목록 38항목을 4개씩 동시에 돌린 것이며 `runPreflight` 함수를 직접 부르지는 않음.

## 로그: 실제 기록 전
```
2026-12-21 mac-heavy jobs 254 cancelled필드 undefined rate 86.7 recompute 98.9 {"success":183,"skipped":43,"cancelled":26,"failure":2}
2026-12-21 mac-light jobs 927 cancelled필드 undefined rate 90.6 recompute 99.2 {"success":832,"cancelled":82,"failure":7,"skipped":6}
2026-12-21 cloud jobs 337 cancelled필드 undefined rate 93.8 recompute 93.8 {"cancelled":97,"skipped":224,"success":15,"neutral":1}
2026-12-31 mac-heavy jobs 32 cancelled필드 undefined rate 71.4 recompute 93.8 {"success":15,"skipped":8,"cancelled":8,"failure":1}
2026-12-31 mac-light jobs 147 cancelled필드 undefined rate 86.4 recompute 97.4 {"success":114,"skipped":10,"failure":3,"cancelled":20}
2026-12-31 cloud jobs 49 cancelled필드 undefined rate 100 recompute 100 {"success":4,"skipped":36,"cancelled":9}
2027-01-01 mac-heavy jobs 79 cancelled필드 undefined rate 58.3 recompute 85.7 {"success":42,"cancelled":25,"skipped":5,"failure":7}
2027-01-01 mac-light jobs 151 cancelled필드 undefined rate 85.6 recompute 90.6 {"success":125,"cancelled":10,"failure":13,"skipped":3}
2027-01-01 cloud jobs 35 cancelled필드 undefined rate 100 recompute 66.7 {"cancelled":6,"skipped":26,"neutral":1,"success":2}
```
## 로그: 실제 기록 후
```
2026-12-21 mac-heavy jobs 254 cancelled필드 26 rate 98.9 recompute 98.9 {"success":183,"skipped":43,"cancelled":26,"failure":2}
2026-12-21 mac-light jobs 927 cancelled필드 82 rate 99.2 recompute 99.2 {"success":832,"cancelled":82,"failure":7,"skipped":6}
2026-12-21 cloud jobs 337 cancelled필드 97 rate 100 recompute 100 {"cancelled":97,"skipped":224,"success":15,"neutral":1}
2026-12-31 mac-heavy jobs 32 cancelled필드 8 rate 93.8 recompute 93.8 {"success":15,"skipped":8,"cancelled":8,"failure":1}
2026-12-31 mac-light jobs 147 cancelled필드 20 rate 97.4 recompute 97.4 {"success":114,"skipped":10,"failure":3,"cancelled":20}
2026-12-31 cloud jobs 49 cancelled필드 9 rate 100 recompute 100 {"success":4,"skipped":36,"cancelled":9}
2027-01-01 mac-heavy jobs 79 cancelled필드 25 rate 85.7 recompute 85.7 {"success":42,"cancelled":25,"skipped":5,"failure":7}
2027-01-01 mac-light jobs 151 cancelled필드 10 rate 90.6 recompute 90.6 {"success":125,"cancelled":10,"failure":13,"skipped":3}
2027-01-01 cloud jobs 35 cancelled필드 6 rate 100 recompute 100 {"cancelled":6,"skipped":26,"neutral":1,"success":2}
```
## 로그: 새 규칙 시험 8/8 + self-update-bundle 8/8
```
✔ 재현 12-31 mac-heavy 4줄 (success 2 · skipped 2) → 100 (21.300416ms)
✔ skipped 만 있으면 null (1.087208ms)
✔ success 1 · failure 1 · skipped 2 → 50 (0.974458ms)
✔ 빈 목록 → null (0.590209ms)
✔ neutral · 결과 없음도 분모에서 빠지지만 skipped 로 세지 않는다 (0.912584ms)
✔ 진짜 나쁜 결과는 그대로 분모에 남는다 (2.306667ms)
✔ cancelled 는 돌다 끊긴 것도 분모에서 빠지고 개수로 보인다 (3.266417ms)
✔ 재현 2027-01-01 mac-heavy 79줄 → 85.7 · recomputeSuccessRate 와 같은 값 (11.216ms)
✔ 재현: 본체 해시만 넘기면(옛 방식) lib 만 바뀐 머지는 up-to-date (192.927958ms)
✔ 묶음: 재귀로 불러 쓰는 lib 만 바뀌어도 감지 · 안 쓰는 파일은 무시 (529.519875ms)
✔ 디스크가 origin 을 아직 못 받았으면 diskReady=false (옛 코드로 다시 뜨는 반복 방지) (364.875458ms)
✔ lib 만 다시 고치면 originSha 도 바뀐다 (막힌 sha 가 다음 수리를 막지 않음) (382.727333ms)
✔ 실제 러너 본체: import 하는 상대 경로가 빠짐없이 묶음에 있고 모두 있는 파일 (20.145ms)
✔ preflight: 문법이 깨진 lib · 없는 lib 를 막고 blocked event 를 남긴다 (803.982834ms)
✔ claim push 경보: 실패한 claim 이나 그 뒤 claim 이 origin 에 있으면 해제 (state 무관) (0.167ms)
✔ claim push 경보 파일: 해결되면 지우고 · origin 에 없으면 남긴다 (0.601459ms)
ℹ tests 16
ℹ suites 0
ℹ pass 16
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 2632.443834
exit 0
```
## 로그: 관련 시험 54개 파일
main (종료 코드 1)
```
1..624
# tests 843
# suites 82
# pass 826
# fail 17
# cancelled 0
# skipped 0
# todo 0
# duration_ms 22076.520042
```
이 가지 (종료 코드 1)
```
1..625
# tests 844
# suites 82
# pass 826
# fail 18
# cancelled 0
# skipped 0
# todo 0
# duration_ms 23309.251625
```
실패 이름 비교 (main → 이 가지)
```
1a2
> H-3: summarizeToday — jobs/avg/success_rate/run_min_total · cloud_cost_est_usd
```
main 에서 원래 빨간 것(파일·묶음 줄 포함)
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
## 로그: preflight
```
--check → status=0 
--selftest-stale-lock → status=0 [selftest-stale-lock] OK · 사망 PID lock 즉시 stale 처리 · 10분 대기 없음
--selftest-merge-fail3 → status=0 [selftest-merge-fail3] OK · 연속 3회 → summarized=true · 4회 반복 억제 · 키 변경 시 리셋
--selftest-report-path-off → status=0 [selftest-report-path-off] OK · flag off → false · 기본 on · ${ABS_PATH} 치환 정상
--selftest-main-guard-d → status=0 [selftest-main-guard-D] OK
--selftest-main-guard-e → status=0 [selftest-main-guard-E] OK
--selftest-head-moved-unrelated → status=0 [selftest-head-moved-unrelated] OK · HEAD 이동 + report 미터치 → head-moved 안 됨 (timeout)
--selftest-safe-push-detached → status=0 [selftest-safe-push-detached] OK · detached + feature-branch 모두 not-on-main 거부
--selftest-watchdog-fork-wake → status=0 [selftest-watchdog-fork-wake] PASS · 4 checks
--selftest-login-expiry → status=0 [selftest-login-expiry] OK
--selftest-pane-busy-ext → status=0 [selftest-pane-busy-ext] OK
--selftest-report-intermediate → status=0 [selftest-report-intermediate] OK
--selftest-proxy-land-busy → status=0 [selftest-proxy-land-busy] OK
--selftest-pane-busy-stable → status=0 [selftest-pane-busy-stable] OK
--selftest-bug1-cwd-fix → status=0 [selftest-bug1-cwd-fix] OK · tryAppendKnowledgeMemo 3건 모두 cfg.cwd 사용
--selftest-bug2-early-collect → status=0 [selftest-bug2-early-collect] OK · 60min 미달 조기 수거 코드 확인
--selftest-bug3-dispatch-guard → status=0 [selftest-bug3-dispatch-guard] OK · relay started claim dispatch 보류 코드 확인
--selftest-bug4-shell-report-done → status=0 [selftest-bug4-shell-report-done] OK · shell-pane 리포트 존재 시 done 분기 확인
--selftest-bug5-untracked-pull → status=0 [selftest-bug5-untracked-pull] OK · untracked-only autostash pull 코드 확인
--selftest-prompt-file → status=0 [selftest-prompt-file] OK · 프롬프트 파일 전달 구현 확인
--selftest-continuation-stuck → status=0 [selftest-continuation-stuck] OK · 이어쓰기 프롬프트 복구 구현 확인
--selftest-guard-git-block → status=0 [selftest-guard-git-block] OK · git+gh guard 존재 · 실행 비트 확인
--selftest-guard-gh-block → status=0 [selftest-guard-gh-block] OK · gh pr merge 차단 확인
--selftest-max-turns-parse → status=0 [selftest-max-turns-parse] OK
--selftest-bug7-relay-report-early-recover → status=0 [selftest-bug7-relay-report-early-recover] OK · relay-report 조기 착지 구현 확인
--selftest-m1206c-untracked-quarantine → status=0 [selftest-m1206c-untracked-quarantine] OK · untracked 2건 quarantine 이동 → pull 성공 · 파일 보존 확인
--selftest-m1210a-note-let → status=0 [selftest-m1210a-note-let] OK · const 재할당 TypeError 재현 + let 분리로 report_src append 성공
--selftest-m1210a-state-reset → status=0 [selftest-m1210a-state-reset] OK · 상태 파일 reset → merge 성공 · 백업 보존 · mode-only 무시 확인
--selftest-m1211b-status-wt-heal → status=0 [selftest-m1211b-status-wt-heal] OK · 일반 폴더 → quarantine → worktree add 성공 · 쓰기 가드 확인
--selftest-m1211b-tmux-backend → status=0 [selftest-m1211b-tmux-backend] OK · tmux=true · display=tmux/display_backend=tmux → tmux
--selftest-m1211c-paste-send → status=0 [selftest-m1211c-paste-send] OK · 읽기 전용 client 붙은 칸 paste send+ctrl-c+Enter 실행 · send-keys 거절(client is read-only) · 실패 사유="tmux paste-buffer 실패: can't find pane: %99999"
--selftest-m1211c-stale-claim → status=0 [selftest-m1211c-stale-claim] OK · m2 stale=M2-1129-X,M2-1130-S · 47h·done·타허브 제외 · note 원문 보존
--selftest-m1211i-model-pick → status=0 [selftest-m1211i-model-pick] OK · opus/sonnet/없음/대문자 7건 · pick·spawn 같은 함수
--selftest-m1212i-device → status=0 [selftest-m1212i-device] OK · 설정 없음/만/빼고/깨짐 · 화면 없는 실행 한글 보존
--selftest-selfupdate-busy-wait → status=0 [selftest-selfupdate-busy-wait] OK · busy 중 비우기 · 끝난 뒤 apply
--selftest-selfupdate-drain-gate → status=0 [selftest-selfupdate-drain-gate] OK · 비우는 중 pickNext 앞에서 건너뜀 · apply 예외면 집기 재개
--selftest-m1213v-append-keep → status=0 [selftest-m1213v-append-keep] OK · append 줄이 safePull 뒤에도 남고 heartbeat 커밋으로 올라감
--selftest-m1213x-outage → status=0 [selftest-m1213x-outage] OK · 끊김 20분 · 일감 2개 · 일시정지 · 두 기기가 같은 상태 파일을 다르게 바꿈 모두 복귀 첫 tick 에 풀림
항목 38 · 실패 0
preflight exit 0
```

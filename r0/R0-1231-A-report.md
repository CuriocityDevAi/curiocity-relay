R0-1231-A · 판정 APPROVE · relay #450 head fe47d2e · 시험 9/9(새 시험) · 새 실패 0 ✓ · preflight status=0 ✓ · 리뷰 주소 ✓

돌고 있는 CI 잡을 "대기"로 세던 잘못이 제대로 고쳐졌고, 정말 멈췄을 때의 경보는 그대로 나옵니다.
러너 자기 업데이트 점검도 모두 통과해서 머지를 막을 문제는 없습니다.

## 대상 확인
- 리포 · PR: `CuriocityDevAi/curiocity-relay` #450 (가지 `M1-1230-A`)
- head: `fe47d2eea2782b51d8d607283035cd94df026ba6` — 시작할 때와 리뷰 올리기 직전 모두 같음
- 리뷰: https://github.com/CuriocityDevAi/curiocity-relay/pull/450#pullrequestreview-6570414374
- 같은 계정이라 COMMENT 리뷰로 올림 · 첫 줄 `판정: APPROVE`

## 결과
1. 갈래: `queued`/`waiting`/`pending` 만 대기 · `in_progress` 는 도는 목록 · job id 로 중복 제거 ✓
2. API 호출 수: 가짜 응답 10가지에서 옛 코드와 새 코드가 모두 같음 ✓
3. 관련 시험(임시 HOME): PR 47개 파일 854/871 · base 46개 파일 845/862 · 실패 17건은 양쪽이 같음 · 새 실패 0 ✓
4. preflight: `node --check` + selftest 37개 = 38/38 status=0 · PR 본문 로그와 맞음 ✓
5. blocker 0

비교 기준(base)은 PR 가지가 갈라진 지점 `bb0091f8e3` 입니다. 그 뒤 main 에는 `scripts/` 변경이 없고, 머지 충돌도 없습니다.

## nit 2 (머지 막지 않음)
1. `requested` 상태 잡은 대기에도 도는 목록에도 안 들어감(옛 코드 대기 1 → 새 코드 0). 실제 잡에서 나오는지는 미검증.
2. `collectStateForRepo` 의 첫 `out.in_progress = q.running;` 은 효과 없음. 바로 뒤 조회가 실패하면 그 저장소가 집계에서 빠지는데, 전부터 있던 동작.

## 미검증
- 진짜 GitHub 응답으로 옛/새 비교: 직접 돌리지 않음(PR 본문 값만 읽음). 위 비교는 가짜 응답.
- 머지 뒤 Air 러너가 실제로 스스로 업데이트하는지.

## 이연 순증감
0 (새로 미룬 일 0 · 없앤 일 0). nit 2건은 리뷰에만 남김.

## 안전
코드 수정 · push · 머지 없음. 시험용 워크트리 2개는 끝난 뒤 지움.

## 로그
### 옛 코드 / 새 코드 비교
```
[base bb0091f8e3]
mixed            calls=5 queued=1 running=0 oldest=40 idle=true stuck=true() partial=undefined
both_lists       calls=6 queued=1 running=1 oldest=40 idle=false stuck=false(job-running) partial=undefined
both_lists_noid  calls=6 queued=1 running=1 oldest=40 idle=false stuck=false(job-running) partial=undefined
two_runs         calls=6 queued=1 running=1 oldest=40 idle=false stuck=false(job-running) partial=undefined
only_running     calls=5 queued=1 running=0 oldest=40 idle=true stuck=true() partial=undefined
truly_stuck      calls=5 queued=1 running=0 oldest=40 idle=true stuck=true() partial=undefined
empty_jobs       calls=5 queued=1 running=0 oldest=50 idle=true stuck=true() partial=undefined
jobs_error       calls=5 queued=1 running=0 oldest=50 idle=true stuck=true() partial=undefined
requested        calls=5 queued=1 running=0 oldest=40 idle=true stuck=true() partial=undefined
budget3          calls=3 queued=2 running=0 oldest=40 idle=true stuck=true() partial=true
[PR fe47d2e]
mixed            calls=5 queued=1 running=1 oldest=40 idle=false stuck=false(job-running) partial=undefined
both_lists       calls=6 queued=1 running=1 oldest=40 idle=false stuck=false(job-running) partial=undefined
both_lists_noid  calls=6 queued=0 running=2 oldest=null idle=false stuck=false(no-queue) partial=undefined
two_runs         calls=6 queued=1 running=1 oldest=40 idle=false stuck=false(job-running) partial=undefined
only_running     calls=5 queued=0 running=1 oldest=null idle=false stuck=false(no-queue) partial=undefined
truly_stuck      calls=5 queued=1 running=0 oldest=40 idle=true stuck=true() partial=undefined
empty_jobs       calls=5 queued=1 running=0 oldest=50 idle=true stuck=true() partial=undefined
jobs_error       calls=5 queued=1 running=0 oldest=50 idle=true stuck=true() partial=undefined
requested        calls=5 queued=0 running=0 oldest=null idle=false stuck=false(no-queue) partial=undefined
budget3          calls=3 queued=1 running=1 oldest=40 idle=false stuck=false(job-running) partial=true
```
### 관련 시험 · PR
```
FILE scripts/__tests__/ci-main-paths.test.mjs rc=0 # tests 5 # pass 5 # fail 0 
FILE scripts/__tests__/ci-watch-web-today.test.mjs rc=0 # tests 7 # pass 7 # fail 0 
FILE scripts/__tests__/cmds.test.mjs rc=0 # tests 25 # pass 25 # fail 0 
FILE scripts/__tests__/hangul-keys.test.mjs rc=0 # tests 6 # pass 6 # fail 0 
FILE scripts/__tests__/ledger-check.test.mjs rc=0 # tests 18 # pass 18 # fail 0 
FILE scripts/__tests__/ledger-sync.test.mjs rc=0 # tests 29 # pass 29 # fail 0 
FILE scripts/__tests__/plan-drift.test.mjs rc=0 # tests 15 # pass 15 # fail 0 
FILE scripts/__tests__/tower-ci-runners.test.mjs rc=0 # tests 17 # pass 17 # fail 0 
FILE scripts/__tests__/tower-computed.test.mjs rc=0 # tests 43 # pass 43 # fail 0 
FILE scripts/__tests__/tower-export-size.test.mjs rc=0 # tests 24 # pass 24 # fail 0 
FILE scripts/__tests__/tower-export-v2.test.mjs rc=0 # tests 18 # pass 18 # fail 0 
FILE scripts/__tests__/tower-export-waits.test.mjs rc=0 # tests 11 # pass 11 # fail 0 
FILE scripts/__tests__/tower-gh-truth.test.mjs rc=0 # tests 54 # pass 54 # fail 0 
FILE scripts/__tests__/tower-origin.test.mjs rc=0 # tests 20 # pass 20 # fail 0 
FILE scripts/__tests__/tower-public-names.test.mjs rc=0 # tests 2 # pass 2 # fail 0 
FILE scripts/__tests__/tower-reqs-format.test.mjs rc=0 # tests 55 # pass 55 # fail 0 
FILE scripts/__tests__/tower-today-count.test.mjs rc=0 # tests 8 # pass 8 # fail 0 
FILE scripts/__tests__/tower-v4.test.mjs rc=1 # tests 56 # pass 55 # fail 1 
FILE scripts/test/ci-health-k.test.mjs rc=0 # tests 31 # pass 31 # fail 0 
FILE scripts/test/ci-health-queued-running-m1-1230-a.test.mjs rc=0 # tests 9 # pass 9 # fail 0 
FILE scripts/test/ci-health.test.mjs rc=0 # tests 35 # pass 35 # fail 0 
FILE scripts/test/ci-watch-hubqueue-claim.test.mjs rc=0 # tests 9 # pass 9 # fail 0 
FILE scripts/test/ci-watch-m0-1202-e.test.mjs rc=0 # tests 17 # pass 17 # fail 0 
FILE scripts/test/ci-watch-m2-1129-k.test.mjs rc=1 # tests 1 # pass 0 # fail 1 
FILE scripts/test/ci-watch-machines.test.mjs rc=0 # tests 49 # pass 49 # fail 0 
FILE scripts/test/ci-watch-prompt-id.test.mjs rc=0 # tests 1 # pass 1 # fail 0 
FILE scripts/test/ci-watch-spec-guard.test.mjs rc=0 # tests 7 # pass 7 # fail 0 
FILE scripts/test/ci-watch-stall.test.mjs rc=0 # tests 10 # pass 10 # fail 0 
FILE scripts/test/ci-watch-v2.test.mjs rc=1 # tests 83 # pass 69 # fail 14 
FILE scripts/test/ci-watch-w115.test.mjs rc=0 # tests 11 # pass 11 # fail 0 
FILE scripts/test/ci-watch-w121.test.mjs rc=0 # tests 13 # pass 13 # fail 0 
FILE scripts/test/ci-watch-w123.test.mjs rc=0 # tests 36 # pass 36 # fail 0 
FILE scripts/test/ci-watch-w125.test.mjs rc=0 # tests 3 # pass 3 # fail 0 
FILE scripts/test/ci-watch-w157.test.mjs rc=0 # tests 8 # pass 8 # fail 0 
FILE scripts/test/ci-watch-w158.test.mjs rc=0 # tests 5 # pass 5 # fail 0 
FILE scripts/test/ci-watch-web-restart.test.mjs rc=0 # tests 10 # pass 10 # fail 0 
FILE scripts/test/hub-runner-device.test.mjs rc=0 # tests 20 # pass 20 # fail 0 
FILE scripts/test/hub-runner-gh-watchdog.test.mjs rc=0 # tests 37 # pass 37 # fail 0 
FILE scripts/test/reqs-view-finallines.test.mjs rc=0 # tests 4 # pass 4 # fail 0 
FILE scripts/test/self-update-bundle.test.mjs rc=0 # tests 8 # pass 8 # fail 0 
FILE scripts/test/tower-ci-alert-label-m1-1229-a.test.mjs rc=0 # tests 4 # pass 4 # fail 0 
FILE scripts/test/tower-hub-limit-m1-1228-a.test.mjs rc=0 # tests 8 # pass 8 # fail 0 
FILE scripts/test/tower-m0-1203-j.test.mjs rc=0 # tests 12 # pass 12 # fail 0 
FILE scripts/test/tower-m1-1206-e.test.mjs rc=0 # tests 7 # pass 7 # fail 0 
FILE scripts/test/tower-m2-1203-e.test.mjs rc=1 # tests 1 # pass 0 # fail 1 
FILE scripts/test/tower-m2-1203-f.test.mjs rc=0 # tests 12 # pass 12 # fail 0 
FILE scripts/test/tower-m3-1207-k.test.mjs rc=0 # tests 7 # pass 7 # fail 0 
```
### 관련 시험 · base
```
FILE scripts/__tests__/ci-main-paths.test.mjs rc=0 # tests 5 # pass 5 # fail 0 
FILE scripts/__tests__/ci-watch-web-today.test.mjs rc=0 # tests 7 # pass 7 # fail 0 
FILE scripts/__tests__/cmds.test.mjs rc=0 # tests 25 # pass 25 # fail 0 
FILE scripts/__tests__/hangul-keys.test.mjs rc=0 # tests 6 # pass 6 # fail 0 
FILE scripts/__tests__/ledger-check.test.mjs rc=0 # tests 18 # pass 18 # fail 0 
FILE scripts/__tests__/ledger-sync.test.mjs rc=0 # tests 29 # pass 29 # fail 0 
FILE scripts/__tests__/plan-drift.test.mjs rc=0 # tests 15 # pass 15 # fail 0 
FILE scripts/__tests__/tower-ci-runners.test.mjs rc=0 # tests 17 # pass 17 # fail 0 
FILE scripts/__tests__/tower-computed.test.mjs rc=0 # tests 43 # pass 43 # fail 0 
FILE scripts/__tests__/tower-export-size.test.mjs rc=0 # tests 24 # pass 24 # fail 0 
FILE scripts/__tests__/tower-export-v2.test.mjs rc=0 # tests 18 # pass 18 # fail 0 
FILE scripts/__tests__/tower-export-waits.test.mjs rc=0 # tests 11 # pass 11 # fail 0 
FILE scripts/__tests__/tower-gh-truth.test.mjs rc=0 # tests 54 # pass 54 # fail 0 
FILE scripts/__tests__/tower-origin.test.mjs rc=0 # tests 20 # pass 20 # fail 0 
FILE scripts/__tests__/tower-public-names.test.mjs rc=0 # tests 2 # pass 2 # fail 0 
FILE scripts/__tests__/tower-reqs-format.test.mjs rc=0 # tests 55 # pass 55 # fail 0 
FILE scripts/__tests__/tower-today-count.test.mjs rc=0 # tests 8 # pass 8 # fail 0 
FILE scripts/__tests__/tower-v4.test.mjs rc=1 # tests 56 # pass 55 # fail 1 
FILE scripts/test/ci-health-k.test.mjs rc=0 # tests 31 # pass 31 # fail 0 
FILE scripts/test/ci-health.test.mjs rc=0 # tests 35 # pass 35 # fail 0 
FILE scripts/test/ci-watch-hubqueue-claim.test.mjs rc=0 # tests 9 # pass 9 # fail 0 
FILE scripts/test/ci-watch-m0-1202-e.test.mjs rc=0 # tests 17 # pass 17 # fail 0 
FILE scripts/test/ci-watch-m2-1129-k.test.mjs rc=1 # tests 1 # pass 0 # fail 1 
FILE scripts/test/ci-watch-machines.test.mjs rc=0 # tests 49 # pass 49 # fail 0 
FILE scripts/test/ci-watch-prompt-id.test.mjs rc=0 # tests 1 # pass 1 # fail 0 
FILE scripts/test/ci-watch-spec-guard.test.mjs rc=0 # tests 7 # pass 7 # fail 0 
FILE scripts/test/ci-watch-stall.test.mjs rc=0 # tests 10 # pass 10 # fail 0 
FILE scripts/test/ci-watch-v2.test.mjs rc=1 # tests 83 # pass 69 # fail 14 
FILE scripts/test/ci-watch-w115.test.mjs rc=0 # tests 11 # pass 11 # fail 0 
FILE scripts/test/ci-watch-w121.test.mjs rc=0 # tests 13 # pass 13 # fail 0 
FILE scripts/test/ci-watch-w123.test.mjs rc=0 # tests 36 # pass 36 # fail 0 
FILE scripts/test/ci-watch-w125.test.mjs rc=0 # tests 3 # pass 3 # fail 0 
FILE scripts/test/ci-watch-w157.test.mjs rc=0 # tests 8 # pass 8 # fail 0 
FILE scripts/test/ci-watch-w158.test.mjs rc=0 # tests 5 # pass 5 # fail 0 
FILE scripts/test/ci-watch-web-restart.test.mjs rc=0 # tests 10 # pass 10 # fail 0 
FILE scripts/test/hub-runner-device.test.mjs rc=0 # tests 20 # pass 20 # fail 0 
FILE scripts/test/hub-runner-gh-watchdog.test.mjs rc=0 # tests 37 # pass 37 # fail 0 
FILE scripts/test/reqs-view-finallines.test.mjs rc=0 # tests 4 # pass 4 # fail 0 
FILE scripts/test/self-update-bundle.test.mjs rc=0 # tests 8 # pass 8 # fail 0 
FILE scripts/test/tower-ci-alert-label-m1-1229-a.test.mjs rc=0 # tests 4 # pass 4 # fail 0 
FILE scripts/test/tower-hub-limit-m1-1228-a.test.mjs rc=0 # tests 8 # pass 8 # fail 0 
FILE scripts/test/tower-m0-1203-j.test.mjs rc=0 # tests 12 # pass 12 # fail 0 
FILE scripts/test/tower-m1-1206-e.test.mjs rc=0 # tests 7 # pass 7 # fail 0 
FILE scripts/test/tower-m2-1203-e.test.mjs rc=1 # tests 1 # pass 0 # fail 1 
FILE scripts/test/tower-m2-1203-f.test.mjs rc=0 # tests 12 # pass 12 # fail 0 
FILE scripts/test/tower-m3-1207-k.test.mjs rc=0 # tests 7 # pass 7 # fail 0 
```
### 실패 목록 (PR = base)
```
scripts/__tests__/tower-v4.test.mjs :: 리포의 초기값이 스키마를 지킨다 · 망가진 파일은 문장으로 알린다
scripts/__tests__/tower-v4.test.mjs :: plan.json
scripts/test/ci-watch-m2-1129-k.test.mjs :: scripts/test/ci-watch-m2-1129-k.test.mjs
scripts/test/ci-watch-v2.test.mjs :: T-5d: buildPipelineView — 리포트 PR URL → pr 칸, CI jsonl → ci_result
scripts/test/ci-watch-v2.test.mjs :: T-5e: buildPipelineView — PR URL 있고 CI 매칭 없음 → ci_pending (예측)
scripts/test/ci-watch-v2.test.mjs :: T-5f: buildPipelineView — pipeline.jsonl merged + 11분 전 → 숨김, doneToday 증가
scripts/test/ci-watch-v2.test.mjs :: T-GH1: all.json in_progress → ci_pending 카드 ci_running 으로 승격
scripts/test/ci-watch-v2.test.mjs :: T-GH2: ci_pending 카드가 어떤 pool 에도 없으면 storeport-heavy queuedPrs 에 추가
scripts/test/ci-watch-v2.test.mjs :: T-GH3: fetchForkRuns 주입 → fork-heavy inProgressItems 추가, 카드 ci_running 승격
scripts/test/ci-watch-v2.test.mjs :: T-GH4: fetchForkRuns 주입 → fork-heavy queuedPrs 추가, CI 큐 FH 1 표시
scripts/test/ci-watch-v2.test.mjs :: T-K1: R0 done claim + APPROVE 리포트 → ciJobsDoneToday 증가, inProgress 제외
scripts/test/ci-watch-v2.test.mjs :: T-L2: done+open PR → inProgress 유지
scripts/test/ci-watch-v2.test.mjs :: T-L4: ci_pending + DIRTY merge → 주의에 "충돌 — rebase 필요" 표시
scripts/test/ci-watch-v2.test.mjs :: T-N1: buildExtendedView — origin/main done claim → doneToday 반영 (stale 방지)
scripts/test/ci-watch-v2.test.mjs :: T-N2: buildExtendedView — origin/main done+no-PR → inProgress 0건 (stale 방지)
scripts/test/ci-watch-v2.test.mjs :: T-P1: Kyu 픽스처 — storeport light 잡 → storeport-light, fork 잡 → fork-heavy
scripts/test/ci-watch-v2.test.mjs :: T-P3: fork PR → storeport 풀에 배정되면 pool_assign_error (REQ-2 어설션)
scripts/test/tower-m2-1203-e.test.mjs :: scripts/test/tower-m2-1203-e.test.mjs
```
### preflight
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
flags=37 ok=true stage=- status0=38/38
```

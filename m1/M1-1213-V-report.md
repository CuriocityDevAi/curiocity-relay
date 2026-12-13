M1-1213-V · 착지 · PR #271 · head 996364a83bde45a2e27acb4ecb1d1206b5f1a170

## 쉬운 말 결론
1. 러너가 git pull 할 때마다 아직 안 올린 CI 기록 줄을 지우고 있었다. 이제 지우지 않고 다음 heartbeat 커밋에 실어 올린다.
2. 시험에서 옛 코드는 줄이 사라지고(6건 실패) 새 코드는 전부 남는다. PR CI 2개와 self-update 사전 점검도 전부 통과했다.
3. 머지해서 러너가 v8.11.14 로 바뀌어야 tower 숫자가 맞기 시작한다. 이미 빠진 12-12 · 12-13 기록은 백업에 있고, 복구할지는 오케가 정한다.

PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/271 (머지 안 함 · R0 승인 대기)

## REQ 별
1. 원인 확정: `safePull()` → `resetRunnerOwnedDirty()` 가 `status/ci/*.jsonl` 을 `git checkout HEAD --` 로 되돌린다. 러너 로그에서 `status/ci/2026…` 이 되돌려진 횟수 = 12-11 8회 · 12-12 85회 · 12-13 81회(09:45Z 무렵까지).
2. 고침: 줄이 늘기만 한 러너 소유 jsonl 은 늘어난 줄을 확보 → pull → 없는 줄만 다시 붙이고 stage. 중간이 바뀐 jsonl 과 hubs.json 은 종전대로 되돌린다. 12-10 셀프테스트(`--selftest-m1210a-state-reset`)는 고치지 않았고 통과한다.
3. 셀프테스트 추가: `--selftest-m1213v-append-keep`. 임시 폴더에서 실제 `safePull()` · `pushHeartbeatIfDue()` 를 부른다. preflight 목록에도 넣었다.
4. 잃어버린 기록: `~/.hub-runner/state-backup/<ts>/status/ci/` 에 있다. 복구는 하지 않았다.
   - 2026-12-12.jsonl: 백업 34개 · job id 161건 · 그중 origin 에 없는 것 160건 (origin 1건)
   - 2026-12-13.jsonl: 백업 135개 · job id 1049건 · 그중 origin 에 없는 것 1045건 (origin 4건)
   - 각 백업은 조각이라 복구하려면 여러 개를 job id 로 합쳐야 한다. 백업에 전부 들어 있는지는 확인하지 않았다.

## 선택지 · 채택 · 이유 (발부서 권장안과 다름)
- 선택지: (가) 되돌리기에서 제외 (나) 먼저 커밋 (다) 줄을 들고 있다가 pull 뒤 다시 붙임
- 채택: (다)
- 이유: (가) 는 dirty 상태로 merge 해 12-10 push 실패가 다시 날 수 있다. (나) 는 push 전 커밋을 자동 복구가 `reset --hard` 로 버려 줄이 또 사라진다.

## 재현 로그 (옛 코드 v8.11.13 + 같은 시험 · exit 1)
```
    [hub-runner-v8.11.13:git 2026-12-13T09:48:21.494Z] state-reset checkout 실패 · status/ci/2026-12-14.jsonl · Command failed: git checkout HEAD -- status/ci/2026-12-14.jsonl
    [hub-runner-v8.11.13:git 2026-12-13T09:48:21.518Z] runner-owned 상태 4건 origin 기준 복귀 · backup=<tmp>/home/.hub-runner/state-backup/2026-12-13T0948 · files=status/ci/2026-12-13.jsonl,status/ci/rewritten.jsonl,status/hubs.json,status/pipeline/T-1.jsonl
[selftest-m1213v-append-keep] ok · ① pull 이 실제로 됨 (origin 새 파일 도착)
[selftest-m1213v-append-keep] NG · ① ci 2줄 보존 + origin 줄 합쳐짐 · 중복 없음
[selftest-m1213v-append-keep] NG · ① pipeline 1줄 보존
[selftest-m1213v-append-keep] ok · ① 새 날짜 파일 보존
[selftest-m1213v-append-keep] ok · ① hubs.json 은 종전대로 origin 값
[selftest-m1213v-append-keep] ok · ① 덮어쓴 jsonl(append 아님)은 종전대로 되돌림
    [hub-runner-v8.11.13:git 2026-12-13T09:48:21.853Z] state-reset checkout 실패 · status/ci/2026-12-14.jsonl · Command failed: git checkout HEAD -- status/ci/2026-12-14.jsonl
    [hub-runner-v8.11.13:git 2026-12-13T09:48:22.038Z] state-reset checkout 실패 · status/ci/2026-12-14.jsonl · Command failed: git checkout HEAD -- status/ci/2026-12-14.jsonl
[selftest-m1213v-append-keep] NG · ② pull 2회 더 · 줄 유지 · 중복 없음
    [hub-runner-v8.11.13:git 2026-12-13T09:48:22.191Z] state-reset checkout 실패 · status/ci/2026-12-14.jsonl · Command failed: git checkout HEAD -- status/ci/2026-12-14.jsonl
[selftest-m1213v-append-keep] NG · ③ heartbeat 커밋으로 origin 도착 (ci)
[selftest-m1213v-append-keep] NG · ③ heartbeat 커밋으로 origin 도착 (pipeline)
[selftest-m1213v-append-keep] ok · ③ 로컬 깨끗 · ahead 0
    [hub-runner-v8.11.13:git 2026-12-13T09:48:22.719Z] runner-owned 상태 1건 origin 기준 복귀 · backup=<tmp>/home/.hub-runner/state-backup/2026-12-13T0948 · files=status/ci/2026-12-13.jsonl
    [hub-runner-v8.11.13:git 2026-12-13T09:48:22.753Z] 자동 복구 완료 · ahead=1 · dropped=1 · reapplied=0
[selftest-m1213v-append-keep] NG · ④ 안 밀린 커밋의 줄까지 origin 도착
[selftest-m1213v-append-keep] FAIL · 6건 · ① ci 2줄 보존 + origin 줄 합쳐짐 · 중복 없음 / ① pipeline 1줄 보존 / ② pull 2회 더 · 줄 유지 · 중복 없음 / ③ heartbeat 커밋으로 origin 도착 (ci) / ③ heartbeat 커밋으로 origin 도착 (pipeline) / ④ 안 밀린 커밋의 줄까지 origin 도착
```

## 고친 뒤 (v8.11.14 · exit 0)
```
[selftest-m1213v-append-keep] ok · ① pull 이 실제로 됨 (origin 새 파일 도착)
[selftest-m1213v-append-keep] ok · ① ci 2줄 보존 + origin 줄 합쳐짐 · 중복 없음
[selftest-m1213v-append-keep] ok · ① pipeline 1줄 보존
[selftest-m1213v-append-keep] ok · ① 새 날짜 파일 보존
[selftest-m1213v-append-keep] ok · ① hubs.json 은 종전대로 origin 값
[selftest-m1213v-append-keep] ok · ① 덮어쓴 jsonl(append 아님)은 종전대로 되돌림
[selftest-m1213v-append-keep] ok · ② pull 2회 더 · 줄 유지 · 중복 없음
[selftest-m1213v-append-keep] ok · ③ heartbeat 커밋으로 origin 도착 (ci)
[selftest-m1213v-append-keep] ok · ③ heartbeat 커밋으로 origin 도착 (pipeline)
[selftest-m1213v-append-keep] ok · ③ 로컬 깨끗 · ahead 0
[selftest-m1213v-append-keep] ok · ④ 안 밀린 커밋의 줄까지 origin 도착
[selftest-m1213v-append-keep] OK · append 줄이 safePull 뒤에도 남고 heartbeat 커밋으로 올라감
```

## 시험 합계
| 명령 | 종료 코드 | 합계 |
|---|---|---|
| `node scripts/hub-runner-v8.11.mjs --selftest-m1213v-append-keep` | 0 | 확인 11건 중 11 통과 |
| `node scripts/hub-runner-v8.11.mjs --selftest-selfupdate-preflight` (launchd PATH · LANG 없음) | 0 | 35항목 전부 status=0 (문법 검사 1 + 셀프테스트 34) |
| `node --test scripts/__tests__/hub-runner-*.test.mjs` | 0 | 34 통과 · 0 실패 |
| PR CI (charter · dup-gate) | - | 2 통과 |

## self-update preflight 로그 (PR 본문에도 있음)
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
selftest --selftest-m1211i-model-pick → status=0 [selftest-m1211i-model-pick] OK · opus/sonnet/없음/대문자 5건 · pick·spawn 같은 함수
selftest --selftest-m1212i-device → status=0 [selftest-m1212i-device] OK · 설정 없음/만/빼고/깨짐 · 화면 없는 실행 한글 보존
selftest --selftest-m1213v-append-keep → status=0 [selftest-m1213v-append-keep] OK · append 줄이 safePull 뒤에도 남고 heartbeat 커밋으로 올라감
OK · 자기 자신으로 node --check + 3 selftest 통과
```

## 미검증
- 실제 러너에서의 동작. 머지 → self-update 뒤 `status/ci/<오늘>.jsonl` 이 origin 에서 늘어나는지 봐야 한다.
- preflight 목록 밖의 셀프테스트. 실 cmux/tmux 를 건드릴 수 있어 돌리지 않았다.

## 남는 한계
pull 도중 러너가 강제 종료되면 들고 있던 줄은 파일로 돌아오지 않는다. 안 커밋된 줄은 state-backup 에 사본이 남는다.

## 이연 순증감
0 (새로 미룬 것 0 · 닫은 것 0)

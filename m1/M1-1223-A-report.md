M1-1223-A · 재현 ✓ · PR #411 · 시험 통과 66/66
GitHub 에서 "다시 실행" 한 CI 결과가 기록에서 빠지던 것을 고쳤다. 실제 사례(storeport run 51207114396 의 2차 heavy-mac-cd)가 고치기 전 코드로는 안 적히고 고친 코드로는 적힌다.
평소 틱의 GitHub 호출 수는 4회 그대로이고, 새로 끝난 재실행 run 하나마다 1회만 더 든다. PR 은 머지 전이라 러너에는 아직 반영되지 않았다.

PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/411 (CI charter · dup-gate · sim-unit 통과)

## 원인 — 배경의 두 가지가 모두 맞다
- 메모리 캐시 키가 run id 뿐이라 2차 시도를 "이미 본 run" 으로 건너뛰었다.
- 목록을 created_at 커서로 거르는데 재실행은 created_at 이 그대로라, 커서가 지나가면 목록에 없었다.
- 가짜 execFn 시험(같은 run id · created_at, run_attempt 2, 새 job id)을 고치기 전 코드에서 돌려 J-2b · T-1 · T-3 · T-4 가 실패하는 것을 먼저 확인했다.

## 고친 것
- 키에 run_attempt 를 넣었다.
- 목록 조회 한 번의 범위를 7일로 넓히고, 커서보다 오래된 run 은 재실행만 updated_at 으로 골라 쓴다. 재실행용 커서는 `.cache/ci-history-cursor.json` 에 `rerun:<repo>` 로 따로 둔다.
- 프롬프트에 없던 사실: "실패한 잡만 다시 실행" 하면 GitHub 가 다시 돌지 않은 잡도 새 job id 로 복사해 준다. job id 중복 검사만으로는 두 번 세게 되어, 이름과 completed_at 이 앞 시도와 같은 잡은 뺀다.

## 호출 수 (실제 GitHub · storeport 만 · 임시 폴더 · 5틱)
| | 고치기 전 | 고친 뒤 |
|---|---|---|
| 첫 틱 | 11 | 12 |
| 둘째 틱부터 | 4 | 4 |
| 둘째 틱부터 걸린 시간 | 2.3~2.7초 | 3.4~3.9초 |

틱당 jobs 조회 10개 상한 · budget · deadline 은 그대로다.

## 명령과 종료 코드
| 명령 | 결과 |
|---|---|
| `node --test scripts/test/ci-health.test.mjs` | 고치기 전 코드 + 새 시험 34/35 exit 1 → 고친 뒤 35/35 exit 0 |
| `node --test scripts/test/ci-health-k.test.mjs` | 고치기 전 코드 + 새 시험 28/31 exit 1 → 고친 뒤 31/31 exit 0 |
| `node --test scripts/test/hub-runner-gh-watchdog.test.mjs` | 37/37 exit 0 |
| `node --test scripts/test/ci-watch-web-restart.test.mjs` | 10/10 exit 0 |
| `node scripts/hub-runner-v8.11.mjs --selftest-selfupdate-preflight` | 전 항목 status=0 · exit 0 |
| ci-health · ci-background 를 직접 import | status=0 |

## 한계와 미검증
- 최신 run 100개 밖으로 밀려난 run 의 재실행은 잡지 못한다. storeport 는 약 33시간 분이다.
- 시도를 모두 합쳐 잡이 100개를 넘는 run 은 넘친 잡이 빠진다.
- 설치 후 첫 틱은 최근 2시간 안에 끝난 재실행을 기록한다. 그보다 오래된 것은 채우지 않는다.
- 미검증: 설치된 러너에서의 실제 동작 · tower 화면 숫자 · fork 리포의 실제 자료 비교.

## 이연 순증감: +1
- 이미 빠진 과거 재실행 기록(예: run 51207114396 의 2차)은 채우지 않았다.

## 로그 — 실제 GitHub 비교 (고치기 전 → 고친 뒤)
```
OLD tick1 api_calls=11 list=1 jobs=7 added=15 · tick2~5 api_calls=4 jobs=0 added=0
OLD rows 15 rerun heavy-mac-cd(158309349977): false
NEW tick1 api_calls=12 list=1 jobs=8 added=24 · tick2~5 api_calls=4 jobs=0 added=0
NEW rows 24 rerun heavy-mac-cd(158309349977): true
```
빈 임시 폴더에서 시작해 NEW 에는 같은 run 의 1차 잡도 함께 적혔다.

## 로그 — preflight
```
import OK function function
import ci-health · ci-background → status=0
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
selftest --selftest-m1211c-paste-send → status=0 [selftest-m1211c-paste-send] OK · 읽기 전용 client 붙은 칸 paste send+ctrl-c+Enter 실행 · send-keys 거절(client is read-on
selftest --selftest-m1211c-stale-claim → status=0 [selftest-m1211c-stale-claim] OK · m2 stale=M2-1129-X,M2-1130-S · 47h·done·타허브 제외 · note 원문 보존
selftest --selftest-m1211i-model-pick → status=0 [selftest-m1211i-model-pick] OK · opus/sonnet/없음/대문자 7건 · pick·spawn 같은 함수
selftest --selftest-m1212i-device → status=0 [selftest-m1212i-device] OK · 설정 없음/만/빼고/깨짐 · 화면 없는 실행 한글 보존
selftest --selftest-selfupdate-busy-wait → status=0 [selftest-selfupdate-busy-wait] OK · busy 중 비우기 · 끝난 뒤 apply
selftest --selftest-selfupdate-drain-gate → status=0 [selftest-selfupdate-drain-gate] OK · 비우는 중 pickNext 앞에서 건너뜀 · apply 예외면 집기 재개
selftest --selftest-m1213v-append-keep → status=0 [selftest-m1213v-append-keep] OK · append 줄이 safePull 뒤에도 남고 heartbeat 커밋으로 올라감
selftest --selftest-m1213x-outage → status=0 [selftest-m1213x-outage] OK · 끊김 20분 · 일감 2개 · 일시정지 · 두 기기가 같은 상태 파일을 다르게 바꿈 모두 복귀 첫 tick 에 풀림
OK · 자기 자신으로 node --check + 3 selftest 통과
```

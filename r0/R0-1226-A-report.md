R0-1226-A · relay #425 APPROVE · blocker 0 nit 2 · 본 head 9803c0d8e9bcbc44ebe2a7fe3624a61307b27af4

- 고친 것이 먹습니다. `scripts/lib` 만 바뀐 머지도 러너가 알아챕니다. 다시 뜬 직후에는 조용해서 재기동이 반복되지 않습니다.
- 러너가 멈출 새 위험은 찾지 못했고, 머지해도 됩니다. preflight 37개도 직접 돌려 모두 통과했습니다.
- 순서는 #425 먼저, #415 나중입니다. #415 는 `v8.11.16` 으로 올린 뒤 머지합니다. Air 는 머지마다 한 번씩, 모두 두 번 다시 뜹니다.

리뷰: https://github.com/CuriocityDevAi/curiocity-relay/pull/425#pullrequestreview-6512434505 (`curiocity-relay/pull/425` 맞음 · 같은 계정이라 COMMENT 리뷰, 첫 줄 `판정: APPROVE`)

## 시험 (통과 / 실패 · 종료 코드)
| 파일 | PR head | origin/main f8500215 | PR 시험 + main 코드 |
| --- | --- | --- | --- |
| self-update-bundle | 8 / 0 · 0 | 파일 없음 · 1 | 2 / 6 · 1 |
| runner-alerts | 1 / 0 · 0 | 0 / 1 · 1 | 0 / 1 · 1 |
| claim-push-recover | 7 / 0 · 0 | 7 / 0 · 0 | 6 / 1 · 1 |
| hub-runner-drain-restart | 15 / 0 · 0 | 15 / 0 · 0 | 14 / 1 · 1 |
| 합계 | 31 / 0 | 22 / 1 | 23 / 9 |

새 시험 8개 중 main 코드에서도 통과하는 2개는 옛 동작 재현과, 원래 되던 preflight 차단입니다.

## 확인한 것
- 범위: 9개 파일 모두 허용 목록 안. 제품 코드 0줄.
- import 목록: Node 가 실제로 불러온 35개(본체 1 + lib 34)와 묶음 35개가 같습니다. 디스크와 git 의 묶음 해시도 같습니다.
- 갈아타기 순서: 실제 러너 파일과 가짜 origin ref 로 감지 함수를 돌렸습니다(종료 코드 0).
  - 옛 러너(6cdab37) → 이 PR: 감지함
  - 다시 뜬 직후: up-to-date (2번)
  - lib 만 머지 · 디스크 뒤처짐: 감지 · `diskReady=false`
  - 디스크가 따라온 뒤: 감지 · `diskReady=true`
  - 다시 뜬 직후 · 무관한 머지 뒤: up-to-date
- 기다리는 동안에도 일감은 계속 집고, 기본 10분마다 다시 감지합니다.
- 예외는 메인 루프로 올라가지 않습니다. origin 묶음 계산은 0.25초입니다.
- 경보는 origin 에 claim 이 없거나 실패 전의 옛 claim 이면 남습니다.

## nit
1. 같은 파일 이름의 갱신에서는 되돌리기 안전망이 옛 코드로 돌아가지 못합니다. 이 PR 이전부터 그랬지만, lib 머지마다 다시 뜨게 되어 만날 기회가 늘었습니다. 후속 일감을 권합니다.
2. 동적 `import()` 로만 부르는 lib 는 묶음에 안 들어옵니다. 지금은 그런 lib 가 없습니다.

## 미검증
실제 Air 러너의 갈아타기 · 실제 경보 파일 삭제 · tower 실제 화면. 머지 뒤 `all.json` 의 `runner` 가 `v8.11.15+…` 이고 `claim_push_alert` 가 null 인지 보면 됩니다.

## 기술 선택
- 선택지: preflight 37개를 한 줄로 / 4묶음으로 나눠 동시에
- 채택: 4묶음. 묶음마다 클론과 HOME 을 따로 둠
- 이유: 더 빠르고, 서로 파일이 섞이지 않습니다. 검사 항목은 같습니다.

이연 순증감: 0 (해소 0 · 새로 0). nit 1 은 M1-1225-A 리포트에 이미 이연으로 적혀 있어 다시 세지 않았습니다.

## 명령
- `node --test <시험 파일>` — 4개 파일 × PR head · origin/main · main 코드에 PR 시험을 얹은 사본. HOME 은 임시.
- preflight: `env -i HOME=<임시> PATH=… node pf.mjs <클론> <묶음> 4 flags.txt` — PR 의 `runPreflight` 를 항목마다 부름. origin 은 임시 bare 저장소. 4묶음 모두 종료 코드 0.
- #415 시험 병합: `git merge` → 충돌은 버전 번호 위 주석 1곳. 합친 묶음 36개에 `machine-guard.mjs` 포함.
- `gh pr review 425 -R CuriocityDevAi/curiocity-relay --comment --body-file …` → 0

코드 수정 · push 는 없습니다. 검토용 워크트리 2개는 지웠습니다.

## preflight 항목별 status (37/37 = 0)
```
node --check hub-runner-v8.11.mjs → status=0
selftest --selftest-stale-lock → status=0 [selftest-stale-lock] OK · 사망 PID lock 즉시 stale 처리 · 10분 대기 없음
selftest --selftest-main-guard-e → status=0 [selftest-main-guard-E] OK
selftest --selftest-login-expiry → status=0 [selftest-login-expiry] OK
selftest --selftest-pane-busy-stable → status=0 [selftest-pane-busy-stable] OK
selftest --selftest-bug4-shell-report-done → status=0 [selftest-bug4-shell-report-done] OK · shell-pane 리포트 존재 시 done 분기 확인
selftest --selftest-guard-git-block → status=0 [selftest-guard-git-block] OK · git+gh guard 존재 · 실행 비트 확인
selftest --selftest-m1206c-untracked-quarantine → status=0 [selftest-m1206c-untracked-quarantine] OK · untracked 2건 quarantine 이동 → pull 성공 · 파일 보존 확인
selftest --selftest-m1211b-tmux-backend → status=0 [selftest-m1211b-tmux-backend] OK · tmux=true · display=tmux/display_backend=tmux → tmux
selftest --selftest-m1212i-device → status=0 [selftest-m1212i-device] OK · 설정 없음/만/빼고/깨짐 · 화면 없는 실행 한글 보존
selftest --selftest-m1213x-outage → status=0 [selftest-m1213x-outage] OK · 끊김 20분 · 일감 2개 · 일시정지 · 두 기기가 같은 상태 파일을 다르게 바꿈 모두 복귀 첫 tick 에 풀림
group 0 count=10 bad=0
node --check hub-runner-v8.11.mjs → status=0
selftest --selftest-merge-fail3 → status=0 [selftest-merge-fail3] OK · 연속 3회 → summarized=true · 4회 반복 억제 · 키 변경 시 리셋
selftest --selftest-head-moved-unrelated → status=0 [selftest-head-moved-unrelated] OK · HEAD 이동 + report 미터치 → head-moved 안 됨 (timeout)
selftest --selftest-pane-busy-ext → status=0 [selftest-pane-busy-ext] OK
selftest --selftest-bug1-cwd-fix → status=0 [selftest-bug1-cwd-fix] OK · tryAppendKnowledgeMemo 3건 모두 cfg.cwd 사용
selftest --selftest-bug5-untracked-pull → status=0 [selftest-bug5-untracked-pull] OK · untracked-only autostash pull 코드 확인
selftest --selftest-guard-gh-block → status=0 [selftest-guard-gh-block] OK · gh pr merge 차단 확인
selftest --selftest-m1210a-note-let → status=0 [selftest-m1210a-note-let] OK · const 재할당 TypeError 재현 + let 분리로 report_src append 성공
selftest --selftest-m1211c-paste-send → status=0 [selftest-m1211c-paste-send] OK · 읽기 전용 client 붙은 칸 paste send+ctrl-c+Enter 실행 · send-keys 거절(client is read-only) · 실패 사
selftest --selftest-selfupdate-busy-wait → status=0 [selftest-selfupdate-busy-wait] OK · busy 중 비우기 · 끝난 뒤 apply
group 1 count=9 bad=0
node --check hub-runner-v8.11.mjs → status=0
selftest --selftest-report-path-off → status=0 [selftest-report-path-off] OK · flag off → false · 기본 on · ${ABS_PATH} 치환 정상
selftest --selftest-safe-push-detached → status=0 [selftest-safe-push-detached] OK · detached + feature-branch 모두 not-on-main 거부
selftest --selftest-report-intermediate → status=0 [selftest-report-intermediate] OK
selftest --selftest-bug2-early-collect → status=0 [selftest-bug2-early-collect] OK · 60min 미달 조기 수거 코드 확인
selftest --selftest-prompt-file → status=0 [selftest-prompt-file] OK · 프롬프트 파일 전달 구현 확인
selftest --selftest-max-turns-parse → status=0 [selftest-max-turns-parse] OK
selftest --selftest-m1210a-state-reset → status=0 [selftest-m1210a-state-reset] OK · 상태 파일 reset → merge 성공 · 백업 보존 · mode-only 무시 확인
selftest --selftest-m1211c-stale-claim → status=0 [selftest-m1211c-stale-claim] OK · m2 stale=M2-1129-X,M2-1130-S · 47h·done·타허브 제외 · note 원문 보존
selftest --selftest-selfupdate-drain-gate → status=0 [selftest-selfupdate-drain-gate] OK · 비우는 중 pickNext 앞에서 건너뜀 · apply 예외면 집기 재개
group 2 count=9 bad=0
node --check hub-runner-v8.11.mjs → status=0
selftest --selftest-main-guard-d → status=0 [selftest-main-guard-D] OK
selftest --selftest-watchdog-fork-wake → status=0 [selftest-watchdog-fork-wake] PASS · 4 checks
selftest --selftest-proxy-land-busy → status=0 [selftest-proxy-land-busy] OK
selftest --selftest-bug3-dispatch-guard → status=0 [selftest-bug3-dispatch-guard] OK · relay started claim dispatch 보류 코드 확인
selftest --selftest-continuation-stuck → status=0 [selftest-continuation-stuck] OK · 이어쓰기 프롬프트 복구 구현 확인
selftest --selftest-bug7-relay-report-early-recover → status=0 [selftest-bug7-relay-report-early-recover] OK · relay-report 조기 착지 구현 확인
selftest --selftest-m1211b-status-wt-heal → status=0 [selftest-m1211b-status-wt-heal] OK · 일반 폴더 → quarantine → worktree add 성공 · 쓰기 가드 확인
selftest --selftest-m1211i-model-pick → status=0 [selftest-m1211i-model-pick] OK · opus/sonnet/없음/대문자 7건 · pick·spawn 같은 함수
selftest --selftest-m1213v-append-keep → status=0 [selftest-m1213v-append-keep] OK · append 줄이 safePull 뒤에도 남고 heartbeat 커밋으로 올라감
group 3 count=9 bad=0
```

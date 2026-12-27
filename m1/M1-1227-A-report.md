M1-1227-A · usage-limit 시험 11/11 초록 ✓ · 러너 시험 새 실패 0 ✓ · preflight status=0 ✓ · PR #432

사용 한도 시험 3개가 날짜가 지나도 초록이도록, 시계를 바깥에서 넣을 수 있게 고쳤습니다. 러너가 하는 일은 그대로입니다.
PR 은 머지할 수 있는 상태입니다(CI 3개 통과 · 충돌 없음).

- PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/432 (커밋 cb59462fb2 · preflight 항목별 로그는 PR 본문에도 있음)
- 미검증: 머지 뒤 실제 러너가 새 코드로 갈아타는 것

## 한 일
1. 원인 확인: main 에서 7/10. M0 · M2 · M3 fixture 3건이 실패했습니다. `parseResetsAt` 이 `Date.now()` 를 직접 쓰는 것이 원인입니다.
2. `parseResetsAt` 과 `detectUsageLimitInScreen` 이 `now` 를 선택 인자로 받습니다. 기본값이 전과 같아 러너 호출부는 바꾸지 않았고, 버전 번호도 올리지 않았습니다.
3. fixture 시험 3건은 2026-11-28 로 고정했고, 경계 시험 1건을 더했습니다(2026-12-27 에 본 "Nov 30" → 2027-11-30).
4. 요청에 없던 한 줄: "경과 날짜" 시험도 2027-11-27 이 지나면 빨강이 될 것이라 같은 `now` 를 넘겼습니다.

바꾼 파일은 `scripts/lib/usage-limit.mjs` 와 `scripts/test/hub-runner-usage-limit.test.mjs` 둘뿐입니다.

## 기술 선택
- 선택지: 선택 인자로 시계 받기 / 시험에서 `Date.now` 바꿔치기
- 채택: 선택 인자
- 이유: 호출부를 바꾸지 않고, 시험이 무엇을 고정했는지 그대로 보입니다.

이연 순증감: -1 (해소 1 = 이 빨강 3건 · 새로 0)

## 본 것 (고치지 않음)
main 에서도 똑같이 빨강인 시험 파일 5개. M1-1225-A 리포트에 이미 적힌 5개와 같아 이연으로 다시 세지 않았습니다. 임시 HOME 에서 쟀으므로 일부는 환경 탓일 수 있습니다.
- `ledger-check` · `tower-v4`: 리포의 `plan.json` 검사 단언 실패
- `ci-watch-v2`(14건) · `ci-watch-m2-1129-k`: 카드 · PR 표시 단언 실패
- `tower-m2-1203-e`: `id.includes is not a function` (시험 파일 97줄)

## 실행 로그
`node --test scripts/test/hub-runner-usage-limit.test.mjs` → 종료 0 · 11/11

러너 시험 전체 — 파일마다 임시 HOME · PR 과 main 을 각각 별도 클론에서
```
head files 124 red 5 pass 2011 fail 18
main files 124 red 6 pass 2007 fail 21

exit=1 pass=17 fail=1 scripts/__tests__/ledger-check.test.mjs
exit=1 pass=55 fail=1 scripts/__tests__/tower-v4.test.mjs
exit=1 pass=0 fail=1 scripts/test/ci-watch-m2-1129-k.test.mjs
exit=1 pass=69 fail=14 scripts/test/ci-watch-v2.test.mjs
exit=1 pass=0 fail=1 scripts/test/tower-m2-1203-e.test.mjs
```
- 두 쪽의 파일별 결과 차이는 `hub-runner-usage-limit.test.mjs` 하나(실패 3 → 0)입니다.
- `sim-e2e-db-wall` 은 첫 실행이 제가 건 240초 상한에 걸렸습니다(두 쪽 다). 상한을 900초로 늘려 다시 돌린 결과(두 쪽 97/97)를 합계에 넣었습니다.

preflight — `runPreflight` 기본 목록 전 항목 · 별도 클론 · 임시 HOME · 종료 0
- 셀프테스트마다 러너 본체를 띄우므로 시동 import(`usage-limit.mjs` 포함)도 함께 검사됩니다.
```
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
ok=true stage=- items=38
```

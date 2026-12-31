R0-1231-B · 판정 APPROVE · relay #451 head 7aa51a7 · 시험 905/922 (실패 17 은 main 과 같은 이름) · 새 실패 0 ✓ · preflight status=0 ✓ · 리뷰 주소 ✓

mac-heavy 거짓 "성공 50%" 는 고쳐졌고 진짜 실패는 그대로 성공률을 깎습니다. 머지돼도 러너 self-update 를 막는 것은 찾지 못했습니다.
다만 줄에서 기다리다 취소된 잡이 아직 분모에 남아 거짓 빨강이 일부 남습니다(nit · 머지 막지 않음).

- 리뷰: https://github.com/CuriocityDevAi/curiocity-relay/pull/451#pullrequestreview-6572723252 (`curiocity-relay/pull/451` 확인 · 같은 계정이라 COMMENT · 첫 줄 `판정: APPROVE`)
- head 전체 sha: 7aa51a74d6667853cbed133529f66cdf1b3aa3b3 (지시서와 같음 · 올리기 직전 재확인)
- 비교 기준 main: a590133db07d8d44f6766280e0e803fb43f8ed76 (76b533aa 뒤에 원장·claim 커밋이 더 붙음). main 과 충돌 없이 합쳐짐
- 코드 수정 · push · 머지 없음

## REQ 별 결과
1. 분모 ✓ — `skipped` · `neutral` · 결과 없음 · 러너 없이 0분 취소만 빠짐. `failure` · `timed_out` · `startup_failure` · 돌다 끊긴 취소는 남음. 분모 0 이면 `null`. 실제 기록 42일치에서 `jobs` 차이 0 · 진짜 실패가 100% 나 `null` 로 가려진 날 0.
2. `null` ✓ — 성공률을 그리는 코드는 `ci-watch-render.mjs` 의 `renderCompact` 뿐이고 `성공?%`(색 없음)로 나옴. `tower.mjs` 는 넘기기만 함. 웹 tower `ui.js` · `runner-alerts.mjs` · `thresholds.mjs` 는 읽지 않음.
3. 시험 ✓ — 임시 HOME. 새 시험 7/7. 숫자는 아래 로그.
4. preflight ✓ — PR head 로 직접 실행. `node --check` + selftest 37개 모두 status=0 · exit 0. PR 본문과 항목이 같음.
5. B5 의견 — 무관해 보임. sim 은 `ci-history` · `ci-health` 를 쓰지 않고 이 PR 은 sim 을 건드리지 않음. 실패 원인은 미검증.
6. blocker 0 · nit 1.

## nit
러너를 못 잡고 기다리다 취소된 잡 463건이 분모에 남습니다. 모두 `runner_name` 없음 · `wait_min` 0 이고, 기다린 시간이 `run_min` 으로 적힌 것으로 보입니다. 12-26 mac-heavy 56.8% → 빼면 78.8%, 12-20 mac-heavy 62.7% → 87.1%. 전부터 있던 문제이고 이 PR 이 나쁘게 만들지 않습니다.
권장안: 후속 PR 에서 `cancelled && !runner_name` 만으로 판단(`!j.run_min` 조건 삭제).

## 참고
이 리포에서 `renderCompact` 를 부르는 곳은 시험뿐이고 웹 tower 도 성공률을 읽지 않습니다. 머지 뒤 확인은 화면보다 `all.json` · `state.json` 의 `today.mac-heavy.success_rate` 로 하는 것이 맞습니다.

## 미검증
- 머지 뒤 Air 러너의 실제 self-update 와 재기동
- main 에서 원래 실패하던 시험의 원인

## 이연 순증감
+1 (위 nit) · 해소 0 → 순증 +1

## 로그 — 시험 (main · PR head · main+PR)
```
main · 파일 60 · # tests 915 # pass 898 # fail 17 · 종료 코드 1
head · 파일 60 · # tests 913 # pass 896 # fail 17 · 종료 코드 1
merged · 파일 61 · # tests 922 # pass 905 # fail 17 · 종료 코드 1
실패 이름 비교: main = head = main+PR (같음)
```
실패 이름(main 과 같음 · 파일 단위 줄 포함):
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

## 로그 — 새 시험
```
ok 198 - 재현 12-31 mac-heavy 4줄 (success 2 · skipped 2) → 100
ok 199 - skipped 만 있으면 null
ok 200 - success 1 · failure 1 · skipped 2 → 50
ok 201 - 빈 목록 → null
ok 202 - neutral · 결과 없음도 분모에서 빠지지만 skipped 로 세지 않는다
ok 203 - 진짜 나쁜 결과는 그대로 분모에 남는다
ok 204 - cancelled 는 돌다 끊긴 것만 분모에 남는다
```

## 로그 — 실제 기록 전 → 후
```
2026-12-21 mac-heavy 254 skipped 43 72 → 86.7
2026-12-21 mac-light 927 skipped 6 89.8 → 90.6
2026-12-21 cloud 337 skipped 224 4.5 → 93.8
2026-12-31 mac-heavy 4 skipped 2 50 → 100
2026-12-31 mac-light 3 skipped 0 100 → 100
2026-12-31 cloud 3 skipped 0 100 → 100
{
  days: 42,
  jobsDiff: 0,
  nulls: 3,
  lost: 0,
  concl: {
    success: 9371,
    cancelled: 1086,
    skipped: 1950,
    failure: 468,
    neutral: 4
  },
  canc: {
    'runner=false run>0=true null=false': 463,
    'runner=false run>0=false null=false': 411,
    'runner=true run>0=true null=false': 212
  }
}
```

## 로그 — preflight (PR head)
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

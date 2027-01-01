M1-0101-B · relay PR #452 head 0c8776a · H-3 50→100 · 시험 557/573 (실패 16건은 main 과 동일) · 새 실패 0 ✓ · runPreflight status=0 ✓

#452 를 막던 옛 규칙 시험(H-3)을 Kyu 규칙에 맞춰 통과시켰습니다. 이제 머지할 수 있습니다.
러너 self-update 검사도 실제 함수로 돌려 38줄 모두 통과했습니다.

PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/452 (열림 · 충돌 없음 · CI 검사 3개 charter/sim-unit/dup-gate 통과 · 머지하지 않음)

## 한 일
- `scripts/test/ci-health.test.mjs` H-3: `s.cloud.success_rate` 50 → 100, 바로 위에 까닭 주석 한 줄. 이 커밋에서 바뀐 파일은 이것 하나입니다.
- mac-heavy 60~70 범위는 새 규칙에서도 맞습니다(취소가 없는 자료 · 2/3 = 66.7). 고치지 않았습니다.
- PR 본문 끝에 "M1-0101-B 추가" 절을 넣었습니다. 본문 맨 위의 옛 "머지 전 결정 1개" 문구는 그대로 두고, 새 절에 해결됐다고 적었습니다.

## 시험 (임시 HOME)
| 대상 | 범위 | 시험 | 통과 | 실패 |
|---|---|---|---|---|
| main 3c6fab0 | 관련 44개 파일 | 574 | 558 | 16 |
| PR head 0c8776a | 같은 44개 파일 | 573 | 557 | 16 |
| main 3bea4c7 + PR 합친 상태 | scripts/test 전체 · 3회 | 1000 | 984 | 16 |

- 실패 16건은 세 대상에서 목록이 같습니다. 모두 main 에서 원래 빨간 것이고 이번에 손대지 않았습니다.
- 시험이 1개 차이 나는 것은 main 에 그 사이 `ci-watch-w157` 시험이 추가됐기 때문입니다.
- 합친 상태는 44개 파일을 셋으로 나눠 돌리려다 나누기 명령이 실패해 전체가 세 번 돌았습니다. 범위가 더 넓고 세 번 결과가 같아 그대로 씁니다.

원래 빨간 16건:
```
ci-watch-m2-1129-k.test.mjs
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
tower-m2-1203-e.test.mjs
```

## preflight
- `runPreflight` 를 직접 불렀습니다(임시 HOME · PR head 워크트리 · hub-runner-v8.11.mjs 기본 목록 37개 + node --check).
- preflight 는 시험 파일도 일부 돌리지만(hub-runner-gh-watchdog · main-guard · pane-busy-stable · login-expiry · landing-v2) `ci-health.test.mjs` 는 없습니다. 지시서의 추정과 달리, H-3 가 빨간 채 머지됐어도 self-update 는 막히지 않았을 것입니다.

```
HOME=<임시>/pfhome · selftests 37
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
ok=true stage=- 줄 38 · status=0 38
```

## 선택지
1. 선택지: (가) H-3 기대값을 새 규칙에 맞춤 · (나) 취소를 다시 분모에 넣음
2. 채택: (가)
3. 이유: Kyu 규칙 "취소·건너뜀 제외"(22:50 #3)와 맞습니다.

이연 순증감: -1 (H-3 해소)

## 미검증
- 머지 뒤 실제 tower 화면의 숫자와 실제 러너의 self-update.

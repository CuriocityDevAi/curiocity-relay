R0-0102-A · 판정 APPROVE · relay #452 head 0c8776a · 시험 1102/1119 (실패 17건은 main 과 동일) · 새 실패 0 ✓ · preflight status=0 ✓ · 리뷰 주소 ✓

tower "오늘 누적" 성공률이 취소·건너뜀을 뺀 값으로 맞게 나오고, 러너 self-update 도 막히지 않습니다. 머지해도 됩니다.
다만 시간 초과로 죽은 잡도 GitHub 가 "취소"로 적어서 성공률에서 함께 빠집니다. 후속 1건을 권합니다.

- 리뷰: https://github.com/CuriocityDevAi/curiocity-relay/pull/452#pullrequestreview-6588130149 (`curiocity-relay/pull/452` 확인)
- 같은 계정이라 승인 버튼이 막혀 COMMENT 리뷰로 올렸고, 첫 줄은 `판정: APPROVE` 입니다.
- head 전체 sha: `0c8776a5210e5eb1bb2bd1c4ef0aa43d860e0ddc` (시작과 끝에 같음) · 비교 기준 main `ffbe910dde9ffbac2fac026bc7635386bd9fb8d0` · 충돌 없음

## Kyu 가 알아둘 것
- storeport `heavy-cloud` 잡 164407546572(2027-01-01 · 35.3분)는 35분 제한을 넘겨 죽었는데 기록은 `cancelled` 입니다. 그래서 그날 cloud 가 100% 로 나옵니다.
- 12-27 이후 러너가 잡혀 5분 넘게 돌다 취소된 9건의 GitHub 주석을 모두 봤습니다. 시간 초과 1건 · 새 커밋에 밀림 7건 · 사람이 취소 1건입니다.
- 지시서의 blocker "진짜 실패가 성공률에서 사라짐"에 걸칠 수 있습니다. 그래도 막지 않은 까닭은, 취소를 모두 빼는 것이 지시된 규칙(REQ 1)이고 지금 기록에는 둘을 가를 값이 없어 이 PR 의 계산으로는 풀 수 없기 때문입니다.
- 권장안: 수집할 때(`scripts/lib/ci-health.mjs`) 주석을 보고 시간 초과를 `timed_out` 으로 적습니다. 그러면 #452 의 계산이 그대로 실패로 셉니다.

## 요구 항목별 결과
| REQ | 결과 |
|---|---|
| 1 분모 | 맞음. `cancelled`(돌다 끊긴 것 포함) · `skipped` · `neutral` · 결과 없음은 빠짐. `failure` 와 `timed_out` · `startup_failure` · `action_required` · `stale` 은 실패로 남음. 분모 0 은 `null` · `jobs` 는 그대로 |
| 2 경보 · null | 나이 임계는 안 바뀜. `runner-alerts.mjs` 와 `tower.mjs` main CI 경보는 이 값을 안 씀. `renderCompact` 에 `null` 을 넣으면 `성공?%` 로 나오고 안 깨짐 |
| 3 시험 | 관련 73개 파일. 새 실패 0 |
| 4 preflight | PR head 에서 `runPreflight` 직접 호출 · 38항목(node --check + 37) 전부 status=0 · PR 본문 · M1-0101-B 리포트와 맞음 |
| 5 본문 옛 문구 | "머지 전 결정 1개"(H-3)는 `0c8776a` 로 해소됨. 본문은 고치지 않음 |
| 6 blocker | 0건 (위 시간 초과 건은 의견으로 남김) |

실제 기록 2027-01-02 (main → PR):

| 종류 | 잡 | 취소 | main | PR |
|---|---|---|---|---|
| mac-heavy | 185 | 4 | 96.6 | 98.6 |
| mac-light | 149 | 1 | 96.7 | 96.7 |
| cloud | 43 | 6 | 94.4 | 100 |

막지 않는 의견 2건: ① 위 시간 초과 기록 ② `cancelled` 개수가 기록에만 있고 화면에는 안 나옴.

## 시험 (임시 HOME · 최소 환경)
| 대상 | 시험 | 통과 | 실패 |
|---|---|---|---|
| main ffbe910d | 1118 | 1101 | 17 |
| main + PR 합친 상태 | 1119 | 1102 | 17 |

M1-0101-B 의 16건과 숫자가 다른 것은 파일을 더 넓게 골랐기 때문입니다(44 → 73개). 아래 목록은 두 대상이 같습니다(파일 묶음 줄이 섞여 18줄).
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

## preflight 로그
```
HOME /private/tmp/claude-501/s/685204726373/scratchpad/h-pf selftests 37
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
ok=true stage=-
```

## 취소 9건의 까닭
```
2027-01-01 cloud heavy-cloud 35.3 | The job has exceeded the maximum execution time of 35m0s/The operation was canceled.
2026-12-31 mac-light check 5 | Canceling since a higher priority waiting request for feature-map-check-refs/pull/1049/mer
2026-12-31 mac-heavy heavy-mac-cd 16.3 | Canceling since a higher priority waiting request for ci-refs/pull/1040/merge exists/The o
2026-12-26 mac-heavy heavy-mac-pos-shard (1) 26.4 | Canceling since a higher priority waiting request for ci-refs/pull/879/merge exists/The op
2027-01-01 mac-heavy heavy-mac-cd 11.3 | Canceling since a higher priority waiting request for ci-refs/pull/1085/merge exists/The o
2026-12-26 mac-heavy heavy-mac-pos-shard (2) 25.6 | Canceling since a higher priority waiting request for ci-refs/pull/888/merge exists
2026-12-31 mac-heavy heavy-mac-pos-shard (1) 14.4 | Canceling since a higher priority waiting request for ci-refs/pull/1045/merge exists/The o
2027-01-01 mac-heavy heavy-mac-pos-shard (2) 18.7 | The run was canceled by @CuriocityDevAi./The operation was canceled.
2027-01-02 cloud heavy-cloud-shard (2) 28.6 | Canceling since a higher priority waiting request for ci-refs/pull/1120/merge exists/The o
```

## 미검증
- PR head 만 단독으로 돌린 시험(대신 현재 main 과 합친 상태로 돌림)
- 실제 Air 러너의 self-update 와 실제 tower 화면(머지 뒤에만 볼 수 있음)

## 정리
- 코드 수정 · 커밋 · push · 머지 없음. 시험용 워크트리 3개는 지웠습니다.
- 이연 순증감: +1 (시간 초과를 `timed_out` 으로 적는 후속 · 아직 발부 안 됨)

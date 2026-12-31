M1-1231-A · skipped 분모 제외 ✓ · 재현 4줄 → 100 ✓ · 새 시험 7/7 · 기존 시험 새 실패 0 ✓ · preflight status=0 ✓ · PR #451

mac-heavy 의 "성공 50%" 거짓 빨강은 돌지 않은 잡을 분모에 넣어서 생겼고, 이제 같은 기록이 100% 로 나옵니다.
진짜 실패와 돌다 끊긴 취소는 그대로 성공률을 깎습니다. 머지된 뒤 실제 tower 화면에 뜨는 모습은 미검증입니다.

- PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/451 (head 7aa51a74d6 · 머지 안 함)
- 고친 파일: `scripts/lib/ci-history.mjs` · 새 시험 `scripts/test/ci-history-success-rate-m1-1231-a.test.mjs`
- CI: charter · dup-gate 통과. sim-unit 은 첫 번째에 1개 실패했고, 같은 커밋으로 실패한 잡만 한 번 다시 돌려 통과했습니다(아래 "적어만 두는 것" 2).

## 큐 파일과 달라진 점
큐 파일은 12-21 클라우드 저조도 skipped 때문이라고 봤지만, skipped 만 빼면 4.5% → 13.4% 로 여전히 빨갰습니다. 취소 97개 중 96개가 러너 없이 0분에 취소된 잡이었습니다. 그래서 한 번도 돌지 않은 취소도 분모에서 뺐습니다(→ 93.8%).

## 고치지 않고 적어만 두는 것
1. `scripts/watch/thresholds.mjs` 의 `recomputeSuccessRate` 는 cancelled 를 모두 뺍니다. 이번 계산(돌다 끊긴 취소는 남김)과 기준이 조금 다릅니다.
2. sim 시험 "두 프로세스가 동시에 말풍선 저장 → 둘 다 브랜치에 · 잔재 없음"(B5 · 프로세스 간 잠금)이 CI 에서 한 번 실패하고 재실행에서 통과했습니다. sim 폴더는 ci-history 를 쓰지 않아 이번 수정과 무관해 보이지만, 저장 하나가 빠지는 실제 경쟁 문제인지는 확인하지 않았습니다.

## 이연 순증감
+2 (위 1~2) · 해소 0 → 순증 +2

---
아래는 PR 본문과 같은 내용 · 실행 로그

## 무엇을 · 왜
tower "오늘 누적" 이 mac-heavy 를 "성공 50%"(빨강)로 보여 줬지만 실제는 success 2 · skipped 2 · 실패 0 이었습니다. `successRate` 가 돌지 않은 잡까지 분모에 넣어서 생긴 거짓 빨강입니다.
- 분모에서 `skipped` · `neutral` · 결과 없음 · 한 번도 돌지 않은 `cancelled` 를 뺍니다. 분모가 0 이면 `null`(화면 '?').
- `jobs` 는 전체 그대로 두고 `skipped` 개수 필드를 더했습니다. 화면 코드는 고치지 않았습니다.

## 선택: cancelled 를 분모에 넣을지
1. 돌다 끊긴 cancelled 는 남기고, 러너 없이 0분에 취소된 cancelled 는 뺍니다.
2. 까닭: 12-21 cloud 취소 97개 중 96개가 러너 없이 0분이었습니다. 전부 남기면 실패가 0건인데도 13.4% 로 빨갛습니다.
3. `scripts/watch/thresholds.mjs` 의 `recomputeSuccessRate` 는 cancelled 를 모두 빼므로 기준이 조금 다릅니다(범위 밖이라 그대로 둠).

## 실제 기록으로 전 → 후
```
2026-12-21 mac-heavy jobs 254 skipped 43 rate 72 → 86.7
2026-12-21 mac-light jobs 927 skipped 6 rate 89.8 → 90.6
2026-12-21 cloud jobs 337 skipped 224 rate 4.5 → 93.8
2026-12-31 mac-heavy jobs 4 skipped 2 rate 50 → 100
2026-12-31 mac-light jobs 2 skipped 0 rate 100 → 100
2026-12-31 cloud jobs 2 skipped 0 rate 100 → 100
```

## 새 시험 7/7
```
✔ 재현 12-31 mac-heavy 4줄 (success 2 · skipped 2) → 100 (2.490416ms)
✔ skipped 만 있으면 null (1.688541ms)
✔ success 1 · failure 1 · skipped 2 → 50 (1.014584ms)
✔ 빈 목록 → null (0.586ms)
✔ neutral · 결과 없음도 분모에서 빠지지만 skipped 로 세지 않는다 (0.955625ms)
✔ 진짜 나쁜 결과는 그대로 분모에 남는다 (2.387292ms)
✔ cancelled 는 돌다 끊긴 것만 분모에 남는다 (2.251459ms)
ℹ tests 7
ℹ suites 0
ℹ pass 7
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 77.04525
exit 0
```

## 기존 시험 34개 파일 (ci-health · ci-watch · tower-ci · 임시 HOME)
main 과 이 가지 모두 465개 중 450 통과 · 15 실패이고 실패 이름이 같습니다(새 실패 0). 두 쪽 다 종료 코드 1. main 에서 원래 빨간 것:
```
scripts/test/ci-watch-m2-1129-k.test.mjs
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

## self-update preflight (전 항목 status=0 · 임시 HOME)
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

# tower 검증 · 2027-01-02

## 오전 (04:42Z · 11:42 WIB)

### 1차 출처
- claims 오늘(WIB 00:00~) done 50 = 프롬프트 36(M0 9 · M1 8 · M2 10 · M3 9) + 리뷰 R0 14 · started 0 · blocked 3(M2-1219-KG 22:10Z · M1-1219-KI 22:18Z · M3-1219-FN 22:26Z · 전부 timeout 60m · 뒤 알파벳으로 이어 발부·done 됨)
- runner-status all.json at 04:41:43Z(신선 0분) · runner v8.11.16+64f97e5(어제와 같음) · last_error null · 허브 5개 current 없음 · mem pressure normal(오늘 최고 13.1GB/16)
- ci-box heartbeat 04:37:20Z health=ok(imac.json 04:36Z · listener 4 · worker 1 = storeport#1122 heavy-mac-pos-shard 1)
- events/runner-selfupdate-blocked 오늘 0(마지막 12-12) · 열린 alert 이슈 0
- 오늘 CI jsonl 377줄: mac-heavy 185(success 144 · failure 2 · cancelled 4 · skipped 35) · mac-light 149(119 · 4 · 1 · 25) · cloud 43(17 · 0 · 6 · 19 · neutral 1)
- 실패 6: storeport 제품 PR #1116 · #1120(heavy-mac-cd/pos) · fork #377 playwright · storeport main `money-run/money-report` 2회(02:23Z · 02:54Z — money-gate 가 "열린 PR 아님/main PR 은 ci 가 봄"으로 건너뛰면 report 가 빨강으로 끝남 · handoff-20261228 에 오케가 이미 기록)
- 기본 브랜치: storeport main ci 마지막 03:45Z 초록(실패 0) · 다만 `ci-mirror-main` · `docker-smoke` 가 02:19Z 부터 138분 대기(마지막 성공 어제 21:50Z) · fork master CI/Lint 마지막 04:12Z 초록 · 실서버 e2e(e2e-cd-pos) 02:50Z 초록(연속 실패 0)
- CI 대기: storeport heavy 러너는 iMac 1대뿐(MacBook-Pro-M1 · curiocity-mac-light 꺼짐) → #1122 168분 · main 미러 2개 138분 · #1124 70분 줄
- 열린 PR: relay #452(M1-0101-A/B · CI 3 초록 · R0 리뷰 없음) · storeport #1110~#1124 등(제품) · fork #377 외 옛 것(제품/옛 CI #336)

### 원자료
- state.json `_fetchedAt` 04:41:30Z(신선 0분) · tower v1.70 = main(320e91a) · claimsDoneToday 36 · claimStartedCount 0 · hubPending 빈칸 · runnerAlerts 8(mbp_runner_offline 1 · claim_blocked 7 — 오늘 3 + 어제 4) · ciAlerts 2(queue_wait heavy 168분 #1122 · ci_stall_queue 노랑) · airJudge ok 1분 · imacJudge online 5분 · todayStats = all.json 그대로(mac-heavy 96.6 · mac-light 96.7 · cloud 94.4)

### 대조표
| # | 항목 | 1차 값 | tower 값 | 판정 | 원인 추정 |
|---|---|---|---|---|---|
| 1 | 진행 중 프롬프트 | 0 | pipelinePrompts 0 · started 0 | 일치 | — |
| 2 | 허브별 상태 | 5허브 전부 쉼 | hubPending 빈칸 · current 없음 | 일치 | — |
| 3 | 오늘 완료 | 프롬프트 36 · 리뷰 14 | ✔오늘 36 | 일치 | `countDoneOn` 리뷰 따로(설계) |
| 4 | 막힘 | 오늘 3(전부 뒤 알파벳으로 대체) | claim_blocked 7 | 일치(범위 차) | 경보는 최근 24시간 창 — 어제 것 4 포함 · 설계상 허용 |
| 5 | 안 집힌 큐 | 0 | 빈칸 | 일치 | — |
| 6 | 오늘 CI 잡 | 377 | 185+149+43 | 일치 | — |
| 7 | iMac heartbeat | 5분 · ok | online 5분 | 일치 | — |
| 8 | Air 러너 응답 · 버전 | 0분 · v8.11.16+64f97e5 | ok 1분 · 같음 | 일치 | — |
| 9 | CI 진행/대기 | heavy 진행 1 · 대기 4(최고 168분) | runState 같음 · ciAlerts 2 | 일치 | storeport heavy 러너 1대(맥북 꺼짐) |
| 10 | CI 러너 기계별 | iMac 4 online · 맥북 storeport 2 offline · fork 2 off_expected | 같음 | 일치 | — |
| 11 | 실서버 e2e | 02:50Z 초록 | ✔ | 일치 | — |
| 12 | mac-heavy 오늘 성공률 | Kyu 규칙(취소·건너뜀 제외) 144/146 = 98.6 | 96.6 | **불일치** | main `ci-history.mjs` 가 돌다 끊긴 cancelled 를 분모에 남김 — relay #452 가 고침(리뷰 발부) |
| 13 | mac-light · cloud 오늘 성공률 | 96.7 · 100 | 96.7 · 94.4 | **불일치**(cloud) | 같은 뿌리 · #452. light 는 취소 1건이 돌기 전 취소라 우연히 같음 |
| 14 | tower 버전 | main v1.70 | v1.70 | 일치 | — |

일치 12 / 불일치 2

### 말이 안 되는 조합
- 없음(heavy online 3 · busy 1 인데 대기 4 — 온라인 중 storeport heavy 는 1대뿐이고 나머지는 fork 용이라 말이 됨)

### 자동 수리
- 한 줄: tower 검증 일치 12 / 불일치 2 · 자동 발부 1건 · 자동 머지 0건 · 보고만 2건 · e2e ✓ · Air ✓ · iMac ✓
- 어제 오후 발부 M1-0101-B done(10:18Z) → #452 시험 H-3 고침 · 새 실패 0 · preflight status=0
- 자동 발부 1건
  1. **R0-0102-A**(r0 · opus) — 대조표 12·13 · relay #452 리뷰(러너가 불러 쓰는 `ci-history.mjs` 변경 · preflight 직접 확인 포함). APPROVE 면 다음 실행에서 squash 머지 → 그다음 실행에서 러너 버전 오름·selfupdate-blocked 확인
- 자동 머지 0건: #452 — CI 초록 · 충돌 없음 · R0 리뷰 없음 → 위 리뷰 뒤로
- 보고만 2건
  1. storeport main `money-run` 의 money-report 빨강 2회 — 돈 관련 워크플로라 자동 대상 아님 · 메인 오케가 handoff 에 이미 기록(문지기가 건너뛴 날도 빨강으로 끝나는 구조)
  2. storeport heavy CI 줄 밀림(최고 168분 · main 미러·docker-smoke 138분) — storeport heavy 러너가 iMac 1대뿐(맥북 꺼짐). 맥북을 켜거나, 오래 걸리면 클라우드로 넘길지 판단 필요

## 오후 (09:41Z · 16:41 WIB)

### 1차 출처
- claims 오늘(WIB 00:00~) done 57 = 프롬프트 41(M0 10 · M1 12 · M2 11 · M3 8 · 오전 뒤 +5) + 리뷰 R0 16 · started 0 · blocked 3(오전과 같음 · 새 막힘 0)
- runner-status all.json at 09:41:36Z(신선 0분) · runner v8.11.16+64f97e5(오전과 같음) · last_error null · 허브 5개 current 없음(M1-1219-KQ 09:39Z done) · mem normal(오늘 최고 13.1GB)
- ci-box heartbeat 09:38:51Z health=ok(imac.json 09:38Z · listener 4 · worker 1 = storeport#1124 heavy-mac-pos-shard 2)
- events/runner-selfupdate-blocked 오늘 0 · 열린 alert 이슈 0 · 안 집힌 queue 0
- 오늘 CI jsonl 414줄(success 309 · failure 7 · cancelled 11 · skipped 86 · neutral 1). 오전 뒤 새 실패 1 = storeport #1124(묶음 AL · 제품) heavy-mac-cd 07:05Z
- 기본 브랜치: storeport main — `ci-mirror-main` · `docker-smoke` 06:48Z 초록(268분 기다림 끝) · 24시간 안 실패 0 · fork master 04:12Z 초록 · 실서버 e2e 03:11Z 초록(연속 실패 0)
- CI 대기: storeport heavy #1124 shard2 46분째(제한 60분) + #1124 다음 실행 47분 대기 · storeport heavy 러너 iMac 1대(맥북 꺼짐)
- 열린 PR: relay #452 → 이번에 머지 · storeport #1128(M3-1219-FV · 08:36Z) 은 jsonl·tower 어디에도 CI 기록 없음 — check-run API 403 이라 직접 확인 못 함

### 원자료
- state.json 09:41:32Z(신선 0분) · tower v1.70 · claimsDoneToday 41 · claimStartedCount 0 · hubPending 빈칸 · runnerAlerts 8(mbp_runner_offline 1 · claim_blocked 7 — 48시간 창) · ciAlerts 3(long_running 46분 · queue_wait 47분 · ci_stall_queue 노랑) · airJudge ok 0분 · imacJudge online 3분 · todayStats = all.json 그대로

### 대조표
| # | 항목 | 1차 값 | tower 값 | 판정 | 원인 추정 |
|---|---|---|---|---|---|
| 1 | 진행 중 프롬프트 | 0 | pipelinePrompts 0 · started 0 | 일치 | — |
| 2 | 허브별 상태 | 5허브 쉼 | current 없음 · hubPending 빈칸 | 일치 | — |
| 3 | 오늘 완료 | 프롬프트 41 · 리뷰 16 | ✔오늘 41 | 일치 | `countDoneOn` 리뷰 따로(설계) |
| 4 | 막힘 | 48시간 안 7(오늘 3 · 전부 대체됨) | claim_blocked 7 | 일치 | `gh-truth.mjs computeBlockedClaimAlerts` 48h 창 |
| 5 | 안 집힌 큐 | 0 | 빈칸 | 일치 | — |
| 6 | 오늘 CI 잡 | 414 | all.json today 합 = 같은 jsonl | 일치 | — |
| 7 | iMac heartbeat | 3분 · ok | online 3분 | 일치 | — |
| 8 | Air 러너 응답 · 버전 | 0분 · v8.11.16+64f97e5 | ok 0분 · 같음 | 일치 | — |
| 9 | CI 진행/대기 | heavy 진행 1(46분) · 대기 1(47분) | runState 같음 · ciAlerts 3 | 일치 | storeport heavy 러너 1대 |
| 10 | CI 러너 기계별 | iMac 4 online · 맥북 storeport 2 offline | 같음 | 일치 | — |
| 11 | 실서버 e2e | 03:11Z 초록 | ✔ | 일치 | — |
| 12 | 오늘 성공률 | 규칙(취소·건너뜀 제외) mac-heavy 98%대 | 96.2 · 97.2 · 94.7 | **불일치**(머지 전 계산) | relay #452 가 고침 → 이번에 머지 · 러너 self-update 뒤 반영 |
| 13 | storeport #1128 CI | 기록 없음(API 403 · 직접 확인 불가) | 줄·진행 없음 | 일치(둘 다 없음) | 확인 불가 — 다음 실행에서 다시 봄 |
| 14 | tower 버전 | main v1.70 | v1.70 | 일치 | — |

일치 13 / 불일치 1

### 말이 안 되는 조합
- 열린 제품 PR #1128 이 65분째 CI 기록 0 · 대기 0 — 돌고 있는데 안 잡히는지, 아예 안 떴는지 이 실행에서 가릴 수 없음(API 403)

### 자동 수리
- 한 줄: tower 검증 일치 13 / 불일치 1 · 자동 발부 1건 · 자동 머지 1건 · 보고만 2건 · e2e ✓ · Air ✓ · iMac ✓
- 자동 머지 1건: relay **#452**(M1-0101-A/B · 오늘 성공률에서 취소한 잡 제외) squash → `fe7084b` · R0-0102-A 판정 APPROVE · CI 3 초록 · preflight 38 status=0 · 머지 직전 main 과 합친 트리에서 관련 시험 43/43. `ci-history.mjs` 는 러너가 불러 쓰므로 다음 실행에서 runner-status 버전 오름 · selfupdate-blocked 없음 확인
- 자동 발부 1건: **M1-0102-A**(m1 · opus) — R0-0102-A 후속. 시간 초과로 죽은 잡을 GitHub 가 cancelled 로 적어 #452 뒤 성공률에서 빠지는 문제 → 수집 때 timed_out 으로 적기
- 보고만 2건
  1. storeport #1128 CI 기록 없음 — 원인 불명(확인 불가) · 다음 실행에서 다시 봄
  2. storeport heavy 줄 밀림(최고 47분 · 오전 168분보다 나음) — heavy 러너 iMac 1대뿐(맥북 꺼짐) · 기기 문제라 보고만

# tower 검증 · 2027-01-01

## 오전 (04:41Z · 11:41 WIB)

### 1차 출처
- claims 오늘(WIB 00:00~) done 32 = 프롬프트 25(M0 4 · M1 7 · M2 8 · M3 6) + 리뷰 R0 7 · started 0 · blocked 0
- runner-status all.json at 04:41:38Z(신선 0분) · runner v8.11.16+76b533a(어제 #450 머지분 반영 · f932409 → 76b533a) · last_error null · 허브 5개 current null · mem pressure normal
- ci-box heartbeat 04:40:12Z health=ok(5분 간격 정상)
- events/runner-selfupdate-blocked 오늘 0(마지막 12-12) · 열린 alert 이슈 0
- 오늘 CI jsonl 265줄: mac-heavy 79(success 42 · failure 7 · cancelled 25 · skipped 5) · mac-light 151(success 125 · failure 13 · cancelled 10 · skipped 3) · cloud 35(success 2 · skipped 26 · cancelled 6 · neutral 1)
- 실패 20건 전부 storeport 제품 PR(#1040 5 · #1045 · #1049 · #1051~#1054) heavy-mac-pos/cd — 기본 브랜치 실패 0
- 실서버 e2e: fork 02:55Z success(오늘 1회 · 연속 실패 0) · storeport main 마지막 heavy 12-31 15:07Z 초록 · 지금 main run heavy-mac-cd 진행 중
- 오늘 머지(storeport) 12건(#1043 · #1046 · #1053 · #1057~#1065) · 열린 PR: storeport #1066(묶음 AG · CI 중) · fork #373 · relay #451(→ 이번에 머지)

### 원자료
- state.json `_fetchedAt` 04:41:21Z(신선 0분) · tower v1.69 = main · claimsDoneToday 25 · claimStartedCount 0 · hubPending 빈칸 · runnerAlerts 1(mbp_runner_offline) · ciAlerts 0 · airJudge ok 1분 · imacJudge online 1분 · listener 4 · todayStats = all.json 그대로(mac-heavy 53.2 · cloud 5.7)

### 대조표
| # | 항목 | 1차 값 | tower 값 | 판정 | 원인 추정 |
|---|---|---|---|---|---|
| 1 | 진행 중 프롬프트 | 0 | 0 | 일치 | — |
| 2 | 허브별 상태 | 5개 쉼 | hubClaimFallback {} · 큐 0 | 일치 | — |
| 3 | 오늘 완료 | 프롬프트 25 · 리뷰 7 | ✔완료 25 | 일치 | `countDoneOn` 이 리뷰 따로 셈(설계) |
| 4 | 막힘 | 0 | 0 | 일치 | — |
| 5 | 안 집힌 큐 | 0 | 빈칸 | 일치 | — |
| 6 | 오늘 CI 잡 | 265 | todayStats 79+151+35 | 일치 | — |
| 7 | iMac heartbeat | 1분 · ok | online 1분 · listener 4 | 일치 | — |
| 8 | Air 러너 응답 · 버전 | 0분 · v8.11.16+76b533a | ok 1분 · 같음 | 일치 | — |
| 9 | 러너 경보 · CI 진행/대기 | heavy 진행 1 · 대기 2 | runState 같음 · runnerAlerts mbp 1 | 일치 | 맥북 꺼짐 정상 |
| 10 | CI 러너 기계별 | iMac 4 online · 맥북 2 offline | 같음 | 일치 | — |
| 11 | 실서버 e2e | 02:55Z 초록 | ✔ | 일치 | — |
| 12 | mac-heavy 오늘 성공률 | 실패 7 / 판정 49 = 85.7 | 53.2 빨강 | **불일치** | `ci-history.mjs` `successRate` — skipped 는 #451 로 빠지나(→58.3) 돌다 취소된 cancelled 23 이 분모에 남음 · `thresholds.mjs` Kyu 규칙(취소·건너뜀 제외)과 어긋남 |
| 13 | cloud 오늘 성공률 | 실패 0 · success 2 | 5.7 빨강 | **불일치** | 같은 뿌리(skipped 26) · #451 머지로 100 이 되어야 함 — 다음 실행 확인 |
| 14 | tower 버전 | main v1.69 | v1.69 | 일치 | — |

일치 12 / 불일치 2

### 말이 안 되는 조합
- 없음(성공률 빨강은 위 12·13 의 거짓 빨강)

### 자동 수리
- 한 줄: tower 검증 일치 12 / 불일치 2 · 자동 발부 1건 · 자동 머지 1건 · 보고만 0건 · e2e ✓ · Air ✓ · iMac ✓
- 자동 머지 1건
  1. **relay #451**(M1-1231-A) squash → main `64f97e5f` — R0-1231-B APPROVE · CI 3개 초록 · preflight 전 항목 status=0. 러너 import 파일이라 다음 실행에서 runner-status 버전 상승 · selfupdate-blocked 없음 · cloud 성공률 100 확인
- 자동 발부 1건
  1. **M1-0101-A**(m1 · opus) — 대조표 12 · `successRate` 분모에서 cancelled 도 빼 `recomputeSuccessRate`(Kyu 규칙)와 통일 · cancelled 개수 필드 추가. 다음 실행에서 PR 이 있으면 R0 리뷰 발부
- 보고만: 없음(fork #336 방치는 메인 오케 판단 · 어제와 같음)

## 오후 (09:41Z · 16:41 WIB)

### 1차 출처
- claims 오늘(WIB 00:00~) done 74 = 프롬프트 57(M0 9 · M1 16 · M2 21 · M3 11) + 리뷰 R0 17 · started 2(M0-1219-JI 09:17Z · M3-1219-FA 09:18Z) · blocked 1(M3-1219-EU 06:02Z timeout 60m → EV 로 다시 발부 · storeport #1069 로 머지됨 = 해소)
- runner-status all.json at 09:41:54Z(신선 0분) · runner v8.11.16+64f97e5(오전 #451 머지분 반영 · 76b533a → 64f97e5) · last_error null · mem pressure normal(오늘 최고 13.08GB/16)
- ci-box heartbeat 09:41:45Z health=ok(5분 간격) · listener 4 · worker 1(storeport#1085 heavy shard 1)
- events/runner-selfupdate-blocked 오늘 0(마지막 12-12) · 열린 alert 이슈 0
- 오늘 CI jsonl 371줄: mac-heavy 124(success 79 · failure 8 · cancelled 25 · skipped 12) · mac-light 200(166 · 15 · 10 · 9) · cloud 47(6 · 0 · 7 · 32 · neutral 2)
- 실패 23건 전부 storeport 제품 PR(#1040 · #1045 · #1049 · #1051~#1054 · #1067) + fork #374 assertions 1 — 기본 브랜치 실패 0
- 기본 브랜치: storeport main ci 20회 실패 0(마지막 heavy-mac-pos 09:21Z 초록) · fork master CI/Lint/sim-replay 실패 0(마지막 08:13Z) · 실서버 e2e fork 02:55Z case 1 초록(연속 실패 0 · 24h 안)
- 오늘 머지(storeport) 28건(WIB 기준 · #1057~#1082 등) · 열린 PR: relay #452(M1-0101-A) · storeport #1083~#1086(제품) · fork #374(제품)

### 원자료
- state.json `_fetchedAt` 09:41:42Z(신선 0분) · tower v1.70 = main(b3d0d5e) · claimsDoneToday 57 · claimStartedCount 2 · hubPending 빈칸 · runnerAlerts 2(mbp_runner_offline · claim_blocked M3-1219-EU) · ciAlerts 1(heavy 대기 23분 storeport#1085) · airJudge ok 1분 · imacJudge online 6분 · todayStats = all.json 그대로(mac-heavy 71.8 · mac-light 87.8 · cloud 85.7)

### 대조표
| # | 항목 | 1차 값 | tower 값 | 판정 | 원인 추정 |
|---|---|---|---|---|---|
| 1 | 진행 중 프롬프트 | 2(M0-1219-JI · M3-1219-FA · 24분) | pipelinePrompts 2 green | 일치 | — |
| 2 | 허브별 상태 | m0·m3 작업 · m1·m2·r0 쉼 | hubClaimFallback m0·m3 · 큐 0 | 일치 | — |
| 3 | 오늘 완료 | 프롬프트 57 · 리뷰 17 | ✔완료 57 | 일치 | `countDoneOn` 리뷰 따로(설계) |
| 4 | 막힘 | 1(EU · 이미 EV 로 대체·머지) | runnerAlerts claim_blocked 1 | 일치 | 대체 발부 뒤에도 경보가 하루 남음 — 설계상 허용 |
| 5 | 안 집힌 큐 | 0 | 빈칸 | 일치 | — |
| 6 | 오늘 CI 잡 | 371 | 124+200+47 | 일치 | — |
| 7 | iMac heartbeat | 0분 · ok | online 6분 | 일치 | 스냅샷 시점 차(임계 안) |
| 8 | Air 러너 응답 · 버전 | 0분 · v8.11.16+64f97e5 | ok 1분 · 같음 | 일치 | #451 self-update 성공 |
| 9 | CI 진행/대기 | heavy 진행 1 · 대기 1(#1085 23분) | runState 같음 · ciAlerts queue_wait | 일치 | iMac heavy 1대 + 맥북 꺼짐 |
| 10 | CI 러너 기계별 | iMac 4 online · 맥북 2 offline | 같음 | 일치 | 맥북 꺼짐 정상 |
| 11 | 실서버 e2e | 02:55Z 초록 | ✔ | 일치 | — |
| 12 | mac-heavy 오늘 성공률 | Kyu 규칙(취소·건너뜀 제외) 79/87 = 90.8 | 71.8 | **불일치** | main `ci-history.mjs` `hasVerdict` 가 돌다 끊긴 cancelled 23 을 분모에 남김 — 진행 중 relay #452 |
| 13 | mac-light · cloud 오늘 성공률 | 91.7 · 100 | 87.8 · 85.7 | **불일치** | 같은 뿌리 · #452. cloud 는 #451 로 5.7 → 85.7 까지 회복 확인 |
| 14 | tower 버전 | main v1.70 | v1.70 | 일치 | — |

일치 12 / 불일치 2

### 말이 안 되는 조합
- 없음

### 자동 수리
- 한 줄: tower 검증 일치 12 / 불일치 2 · 자동 발부 1건 · 자동 머지 0건 · 보고만 0건 · e2e ✓ · Air ✓ · iMac ✓
- 오전 머지 확인: relay #451 → runner 64f97e5 로 올라감 · selfupdate-blocked 새로 없음 ✓
- 자동 발부 1건
  1. **M1-0101-B**(m1 · opus) — 대조표 12·13 · relay #452 가 기존 시험 `ci-health.test.mjs` H-3(cloud 50 기대)를 새로 빨갛게 함(M1-0101-A 리포트 "결정 필요") → Kyu 규칙대로 50 → 100 · 같은 가지에 이어 커밋 · `runPreflight` 직접 호출 로그. 다음 실행에서 R0 리뷰 발부 → 그다음 머지
- 자동 머지 보류: #452 — R0 리뷰 없음 · 시험 1개 빨강(CI 3개는 초록이지만 scripts 시험은 CI 밖). 빨간 시험을 고치기 전에 리뷰를 보내면 헛리뷰라 R0 발부는 다음 실행으로
- 보고만: 없음

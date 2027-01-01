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

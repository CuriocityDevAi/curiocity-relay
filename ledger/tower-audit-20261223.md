# tower 검증 2026-12-23

## 오전 (11:41 WIB · 예약 작업)

### 1차 출처 요약 (04:41~04:50Z 기준)
- claims(오늘 WIB 00:00~): started 0 · done 0 · blocked 0 · 지금 started 0 · 안 집힌 큐 0
- 48시간 안 blocked(stale-auto 뺀 것) 10 — 전부 12-21 것(M1-1219-CW 22:15Z 가 마지막)
- 🟡 마지막 발부 = 12-22 12:01Z(R0-1219-EQ · 19:01 WIB). 그 뒤 다섯 허브 모두 쉼(runner-status hubs.current 전부 null · 마지막 활동 r0 12:04Z)
- runner-status all.json: at 04:41:28Z(신선) · v8.11.14+6cdab37 · pid 72838 · last_error null · draining false · mem normal(오늘 최고 11.9GB · swap 5.1GB)
- events/runner-selfupdate-blocked-* 오늘 0(마지막 12-12) · 열린 alert 라벨 이슈 0
- iMac ci-box: 04:38:15Z health=ok · listener 4 · 디스크 85GB · postgres alive · swap 1.75GB · heartbeat 5~6분 간격 정상
- 오늘(WIB) 머지: relay #408(이 실행에서 자동 머지) · storeport 0 · fork 0
- 어제 오후 뒤 storeport main 머지: #753(10:12Z) · #752(11:19Z, head 584ba69) — 둘 다 그 때 CI 초록
- 🔴 storeport main: **00:20Z run(main head 584ba69)의 `heavy-mac-cd` 실패**(러너 Youngkyus-MacBook-Pro-M1 · 13.7분). 같은 커밋 11:20Z run 은 iMac 에서 초록. 12-21 17:41Z 에도 맥북 main heavy-mac-cd 실패(20.1분) — 맥북에서 돈 main heavy-mac-cd 최근 3번 중 2번 빨강, iMac · PR 쪽은 초록
- fork master: 새 커밋 없음
- 실서버 e2e: 02:21Z(storeport 584ba69 · fork fecc957) 초록 → 2.3시간 전
- 오늘 CI(UTC 날짜 파일): 17 잡(성공 13 · 건너뜀 3 · 실패 1) · 대기 0 · heavy/light 줄 0

### 원자료
- state.json 04:41:34Z(신선) · tower v1.63(iMac 실행본) · main 은 #408 머지로 v1.64 · claimsDoneToday 0 · claimStartedCount 0 · summaryJobs 10 · runnerAlerts 1(main_ci_failure) · ciAlerts 0 · cloud 0/8

### 대조표
| # | 항목 | 1차 값 | tower 값 | 판정 | 원인 추정 |
|---|---|---|---|---|---|
| 1 | 진행 중 프롬프트 | 0 | 0(hubClaimFallback 빈 것) | 일치 | — |
| 2 | 허브별 상태 | 5 허브 쉼 | 5 허브 쉼(hubPending 빈 것) | 일치 | — |
| 3 | 오늘 완료 | 0 | 0 | 일치 | — |
| 4 | 막힘(48시간) | 10 | **0** | **불일치(어제 #4 그대로)** | `gh-truth.mjs` `claimOriginMs` 번호 날짜 — #408 머지로 고침(main 코드로 직접 돌려 10 확인) · iMac 웹 tower 가 새 코드로 다시 켜져야 반영 |
| 5 | 클라우드 한도 | 0/8 | 0/8 | 일치 | — |
| 6 | 오늘 CI 잡 | 10(`isCountableJob`) | 10 | 일치 | — |
| 7 | 무거운 CI 줄 | 대기 0 | 0 | 일치 | — |
| 8 | iMac heartbeat | 04:38Z · ok | online · listener 4 | 일치 | — |
| 9 | Air 러너 응답 · 버전 | 1분 안 · v8.11.14+6cdab37 | 같음("Air 러너 갱신 11:41 WIB") | 일치 | — |
| 10 | 러너 오류 | last_error null | 러너 경보 없음 | 일치 | — |
| 11 | 오늘 타임라인 | pipeline 오늘 started 0 | 0 | 일치(오늘은 우연히 맞음 · 번호 방식은 #408 로 고침) | — |
| 12 | CI 러너 기계별 | iMac 4 online · 맥북 storeport 2 online | 같음 | 일치 | — |
| 13 | 실서버 e2e | 2.3시간 전 초록 | 경보 없음 | 일치 | — |
| 14 | storeport main CI | 00:21Z heavy-mac-cd 실패(맥북) | 🔴 "main CI 실패 · 584ba69 · **1042분 전**" | 일치(빨강) · 시각만 어긋남 | `tower.mjs` main CI 경보의 `ageText` = 커밋 나이(11:19Z) · 실패 run 은 약 4시간 전 — 설계대로지만 오해 소지 |
| 15 | 다시 돌린 CI 잡 기록 | 누락될 수 있음 | 같음 | 불일치(12-20부터 · 코드 그대로) | `ci-health.mjs` `collectCompletedJobs`(러너 코드) |
| 16 | PR별 CI | 오늘 움직인 PR 없음 | 없음 | 일치 | — |
| 17 | tower 버전 | main v1.64(#408) | v1.63 | 불일치(머지 직후 · 정상 과도기) | iMac ci-watch-web 재시작 전 |

일치 14 / 불일치 3 (#4 · #15 · #17)

### 말이 안 되는 조합
- 주의 칸 "막힘 0" 인데 48시간 안에 60분 상한으로 멈춘 claim 10(#4 · 고친 코드 반영 대기)
- main CI 경보 "1042분 전" 인데 실패한 run 은 4시간 전 · 같은 커밋은 17시간 전엔 초록(#14)

### 자동 수리
- 한 줄: tower 검증 일치 14 / 불일치 3 · 자동 발부 1건 · 자동 머지 1건 · 보고만 3건 · e2e ✓ · Air ✓ · iMac ✓ · storeport main 🔴
- 자동 머지 1건
  - **relay #408**(M1-1222-B · squash bd7e6d8) — R0-1222-A `판정: APPROVE`(head 88ae2c9 그대로) · CI charter · dup-gate · sim-unit 초록 · 바뀐 파일 5개 모두 tower/ci-watch-web/gh-truth/시험(개발 환경 · 러너 자체 아님) · 바탕 뒤 main 에 겹치는 변경 없음. 막힘 경보 · 오늘 타임라인 · 진행 중 수를 번호 날짜가 아니라 실제 시각으로 셈
  - 다음 실행 확인: state.json version 1.64 · 막힘 경보 수가 1차 값과 같은지
- 자동 발부 1건
  - **M0-1223-A**(sonnet) — storeport main 이 맥북 러너의 heavy-mac-cd 에서만 빨강(같은 커밋 iMac 초록 · 이틀 연속). 로그로 원인 판정 → 러너 환경이면 `.github/**` 쪽 수리 · 시험/제품이면 보고만 · 실패 잡 한 번 재실행. m0 started claim 없음 확인 뒤 냄
- 보고만
  1. 🔴 **메인 오케/Kyu: storeport main 빨강 → main-ci-green 규칙 때문에 storeport PR 머지가 막힐 수 있음.** M0-1223-A 결과(재실행 초록이면 풀림)를 볼 것
  2. 🟡 **메인 오케: 12-22 19:01 WIB 뒤로 발부 0 · 다섯 허브가 16시간 넘게 쉼.** 러너 · CI 는 정상이라 일감이 없어서 쉰 것
  3. 🟡 main CI 경보의 "N분 전"이 실패 시각이 아니라 커밋 시각(#14) — 작은 표시 문제라 이번엔 발부 안 함 · `tower-v4.test.mjs` plan.json 시험 빨강 · #15 `ci-health.mjs` 는 어제와 같이 다음 후보

## 오후 (16:41 WIB · 예약 작업)

### 1차 출처 요약 (09:40~09:45Z 기준)
- claims(오늘 WIB): started 1 · done 1(M0-1223-A 04:46→05:08Z) · blocked 0 · 지금 started 0 · 안 집힌 큐 0(이 실행 발부 전)
- 48시간 안 blocked = 1(M1-1219-CW 12-21 22:15Z) — 오전의 10건은 48시간 창에서 빠짐
- 🟡 오늘 발부 1건(M0-1223-A · 이 예약 작업) 뿐. 다섯 허브 모두 쉼(hubs.current 전부 null · m0 마지막 05:08Z · 나머지 12-22 이전)
- runner-status all.json: at 09:42:00Z(신선) · v8.11.14+6cdab37 · pid 72838(오전과 같음) · last_error null · draining false · mem normal(11.9GB · swap 5.07GB)
- events/runner-selfupdate-blocked-* 오늘 0(마지막 12-12) · 열린 alert 라벨 이슈 0
- iMac ci-box: 09:39:56Z · listener 4 · worker 0 · 디스크 85GB · postgres alive · swap 1.74GB · heartbeat 5~6분 간격 정상
- 오늘(WIB) 머지: relay #408(오전 자동 머지) · storeport 0 · fork 0
- 🔴 storeport main = 584ba69 그대로 · heavy-mac-cd 빨강 지속. 04:51Z 경 재실행(맥북)도 빨강 — 원인 = careagent-brain 시험 하나가 기본 5초를 넘김(맥북 5.02~5.06초 · iMac 2.2초). 수정 PR #754(`.github/actions/heavy-steps/action.yml` 한 곳) CI 전부 초록(ci-summary 05:28Z) · **R0 리뷰 없음**
- fork master: 새 커밋 없음 · 실서버 e2e 02:26Z 초록 → 7.3시간 전
- 오늘 CI(`status/ci/2026-12-23.jsonl`): 32 줄(성공 25 · 건너뜀 6 · 실패 1) · countable 18 · 대기 0

### 원자료
- state.json 09:41:55Z(신선) · **tower v1.64(iMac 이 #408 반영해 다시 켜짐)** = main v1.64 · claimsDoneToday 1 · claimStartedCount 0 · summaryJobs 18 · runnerAlerts 2(main_ci_failure · claim_blocked M1-1219-CW) · ciAlerts 0 · cloud 0/8 · todayTimeline m0 1건(M0-1223-A)

### 대조표
| # | 항목 | 1차 값 | tower 값 | 판정 | 원인 추정 |
|---|---|---|---|---|---|
| 1 | 진행 중 프롬프트 | 0 | 0 | 일치 | — |
| 2 | 허브별 상태 | 5 허브 쉼 | 5 허브 쉼 | 일치 | — |
| 3 | 오늘 완료 | 1 | 1 | 일치 | — |
| 4 | 막힘(48시간) | 1 | 1(M1-1219-CW) | **일치(#408 반영 확인)** | — |
| 5 | 클라우드 한도 | 0/8 | 0/8 | 일치 | — |
| 6 | 오늘 CI 잡 | 18 | 18 | 일치 | — |
| 7 | 무거운 CI 줄 | 대기 0 | 0 | 일치 | — |
| 8 | iMac heartbeat | 2분 · ok | online · listener 4 | 일치 | — |
| 9 | Air 러너 응답 · 버전 | 1분 · v8.11.14+6cdab37 | 같음 | 일치 | — |
| 10 | 러너 오류 | null | 경보 없음 | 일치 | — |
| 11 | 오늘 타임라인 | started 1(M0-1223-A) | m0 1 | 일치 | — |
| 12 | CI 러너 기계별 | iMac 4 · 맥북 · mac-light online | 같음 | 일치 | — |
| 13 | 실서버 e2e | 7.3시간 전 초록 | 경보 없음 | 일치 | — |
| 14 | storeport main CI | 빨강(재실행도 빨강 04:51Z) | 🔴 "584ba69 · 1342분 전" | 일치(빨강) · 시각만 어긋남 | `tower.mjs` main CI 경보 `ageText` = 커밋 나이(오전과 같음) |
| 15 | 다시 돌린 CI 잡 기록 | 04:51Z 재실행 실패가 jsonl 에 없음(실사례) | 없음 | **불일치** | `scripts/lib/ci-health.mjs` `collectCompletedJobs` — `seenCompletedRunIds` 키가 run.id 만 · `created>=since` 커서 → **M1-1223-A 발부** |
| 16 | PR별 CI | #754 전부 초록 | summaryPR 1 | 일치 | — |
| 17 | tower 버전 | main v1.64 | v1.64 | 일치(오전 불일치 해소) | — |

일치 16 / 불일치 1 (#15)

### 말이 안 되는 조합
- mac-heavy 오늘 성공률 62.5% 인데 jsonl 실패는 1건 — 재실행 실패가 빠져 있어 실제로는 더 낮다(#15)
- main CI 경보 "1342분 전" 인데 마지막 실패 run 은 약 5시간 전(#14)

### 자동 수리
- 한 줄: tower 검증 일치 16 / 불일치 1 · 자동 발부 2건 · 자동 머지 0건 · 보고만 3건 · e2e ✓ · Air ✓ · iMac ✓ · storeport main 🔴
- 확인(오전 #408 머지 뒤): state.json v1.64 ✓ · 막힘 경보 수 = 1차 값 ✓
- 자동 머지 0건 — storeport #754 는 CI 초록이지만 R0 리뷰가 없어 이번엔 머지 안 함(규칙대로 리뷰 발부 · 다음 실행에서 판정)
- 자동 발부 2건
  - **R0-1223-A**(sonnet) — storeport #754 리뷰. 시험 집합이 그대로인지 · 30초로 늘려 숨기는 버그가 없는지 확인. APPROVE 면 다음 실행에서 자동 머지 → main 초록 회복 기대
  - **M1-1223-A**(opus) — CI 재실행 결과가 relay 기록에서 빠지는 문제(#15) 수리. `ci-health.mjs` 키에 run_attempt 반영 · 시험 추가 · PR 에 preflight 로그
- 보고만
  1. 🔴 **storeport main 빨강 지속 → main-ci-green 규칙으로 storeport PR 머지가 막힘.** #754 가 리뷰·머지되면 풀릴 것(그 뒤 맥북 main run 초록 확인 필요)
  2. 🟡 `light-cloud-fallback` 의 `route-heavy.sh --main-watch` 가 옛 커밋 ef13b6e(12-20)를 최신으로 보고 억지 heavy 실행 — M0-1223-A 가 찾은 별도 문제 · 원인 미검증이라 이번엔 발부 안 함(다음 후보)
  3. 🟡 메인 오케: 오늘 메인 창 발부 0 · 허브 다섯이 거의 하루 쉼. 러너·CI 는 정상

# tower 검증 2026-12-22

## 오전 (11:41 WIB · 예약 작업)

### 1차 출처 요약 (04:41~04:50Z 기준)
- claims(오늘 WIB = 12-21 17:00Z~): done 40(만드는 허브 28 · R0 12) · started 0 · 48시간 안 blocked 18(모두 60분 상한 · 오늘 것 1 = M1-1219-CW 05:15 WIB) · 안 집힌 큐 0
- 🟡 마지막 claim 08:28 WIB(R0-1219-EK done) → **약 3시간 동안 다섯 허브 모두 쉼 · 큐 비었음**. 러너는 정상(아래)이라 발부가 없어서 쉬는 것
- runner-status all.json: at 04:40:51Z(신선) · v8.11.14+6cdab37 · pid 72838 · last_error null · draining false · git ahead/behind 0 · mem normal(오늘 최고 12.8GB)
- events/runner-selfupdate-blocked-* 오늘 0(마지막 12-12) · 열린 alert 라벨 이슈 0(relay · storeport)
- iMac ci-box: 04:40:11Z health=ok · 오늘 heartbeat 112회 · 최대 간격 7.4분 · listener 4 · 디스크 70GB(어제 오후 59GB) · postgres alive · tailscale up
- 오늘(WIB) 머지: storeport 18(#729 · #733~#749) · fork 0 · relay PR 머지 0(직접 커밋만)
- 열린 PR(12-18 이후 움직인 것): relay #407 · #385 · #371 · #355 / storeport #650 · #627 · #626(머지 금지) · #616. 개발 환경만 바꾸는 것 없음
- storeport main: #749(heavy-mac-pos 를 둘로 나눠 iMac · 맥북이 함께) 머지 후 02:40Z 초록 — 두 조각 28분 · 26.8분(전엔 한 잡 52분). 오늘 main 실패 1(18:01Z 맥북 heavy-mac-cd) 뒤로 모두 초록
- fork master: 새 커밋 없음
- 실서버 e2e: 03:26:57Z 초록(storeport 777bdbd · fork fecc957) → 1.3시간 전. nightly-decide 03:20Z(어제보다 2시간 늦음)
- 오늘 CI 실패 5: main 1 · #744 3(재실행 뒤 초록 · 머지) · #748 1(재실행 뒤 머지). 지금 대기 0
- 이 세션은 Actions 기록을 직접 못 읽음 → CI 는 `status/ci/*.jsonl` · runner-status 로 봄

### 원자료
- state.json 04:41:31Z(신선) · tower v1.63 = main v1.63 · claimsDoneToday 28 · runnerAlerts 0 · ciAlerts 0 · claimStartedCount 0 · summaryJobs 134

### 대조표
| # | 항목 | 1차 값 | tower 값 | 판정 | 원인 추정 |
|---|---|---|---|---|---|
| 1 | 진행 중 프롬프트 | 0 | 0 | 일치 | — |
| 2 | 허브별 상태 | 다섯 모두 쉼 | 같음 | 일치 | — |
| 3 | 오늘 완료 | 만드는 허브 28 | 28 | 일치 | 어제 M1-1221-A(v1.62) 효과 유지 |
| 4 | 막힘(48시간) | 18 | **0** | **불일치(새것 · 재현)** | `gh-truth.mjs` `claimOriginMs` 가 번호 날짜(1219 → 12-19 끝)를 가장 이른 후보로 씀 → `computeBlockedClaimAlerts` 가 1219 번호를 전부 "48시간 넘음"으로 숨김. 같은 코드에 relay claims 를 넣어 0 재현 · `at` 만 보면 18. 어제 #3 과 같은 뿌리 |
| 5 | 클라우드 한도 | 8/8(`countQuotaOn` · #744 취소 1 포함) | 8/8 | 일치 | runner-status `cloud_today` 7 은 취소 잡 안 셈(어제와 같은 차이) |
| 6 | 오늘 CI 잡 | 134(476줄에서 마커 · 건너뜀 · 취소 뺌) | 134 | 일치 | — |
| 7 | 무거운 CI 줄 | 대기 0 | 0 | 일치 | 어제 오후 #7(`fetchQueuedForRepo` 가 run 단위)은 코드 그대로 · 지금은 대기가 없어 안 드러남 |
| 8 | iMac heartbeat | 04:40Z · ok | online · 8분 · listener 4 | 일치 | — |
| 9 | Air 러너 응답 · 버전 | 1분 안 · v8.11.14+6cdab37 | ok · 1분 · 같은 버전 | 일치 | — |
| 10 | 러너 오류 | last_error null · git 정상 | 경보 없음 | 일치 | — |
| 11 | 오늘 타임라인 | pipeline 오늘 started 41(m0 12 · m2 11 · m1 6 · r0 12) | 5(m0 1 · m1 1 · m2 1 · m3 2) | **불일치(새것)** | `ci-watch-web/server.mjs` `buildTodayTimeline` 이 `todayMmdd()` 와 번호를 비교. 같은 파일 `countStartedClaims` 도 같은 방식(지금은 started 0이라 우연히 맞음) |
| 12 | CI 러너 기계별 | iMac 4 online · 맥북 storeport 2 online · 맥북 fork 2 꺼짐(정상) | 같음 | 일치 | — |
| 13 | 실서버 e2e | 1.3시간 전 초록 | 경보 없음 | 일치 | — |
| 14 | storeport main CI | 마지막 초록 02:40Z · 그 뒤 실패 0 | 경보 없음 | 일치 | — |
| 15 | 다시 돌린 CI 잡 기록 | 누락될 수 있음 | 같음 | **불일치(12-20부터 · 코드 그대로)** | `ci-health.mjs` `collectCompletedJobs`(러너 코드) |
| 16 | PR별 CI | 도는 PR 없음 | 없음 | 일치 | — |
| 17 | tower 버전 | v1.63 | v1.63 | 일치 | — |

일치 14 / 불일치 3

### 말이 안 되는 조합
- 주의 칸 "막힘 0" 인데 오늘 새벽 M1-1219-CW 가 60분 상한으로 멈춤(#4)
- 타임라인에 r0 가 아예 없는데 R0 리뷰가 오늘 12건 끝남(#11)
- 🟡 v1.63(M3-1219-CJ)부터 맥북 storeport 러너 2대가 "늘 켜져 있어야 하는" 목록에 들어감(`runner-config.json` `always_on_runners.mbp`). 맥북은 들고 다니는 개인 노트북이라 꺼지면 tower 가 빨간 OFF + 경보를 띄움. 지금은 켜져 있어 경보 없음. #749 로 무거운 시험이 맥북 조각을 함께 쓰므로 맥북이 꺼질 때 그 조각이 어디로 가는지는 미검증

### 자동 수리
- 한 줄: tower 검증 일치 14 / 불일치 3 · 자동 발부 1건 · 자동 머지 0건 · 보고만 3건 · e2e ✓ · Air ✓ · iMac ✓
- 자동 발부 1건
  - **M1-1222-B**(opus) — tower 막힘 경보(#4) · 오늘 타임라인 · 진행 중 수(#11)를 번호가 아니라 실제 시각으로. m1 이 쉬고 started claim 이 없음을 본 뒤 냄. 이 문제에 열린 큐 · PR 없음
- 자동 머지 0건: 개발 환경만 바꾸는 열린 PR 없음(열린 relay PR 은 시험 사진 · 설계심 · 문서)
- 보고만
  1. 🟡 **메인 오케: 다섯 허브가 08:28 WIB 부터 쉼 · 큐 0.** 러너 · CI 는 정상
  2. 🟡 **메인 오케/Kyu: 맥북 CI 러너를 "늘 켜짐"으로 둘지.** 맥북이 꺼지면 tower 빨간 경보 + 무거운 시험 한 조각이 기다릴 수 있음(미검증). 설정 판단이라 보고만
  3. 🟡 1월 1일에 빨개질 시험(`apps/careagent-brain/tests/cost.test.ts:438`, 12-21 보고)은 이번에 다시 보지 않음(미검증) · 어제 오후 #7(대기 줄 run 단위) · #15(`ci-health.mjs`)는 다음 후보
- 메인 오케에게: 번호는 그날 날짜로 붙이면 고치기 전에도 tower 숫자가 맞음(어제와 같은 권고)
- 이 파일과 큐 파일은 GitHub 커넥터로 커밋

## 오후 (16:41 WIB · 예약 작업)

### 1차 출처 요약 (09:41~09:45Z 기준)
- claims(오늘 WIB): done 43(만드는 허브 31 · R0 12) · started 1(M1-1219-CY · 09:08Z 시작 · 33분째 · 상한 45분) · 48시간 안 blocked 18(오전과 같음 · 새 멈춤 0) · 안 집힌 큐 0
- 오전 발부 M1-1222-B: 04:46Z 시작 → 04:50Z done · relay PR #408(head 88ae2c9) · CI 3개(charter · dup-gate · sim-unit) 초록 · **R0 리뷰 없음**
- 🟡 쉼: 08:28~11:46 WIB(오전 보고) 뒤 M1-1222-B 하나, 다시 11:50~16:08 WIB 다섯 허브 모두 쉼. 16:08 부터 M1-1219-CY · M0-1219-DD(done) · M2-1219-DA(done)로 재개
- runner-status all.json: at 09:41:03Z(신선) · v8.11.14+6cdab37 · pid 72838 · last_error null · draining false · git ahead/behind 0 · mem normal(오늘 최고 12.8GB · swap 5.2GB)
- events/runner-selfupdate-blocked-* 오늘 0(마지막 12-12) · 열린 alert 라벨 이슈 0(relay · storeport)
- iMac ci-box: 09:36:06Z health=ok · listener 4 · 디스크 68GB · postgres alive · swap 1.8GB
- 오늘(WIB) 머지: storeport 18(오전과 같음 · 오후 새 머지 0) · fork 0 · relay PR 0
- 열린 PR(오늘 움직인 것): relay #408(개발 환경) / storeport #752(M1-1219-CY 진행 중 · 제품) · #753(M2-1219-DA · 제품 · heavy-mac-pos 초록) · #751(M0-1219-DD · 문서)
- storeport main: 마지막 실행 02:40Z 초록 · 그 뒤 main 커밋 없음 → 실패 0
- fork master: 새 커밋 없음
- 실서버 e2e: 03:26:57Z 초록 → 6.3시간 전(다음은 nightly)
- 오늘 CI: 고유 잡 499(성공 339 · 건너뜀 107 · 취소 48 · 실패 5 — 실패는 오전과 같은 5건, 오후 새 실패 0) · 대기 0

### 원자료
- state.json 09:41:31Z(신선) · tower v1.63 = main v1.63(#408 머지 전) · claimsDoneToday 31 · runnerAlerts 0 · ciAlerts 0 · claimStartedCount 0 · summaryJobs 140 · 클라우드 quotaCount 8/8

### 대조표
| # | 항목 | 1차 값 | tower 값 | 판정 | 원인 추정 |
|---|---|---|---|---|---|
| 1 | 진행 중 프롬프트 | M1-1219-CY 1 | 허브 칸 m1 작업 중(hubClaimFallback) | 일치 | — |
| 2 | 허브별 상태 | m1 작업 · 나머지 쉼 | 같음 | 일치 | — |
| 3 | 오늘 완료 | 만드는 허브 31 | 31 | 일치 | — |
| 4 | 막힘(48시간) | 18 | **0** | **불일치(오전 #4 그대로)** | `gh-truth.mjs` `claimOriginMs` 번호 날짜 · **#408 로 고침 · 리뷰 대기** |
| 5 | 클라우드 한도 | 8/8(`countQuotaOn`) | 8/8 | 일치 | — |
| 6 | 오늘 CI 잡 | 140(`isCountableJob`) | 140 | 일치 | — |
| 7 | 무거운 CI 줄 | 대기 0 | 0 | 일치 | — |
| 8 | iMac heartbeat | 09:36Z · ok | online · 7분 · listener 4 | 일치 | — |
| 9 | Air 러너 응답 · 버전 | 1분 안 · v8.11.14+6cdab37 | ok · 0분 · 같은 버전 | 일치 | — |
| 10 | 러너 오류 | last_error null | 경보 없음 | 일치 | — |
| 11 | 오늘 타임라인 | pipeline 오늘 started 45(m0 13 · r0 12 · m2 12 · m1 8) | 6(m0 1 · m1 2 · m2 1 · m3 2 — 그중 5개는 어제 23시대 WIB 것) | **불일치(오전 #11 그대로)** | `server.mjs` `buildTodayTimeline` 번호 비교 · #408 로 고침 · 리뷰 대기 |
| 12 | CI 러너 기계별 | iMac 4 online · 맥북 storeport 2 online · 맥북 fork 2 꺼짐(정상) | 같음 | 일치 | — |
| 13 | 실서버 e2e | 6.3시간 전 초록 | 경보 없음 | 일치 | — |
| 14 | storeport main CI | 마지막 02:40Z 초록 · 실패 0 | 경보 없음 | 일치 | — |
| 15 | 다시 돌린 CI 잡 기록 | 누락될 수 있음 | 같음 | **불일치(12-20부터 · 코드 그대로)** | `ci-health.mjs` `collectCompletedJobs`(러너 코드) |
| 16 | PR별 CI | #752 heavy-mac-cd 도는 중 · #753 heavy-mac-pos 초록 | 같음(light 칸 #752) | 일치 | — |
| 17 | tower 버전 | main v1.63 | v1.63 | 일치 | — |
| 18 | 진행 중 수 | started 1(M1-1219-CY) | claimStartedCount **0** | **불일치(새로 드러남 · 오전 예고)** | `server.mjs` `countStartedClaims` 번호 1219 ≠ 오늘 1222 · #408 로 고침 · 리뷰 대기 |

일치 14 / 불일치 4

### 말이 안 되는 조합
- m1 허브 칸은 "작업 중"인데 진행 중 수는 0(#18) · 타임라인엔 어제 밤 1222-A 묶음 5개만(#11)
- 주의 칸 "막힘 0" 인데 48시간 안에 60분 상한으로 멈춘 claim 18(#4)

### 자동 수리
- 한 줄: tower 검증 일치 14 / 불일치 4 · 자동 발부 1건 · 자동 머지 0건 · 보고만 3건 · e2e ✓ · Air ✓ · iMac ✓
- 자동 발부 1건
  - **R0-1222-A**(sonnet) — relay #408 리뷰. #408 은 개발 환경만(scripts/tower · gh-truth · ci-watch-web · 시험) · CI 초록이지만 R0 판정이 없어 머지 못 함. r0 쉬고 started claim 없음 확인 뒤 냄. 다음 검증에서 APPROVE + 초록이면 squash 머지
- 자동 머지 0건: #408 R0 리뷰 없음(위). 다른 개발 환경 PR 없음
- 보고만
  1. 🟡 **메인 오케: 11:50~16:08 WIB 다섯 허브가 또 쉼.** 러너 · CI 는 정상이라 발부가 없어서 쉰 것
  2. 🟡 **메인 오케/Kyu: 맥북 CI 러너 "늘 켜짐" 설정(오전 #2) 그대로.** 지금은 맥북이 켜져 있어 경보 없음
  3. 🟡 `tower-v4.test.mjs` plan.json 초기값 시험이 main 에서도 빨강(M1-1222-B 리포트 · plan.json `changes[].kind` 허용 밖 값 · `held[21].req_ids` 빠짐). plan.json 은 메인 오케가 쓰는 원장이라 자동 수리 대상에서 뺌 · #15(`ci-health.mjs`) · 1월 1일에 빨개질 시험(`apps/careagent-brain/tests/cost.test.ts:438`, 제품 코드)은 다음 후보 · 미검증

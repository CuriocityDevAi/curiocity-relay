# tower 검증 2026-12-25

## 오전 (11:41 WIB · 예약 작업)

### 1차 출처 요약 (04:41~04:50Z 기준)
- relay main claims(오늘 = 12-24 17:00Z 이후): done 88(m0 24 · m1 16 · m2 23 · r0 25) · started 1(M2-1219-EK · 04:24Z) → 조사 중 2건 더 시작(R0-1219-GB 04:42Z · M1-1219-DZ 04:43Z) · blocked 1(R0-1219-FC · 18:19Z timeout 60m)
- 48시간 안 blocked claim 10건 — 그중 M1-1211-E · M2-1211-D 는 12-24 맥북 옛 러너(v8.11.7) orphan 정리분(원 시각 12-11)
- iMac `status/ci-box/imac.json` 04:38:15Z · heartbeat 커밋 04:38:20Z(3분) · health ok · listener 4 · worker 0 · 디스크 88GB · tailscale up
- runner-status `all.json` 04:41:28Z(신선) · pid 72838 · **runner v8.11.14+6cdab37** · last_error null · git ahead 0 / behind 0 · mem 사용 7.3/16GB(오늘 최고 14.1) · swap 8.9GB
- events/runner-selfupdate-blocked-* 오늘 0건 · 열린 alert 이슈 0건
- 실서버 e2e: fork `e2e-cd-pos` case 1(실서버) 02:42Z success(storeport 80dbc5fb · fork fecc9570)
- storeport main: 12-24 17:04Z heavy-mac-cd 빨강(#765 커밋) → 그 뒤 main run 들 초록 → **03:27Z heavy-mac-cd 빨강(#783 머지 커밋 81469abe)** → 최신 #784(fd78e302 · 04:08Z) run 은 heavy 잡이 changes-filter 로 skipped
- 오늘 머지 PR 27건(relay 6 · storeport 21 · 전부 제품·설계심) · 개발 환경 열린 PR: relay #415(러너 · R0-1219-FB) · fork #336(12-03 · CI 빨강 · 방치)

### 원자료
- state.json 04:41:08Z(신선 · 0분) · tower v1.64 = main `CI_WATCH_VERSION` 1.64 · claimsDoneToday 63 · claimStartedCount 1 · summaryJobs 197 · summaryPR 21 · runnerAlerts 8(전부 claim_blocked) · ciAlerts 0 · cloud 1/8

### 대조표
| # | 항목 | 1차 값 | tower 값 | 판정 | 원인 추정 |
|---|---|---|---|---|---|
| 1 | 진행 중 프롬프트 | 1(04:41Z) · 이후 3 | 1 | 일치 | 스냅샷 뒤 2건 시작(시점 차) |
| 2 | 허브별 상태 | m2 작업 · 나머지 쉼(04:41Z) | 같음 | 일치 | — |
| 3 | 오늘 완료 | 프롬프트 63 + 리뷰 25 | 63 | 일치 | 리뷰 따로 셈(설계) |
| 4 | 막힘(48시간) | 원 시각 기준 8 | 8 | 일치 | `computeBlockedClaimAlerts` 가 elapsed 로 원 시각 계산 → 12-11 orphan 2건 숨김(설계) |
| 5 | 클라우드 한도 | 1 | 1/8 | 일치 | — |
| 6 | 오늘 CI 잡 | 재계산 안 함 | 197 | 미검증 | — |
| 7 | 무거운 CI 줄 | Air 04:39:46Z: #782 shard(1) 맥북에서 진행 2분 | runState: 진행 0 · 대기 1(#782) / busyJobMap: 맥북 진행 | 보류 | 시점 차 82초 · 아래 "말이 안 되는 조합" |
| 8 | iMac heartbeat | 3분 · listener 4 | online · 3분 · 4 | 일치 | — |
| 9 | Air 러너 응답 · 버전 | 0분 · v8.11.14+6cdab37 | 1분 · 같음 | 일치 | — |
| 10 | 러너 오류 | null | 경보 없음 | 일치 | — |
| 11 | 오늘 타임라인 | done m0 24 · m1 16 · m2 23 · r0 25 | 23 · 15 · 23 · 25 | 일치 | 자정 전에 시작한 작업은 빼고 그림(설계 추정) |
| 12 | CI 러너 기계별 | iMac 4 online · 맥북 4 online | 같음 | 일치 | — |
| 13 | 실서버 e2e | 오늘 02:42Z 초록 | 경보 없음 | 일치 | — |
| 14 | storeport main CI | #783 커밋 heavy-mac-cd 빨강 · 최신 #784 은 heavy skipped | 경보 없음 | 일치(설계) | `fetchMainCiStatusForRepo` 가 최신 커밋 run 만 봄 · 12-24 #14 와 같은 구멍 |
| 15 | **러너 코드 = main?** | Air 러너는 12-17 코드(6cdab37) · main scripts/ 는 그 뒤 75커밋(#359 · #411 포함) | 버전만 보여 주고 경보 없음 | **불일치** | `scripts/lib/self-update.mjs` `detectUpdate`(67~102행)가 러너 본체 `hub-runner-v8.11.mjs` 바이트만 비교 → `scripts/lib/**` 만 바뀐 머지는 영영 안 들어감. 12-24 자동 머지한 #411(ci-health)도 아직 효과 없음 |
| 16 | claim push 경보 | all.json `claim_push_alert` = 12-24 14:05Z M2-1219-DI(그 claim 은 이미 blocked 로 올라감) · 지우는 코드 없음 | 표시 안 함 | **불일치** | `scripts/watch/*` · `tower.mjs` 에 `claim_push_alert` 처리 없음 · `~/.hub-runner/claim-push-failed.json` 을 지우는 곳 없음 |
| 17 | tower 버전 | main v1.64 | v1.64 | 일치 | — |
| 18 | 원자료 신선도 | state.json 0분 | — | 일치 | iMac ci-watch-web 정상 |

일치 14 / 불일치 2 (미검증 1 · 보류 1)

### 말이 안 되는 조합
- tower 한 스냅샷 안에서 `runState.heavy` 는 "진행 0 · 대기 1(#782)" 인데 `busyJobMap` 은 "맥북이 #782 heavy-mac-pos-shard (1) 2분째", `ghRunners` 는 맥북 busy=false. 앞 둘은 Air 04:39:46Z 자료, 뒤는 GitHub 04:41:04Z 자료라 시점 차일 수 있음 → 다음 실행에서 같은 모양이면 M1 진단

### 자동 수리
- 한 줄: tower 검증 일치 14 / 불일치 2 · 자동 발부 0건 · 자동 머지 0건 · 보고만 5건 · e2e ✓ · Air ✓ · iMac ✓
- 자동 발부 0건 — 고칠 대상 허브가 모두 진행 중: m1 = M1-1219-DZ started(04:43Z) · r0 = R0-1219-GB started(04:42Z). 규칙(한 허브 = 진행 중 1개)대로 다음 실행으로 미룸
  - 다음 실행 후보 ① m1(opus): 자기 갱신이 `scripts/lib/**` · 러너가 불러 쓰는 파일 변경도 감지(#15) + `claim_push_alert` 표시·정리(#16)
  - 다음 실행 후보 ② r0: relay #415 리뷰(러너 본체 변경 · 리뷰 없음 · 체크 3개 success · 본문 preflight 37/37 exit 0)
- 자동 머지 0건 — R0 APPROVE + CI 초록인 개발 환경 PR 없음(#415 리뷰 없음 · fork #336 CI 빨강)
- 보고만
  1. 🔴 Air 러너가 12-17 코드로 8일째 돔 → 12-24 #411 "다시 실행한 CI 잡 기록" 효과 없음(#15). #415 가 머지되면 본체가 바뀌어 자기 갱신으로 75커밋이 한꺼번에 들어감 — 그래서 #415 리뷰는 그 점까지 볼 것
  2. 🟡 storeport main heavy-mac-cd 빨강(#783 머지 커밋 · 03:27Z) · 최신 커밋은 heavy 를 안 돌려 main 의 POS·손님 화면 시험 상태가 가려짐 — 제품 시험이라 메인 오케 몫
  3. 🟡 Air `claim_push_alert` 가 어제 것 그대로 남고 tower 에 안 보임(#16)
  4. 🟡 relay #415 리뷰 대기(r0 비면 다음 실행 발부)
  5. 🟡 fork #336(heavy iMac 우선 배차 · 12-03) CI 빨강 그대로 3주 방치 — 지금 배차 구조와 맞는지 메인 오케 판단

## 오후 (16:41 WIB · 예약 작업)

### 1차 출처 요약 (09:41~09:50Z 기준)
- claims(오늘 = 12-24 17:00Z 이후): done 프롬프트 85(m0 29 · m1 27 · m2 29) + 리뷰 32(r0) · 09:41:44Z 에 M1-1219-EK done 1건 더 · started 4(M0-1219-EP 09:36Z · M1-1219-EK 09:36Z · M2-1219-EQ 09:16Z · R0-1219-GJ 09:16Z) · 오늘 blocked 3(R0-1219-FC 18:19Z · M0-1219-EN 08:41Z · R0-1219-GH 09:00Z · 셋 다 timeout 60m) · 안 집힌 큐 1(M2-1219-ER · m2 진행 중이라 대기)
- iMac `status/ci-box/imac.json` 09:37:00Z · heartbeat 커밋 09:37:10Z(4분) · listener 4 · worker 2(#790 heavy-mac-pos-shard(1) · heavy-mac-cd) · 디스크 85GB · 스로틀 없음
- runner-status `all.json` 09:41:20Z(신선) · pid 72838 · runner v8.11.14+6cdab37 · last_error null · git ahead 0 / behind 0 · mem 9.1/16GB(오늘 최고 14.1) · swap 9.3GB · `claim_push_alert` 여전히 M2-1219-DI(12-24 14:05Z)
- events/runner-selfupdate-blocked-* 오늘 0건 · 열린 alert 이슈 0건
- 실서버 e2e: fork e2e-cd-pos case 1 02:42Z success(오늘 1회 · 다음은 야간 판정)
- storeport main: heavy-mac-cd 03:27Z 빨강 뒤 **06:23Z · 08:10Z 초록 회복** · 그 뒤 main 실패 0(07:59Z 는 취소)
- 개발 환경 열린 PR: relay #415(R0-1219-FB · 러너 본체 · 리뷰 0 · 헌장 검사 코멘트만) · fork #336(12-03 · CI 빨강 · 방치) · 나머지 열린 PR 은 제품·설계심

### 원자료
- state.json 09:41:16Z(신선 · 0분) · tower v1.64 = main `CI_WATCH_VERSION` 1.64 · claimsDoneToday 85 · claimStartedCount 4 · summaryJobs 259 · summaryPR 27 · runnerAlerts 11(mbp_runner_offline 1 + claim_blocked 10) · ciAlerts 0 · cloud 2/8

### 대조표
| # | 항목 | 1차 값 | tower 값 | 판정 | 원인 추정 |
|---|---|---|---|---|---|
| 1 | 진행 중 프롬프트 | 4 | 4 | 일치 | — |
| 2 | 허브별 상태 | m0 EP · m1 EK · m2 EQ · r0 GJ · m3 쉼 | 같음 | 일치 | — |
| 3 | 오늘 완료 | 프롬프트 85 + 리뷰 32 | 85 | 일치 | 리뷰 따로 셈(설계) |
| 4 | 막힘(48시간) | 원 시각 기준 10(오전 8 + EN · GH) | 10 | 일치 | — |
| 5 | 안 집힌 큐 | m2 ER 1건 | m2 ER 5분 | 일치 | — |
| 6 | 클라우드 한도 | heavy-cloud 실행 2 | 2/8 | 일치 | 러너 `ci.data.cloud_today` = heavy-cloud 만 셈 · light-cloud-fallback 2건은 안 셈(설계 추정) |
| 7 | 오늘 CI 잡 | 재계산 안 함 | 259 | 미검증 | — |
| 8 | 무거운 CI 줄 | iMac: #790 shard(1) heavy · heavy-mac-cd light 상자 | runState 진행 #790 · busyJobMap 같은 둘 | 일치 | 오전 "말이 안 되는 조합" 재현 안 됨 → 시점 차로 종결 |
| 9 | 바쁜 잡 프롬프트 | #790 가지 M2-1219-EO · 마지막 커밋 M2-1219-EQ | busyJobMap EQ · runState EO | 일치(설계) | `fetchBusyPromptId`(tower.mjs 346행) 가 마지막 커밋 ID 우선 |
| 10 | iMac heartbeat | 4분 · listener 4 | online · 4분 · 4 | 일치 | — |
| 11 | Air 러너 응답 · 버전 | 0분 · v8.11.14+6cdab37 | 1분 · 같음 | 일치 | — |
| 12 | 러너 오류 | null | 경보 없음 | 일치 | — |
| 13 | CI 러너 기계별 | iMac 4 online · 맥북 2 offline(개인 노트북) | 같음 + mbp_runner_offline 경보 | 일치 | — |
| 14 | 실서버 e2e | 02:42Z 초록 | 경보 없음 | 일치 | — |
| 15 | storeport main CI | 08:10Z heavy-mac-cd 초록 | 경보 없음 | 일치 | — |
| 16 | **러너 코드 = main?** | Air 러너 12-17 코드 · main scripts/ 그 뒤 78커밋 | 버전만 · 경보 없음 | **불일치** | `scripts/lib/self-update.mjs` `detectUpdate`(67~102행) 본체 바이트만 비교 · 발부 M1-1225-A |
| 17 | claim push 경보 | M2-1219-DI(12-24 14:05Z) 하루째 남음 | 표시 안 함 | **불일치** | 정리 코드·tower 표시 없음 · M1-1225-A 에 묶음 |
| 18 | tower 버전 | main v1.64 | v1.64 | 일치 | — |
| 19 | 원자료 신선도 | state.json 0분 | — | 일치 | iMac ci-watch-web 정상 |

일치 16 / 불일치 2 (미검증 1)

### 말이 안 되는 조합
- 없음(오전의 heavy 줄 모양은 이번 스냅샷에서 runState · busyJobMap · imac.json 셋이 맞음)

### 자동 수리
- 한 줄: tower 검증 일치 16 / 불일치 2 · 자동 발부 1건 · 자동 머지 0건 · 보고만 4건 · e2e ✓ · Air ✓ · iMac ✓
- 자동 발부 1건
  - **M1-1225-A**(opus) — 러너가 `scripts/lib/**` 변경도 감지해 갈아타게(#16) + 남는 claim push 경보 정리·tower 표시(#17). 머지되면 옛 러너도 갈아타도록 `v8.11.15` 로 올림 → 그동안 밀린 78커밋(#411 포함)이 한꺼번에 들어가므로 PR 에 preflight status=0 로그 필수
- r0 는 R0-1219-GJ(제품 · 09:16Z) 진행 중이라 #415 리뷰는 이번에도 발부 안 함(한 허브 = 진행 중 1개) → 다음 실행 후보
- 자동 머지 0건 — R0 APPROVE + CI 초록인 개발 환경 PR 없음(#415 리뷰 0 · fork #336 빨강)
- 보고만
  1. 🔴 Air 러너가 12-17 코드로 8일째(#16) — M1-1225-A 머지 뒤 다음 실행에서 all.json 버전 · selfupdate-blocked 확인
  2. 🟡 relay #415(러너 본체) 리뷰 대기 하루째 · M1-1225-A 와 같은 파일 → 머지 순서 주의
  3. 🟡 오늘 60분 상한 timeout 3건(R0-1219-FC · M0-1219-EN · R0-1219-GH · 전부 상담봇·리뷰 일감) — 일감 크기 문제로 보임 · 메인 오케 몫
  4. 🟡 fork #336(12-03) CI 빨강 3주 방치 — 닫을지 메인 오케 판단

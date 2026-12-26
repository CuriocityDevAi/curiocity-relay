# tower 검증 2026-12-26

## 오전 (11:41 WIB · 예약 작업)

### 1차 출처 요약 (04:41~04:50Z 기준)
- relay main claims(오늘 = 12-25 17:00Z 이후): done 프롬프트 47(m0 12 · m1 20 · m2 15) + 리뷰 24(r0) · started 3(M0-1219-FM · M1-1219-FY · M2-1219-FU · 셋 다 04:19Z · 조사 중 각각 storeport PR #850 · #852 · #851 올림) · 오늘 blocked 4(M2-1219-FC 17:06Z · M2-1219-FI 19:18Z · M0-1219-FE 20:17Z · M1-1219-FK 20:18Z · 전부 timeout 60m) · m3 12-21 뒤로 쉼 · 안 집힌 큐 0
- 48시간 안 blocked claim 25 — 그중 M1-1211-E · M2-1211-D 는 12-24 13:37Z 맥북 옛 러너(v8.11.7) orphan 정리가 done → blocked 로 덮어쓴 것(원 시각 12-11 · 12-25 오전에 이미 기록)
- iMac `status/ci-box/imac.json` 04:40:15Z · heartbeat 커밋 04:40:42Z(4분) · health ok · listener 4 · worker 1(storeport #846 heavy-mac-pos-shard (2) · 04:18Z~) · 디스크 75GB · 스로틀 없음 · tailscale up
- runner-status `all.json` 04:41:57Z(신선) · pid 72838 · **runner v8.11.14+6cdab37(12-17 코드 · 9일째)** · last_error null · git ahead 0 / behind 0 · mem 12.0/16GB(오늘 최고 13.6) · swap 7.9GB · `claim_push_alert` 여전히 M2-1219-DI(12-24 14:05Z)
- events/runner-selfupdate-blocked-* 오늘 0건 · 열린 alert 이슈 0건
- 실서버 e2e: fork `e2e-cd-pos` case 1(실서버) 02:26Z success(storeport 1d4593df · fork fecc9570) · 어제 02:42Z 도 초록
- storeport main(PR 없는 run): 03:12Z · 04:08Z · 04:09Z heavy 초록 · 04:18Z heavy-mac-cd 초록 · 오늘 main 빨강 0
- CI 기록(status/ci/2026-12-26.jsonl 545줄): 오늘 heavy-cloud 한도 8/8 다 씀(countQuotaOn 8) · heavy-cloud 5건 중 4건이 30~35분 돌고 cancelled · mac-heavy cancelled 44 / success 34
- 개발 환경 열린 PR: relay #425(M1-1225-A · 러너 본체 · CI 3/3 초록 · **R0 리뷰 0**) · relay #415(R0-1219-FB · 러너 본체 · CI 3/3 초록 · **12-24 17:34Z R0 `판정: APPROVE`** · 본문 "🔴 바로 머지하지 말 것 — Kyu 가 깬 뒤") · fork #336(12-03 · 방치) · 나머지 열린 PR 은 제품·설계심

### 원자료
- state.json 04:41:30Z(신선 · 0분) · tower v1.64 = main `CI_WATCH_VERSION` 1.64 · claimsDoneToday 47 · claimStartedCount 3 · summaryJobs 176 · summaryPR 22 · runnerAlerts 24(mbp_runner_offline 1 + claim_blocked 23) · ciAlerts 2(heavy 대기 61분 #846 · CI 줄 밀림 58분) · 주의 26 · cloud 8/8

### 대조표
| # | 항목 | 1차 값 | tower 값 | 판정 | 원인 추정 |
|---|---|---|---|---|---|
| 1 | 진행 중 프롬프트 | 3(FM · FY · FU) | 3 | 일치 | — |
| 2 | 허브별 상태 | m0 FM · m1 FY · m2 FU · m3 쉼 · r0 쉼 | 같음 | 일치 | — |
| 3 | 오늘 완료 | 프롬프트 47 + 리뷰 24 | 47 | 일치 | 리뷰 따로 셈(설계) |
| 4 | 막힘(48시간) | 25(orphan 2 포함) | 23 | 일치(설계) | orphan 정리분 2건(원 시각 12-11)은 실제 시각 기준이라 빠짐 · v1.64 규칙대로 |
| 5 | 안 집힌 큐 | 0 | 0 | 일치 | — |
| 6 | 클라우드 한도 | countQuotaOn 8 | 8/8 | 일치 | — |
| 7 | 오늘 CI 잡 | isCountableJob 직접 계산 176(heavy 38 · light 124 · cloud 14) | 176 | 일치 | 처음으로 재계산함 |
| 8 | 무거운 CI 줄 | iMac heavy = #846 shard(2) · 줄에 #846 다른 잡 61분 | runState 진행 #846 · 대기 #846 61분 | 일치 | — |
| 9 | iMac heartbeat | 4분 · listener 4 | online · 1분 · 4 | 일치 | — |
| 10 | Air 러너 응답 · 버전 | 0분 · v8.11.14+6cdab37 | 1분 · 같음 | 일치 | — |
| 11 | 러너 오류 | null | 경보 없음 | 일치 | — |
| 12 | CI 러너 기계별 | iMac 4 online · 맥북 2 offline | 같음 + mbp_runner_offline 경보 | 일치 | — |
| 13 | 실서버 e2e | 02:26Z 초록 | 경보 없음 | 일치 | — |
| 14 | storeport main CI | 04:18Z heavy-mac-cd 초록 | 경보 없음 | 일치 | — |
| 15 | tower 버전 | main v1.64 | v1.64 | 일치 | — |
| 16 | **러너 코드 = main?** | Air 러너 12-17 코드 · 고침 #425 리뷰 대기 하루째 | 버전만 · 경보 없음 | **불일치** | `scripts/lib/self-update.mjs` `detectUpdate` 본체 바이트만 비교 · 고침 = #425 · R0-1226-A 발부 |
| 17 | claim push 경보 | M2-1219-DI(12-24 14:05Z) 이틀째 | 표시 안 함 | **불일치** | 정리 코드·tower 표시 없음 · #425 에 들어 있음 |
| 18 | 원자료 신선도 | state.json 0분 | — | 일치 | iMac ci-watch-web 정상 |

일치 16 / 불일치 2 (원인 같음 · #425 하나로 풀림)

### 말이 안 되는 조합
- 없음
- 참고: 12-25 오전·오후 기록의 "#415 리뷰 0" 은 틀렸다 — 12-24 17:34Z 에 R0 COMMENT 리뷰 `판정: APPROVE`(blocker 0 · nit 2)가 있었다(PR 코멘트가 아니라 리뷰 칸이라 놓침)

### 자동 수리
- 한 줄: tower 검증 일치 16 / 불일치 2 · 자동 발부 1건 · 자동 머지 0건 · 보고만 4건 · e2e ✓ · Air ✓ · iMac ✓
- 자동 발부 1건
  - **R0-1226-A**(opus · 리뷰) — relay #425(M1-1225-A) 첫 판정. 러너가 lib 변경을 받게 하는 수리라 재기동 반복 · 러너 멈춤 위험 · preflight · #415 와의 머지 순서를 본다. 승인 + CI 초록이면 다음 실행에서 자동 머지
- 자동 머지 0건
  - #425: R0 리뷰 없음 → R0-1226-A 뒤로
  - #415: R0 APPROVE + CI 3/3 초록 + 본문 preflight 37/37 exit 0 으로 조건은 맞지만, PR 본문이 "Kyu 가 깬 뒤 머지"를 못 박았고 머지하면 Air 러너가 스스로 다시 뜨며 리뷰 nit 1(기기 이름이 바뀌어 읽히면 다섯 허브 모두 5분 보류)이 있어 보고만. #425 와 같은 버전 줄이라 순서도 R0-1226-A 판정 뒤에 정하는 게 맞다
- 보고만
  1. 🔴 Air 러너가 12-17 코드로 9일째(#16) — #425 머지 뒤 다음 실행에서 all.json 버전 v8.11.15 · selfupdate-blocked 확인
  2. 🟡 relay #415 — 머지 여부 Kyu 한마디 필요(위 이유)
  3. 🟡 오늘 heavy-cloud 한도 8/8 이른 시각에 다 씀 · 그중 4건이 30~35분 돌다 cancelled(새 push 로 밀린 것으로 보임 · 원인 확정 안 됨) · 그 뒤 heavy 는 iMac 한 대뿐이라 #846 61분 대기 — 묶음 PR 에 push 가 잦은 운영 문제로 보여 메인 오케 몫
  4. 🟡 밤사이 60분 상한 timeout 4건(M2-1219-FC · FI · M0-1219-FE · M1-1219-FK) — 일감 크기 문제 · 메인 오케 몫

### 후속 (Kyu "머지해줘" · 12:00 WIB 전후)
- relay #415 squash 머지 → main `fb0e654`(Kyu 지시 · R0 APPROVE · CI 3/3 · preflight 37/37). Air 러너 v8.11.15 자기 갱신 대기 — 다음 실행에서 all.json 버전 · events/runner-selfupdate-blocked 확인
- R0-1226-A 착지(04:51Z): #425 APPROVE · blocker 0 · 권장 순서는 #425 먼저였으나 #415 가 먼저 들어가 #425 가 버전 줄 충돌 → **M1-1226-A**(opus) 발부: #425 를 main 위로 올리고 v8.11.16. 다음 실행에서 R0 승인 유지 + CI 초록이면 자동 머지(로직 변경 없으면 재리뷰 생략 가능 여부는 그때 diff 로 판단)

## 오후 (16:41 WIB · 예약 작업)

### 1차 출처 요약 (09:41~09:45Z 기준)
- relay main claims(오늘 = 12-25 17:00Z 이후): done 프롬프트 70(m0 19 · m1 29 · m2 22) + 리뷰 33(r0) · started 0 · 오늘 blocked 4(오전과 같음 · 새 막힘 0) · 48시간 blocked 25 · 안 집힌 큐 0 · M1-1226-A done 05:07Z(#425 rebase · v8.11.16)
- iMac `status/ci-box/imac.json` 09:39:28Z · heartbeat 커밋 09:40:11Z(2분) · health ok · listener 4 · worker 1(storeport main push `heavy-mac-pos-shard (1)` · 09:28Z~) · 디스크 72GB · 스로틀 없음
- runner-status `all.json` 09:43:53Z(신선) · pid 54403 · **runner v8.11.15+fb0e654**(#415 자기 갱신 성공 · 오전 v8.11.14 에서 올라감) · last_error null · 허브 5개 모두 비어 있음 · mem 13.3/16GB · swap 7.3GB
- events/runner-selfupdate-blocked-* 오늘 0건 · 열린 alert 이슈 0건
- 실서버 e2e: fork `e2e-cd-pos` case 1 02:26Z success(오늘 1회 · 다음은 밤 nightly)
- storeport main: 마지막 heavy-mac-pos 초록 06:34Z · heavy-mac-cd 초록 · 08:55Z main push run 이 iMac heavy 1대에서 돌고 있음(shard 1 진행 · 나머지 대기 43분) · 24시간 실패 공백 없음
- CI 기록 626줄 · `isCountableJob` 직접 계산 202(mac-heavy 52 · mac-light 136 · cloud 14)
- 개발 환경 열린 PR: relay #425 → **이번 실행에서 머지**(아래) · fork #336(12-03 방치 · 그대로)

### 원자료
- state.json 09:41:42Z(신선 · 0분) · tower v1.64(main 은 #425 머지로 v1.65 — iMac ci-watch-web 이 다음 갱신 때 따라오는지 다음 실행에서 확인) · claimsDoneToday 70 · claimStartedCount 0 · summaryJobs 202 · runnerAlerts 24(mbp_runner_offline 1 + claim_blocked 23) · ciAlerts 2(heavy 대기 43분 storeport main · CI 줄 밀림 "러너는 도는 중")

### 대조표
| # | 항목 | 1차 값 | tower 값 | 판정 | 원인 추정 |
|---|---|---|---|---|---|
| 1 | 진행 중 프롬프트 | 0 | 0 | 일치 | — |
| 2 | 허브별 상태 | 5개 모두 비어 있음 | 같음 | 일치 | — |
| 3 | 오늘 완료 | 프롬프트 70 + 리뷰 33 | 70 | 일치 | 리뷰 따로 셈(설계) |
| 4 | 막힘(48시간) | 25(orphan 2 포함) | 23 | 일치(설계) | 오전과 같음 |
| 5 | 안 집힌 큐 | 0 | 0 | 일치 | — |
| 6 | 클라우드 | 오늘 heavy-cloud 한도 소진(오전) | cloud 3/8 · quota 8/8 | 일치 | 두 숫자 뜻이 다름(실행 수 vs 한도 계산) |
| 7 | 오늘 CI 잡 | 202 | 202 | 일치 | — |
| 8 | 무거운 CI 줄 | iMac heavy = main shard(1) 09:28Z~ · 대기 43분 | 진행 1(main · 13분) · 대기 1(43분) | 일치 | — |
| 9 | iMac heartbeat | 2분 · listener 4 | online · 2분 · 4 | 일치 | — |
| 10 | Air 러너 응답 · 버전 | 0분 · v8.11.15+fb0e654 | 0분 · 같음 | 일치 | — |
| 11 | 러너 오류 | null | 경보 없음 | 일치 | — |
| 12 | CI 러너 기계별 | iMac 4 online · 맥북 2 offline | 같음 + mbp_runner_offline | 일치 | 맥북은 개인 노트북(설계상 꺼짐 허용) |
| 13 | 실서버 e2e | 02:26Z 초록 | 경보 없음 | 일치 | — |
| 14 | storeport main CI | 06:34Z 초록 · 지금 도는 중 | 경보 없음 | 일치 | — |
| 15 | tower 버전 | main v1.65(16:43 WIB 머지) | v1.64 | 일치(시차) | 머지 2분 전 스냅샷 |
| 16 | 러너 코드 = main? | 오전 🔴 → #415 로 v8.11.15 · #425 머지로 v8.11.16 대기 | v8.11.15 | 일치 | 다음 실행에서 v8.11.16 확인 |
| 17 | claim push 경보(M2-1219-DI) | 경보 파일 남아 있음 | 표시 안 함 | 불일치(해결 중) | #425 머지로 러너가 지우고 tower v1.65 가 표시 — 다음 실행 확인 |
| 18 | 원자료 신선도 | state.json 0분 | — | 일치 | — |

일치 17 / 불일치 1 (#17 · 이번 머지로 풀리는 중)

### 말이 안 되는 조합
- runner-status `all.json` 의 `ci.data`(Air 러너 쪽 CI 스캔 · 09:39:50Z)가 heavy `in_progress: []` + 경보 `runner_idle`("1 queued but 0 in_progress for 43m")을 냈다. 같은 시각 iMac `imac.json` 은 storeport main shard(1) 을 09:28Z 부터 돌리는 중이었고, tower(iMac 의 collectData)도 진행 1로 맞게 보여 줬다. tower 화면은 맞다. 틀린 쪽은 Air `scripts/lib/ci-health.mjs` `collectInProgress`(runs?status=in_progress → jobs filter=latest)다. 원인은 확정 못 함(API 예산 · 시간 제한 partial, 또는 run 단위 상태 가능성) → 보고만

### 자동 수리
- 한 줄: tower 검증 일치 17 / 불일치 1 · 자동 발부 0건 · 자동 머지 1건 · 보고만 3건 · e2e ✓ · Air ✓ · iMac ✓
- 자동 머지 1건
  - **relay #425**(M1-1225-A · 러너 본체 · squash → main `ed64695` · 09:43Z): R0-1226-A `판정: APPROVE`(9803c0d) · M1-1226-A rebase 뒤 range-diff = 버전 번호 · 주석 · 시험 단언만(로직 동일 → 재리뷰 생략) · CI 3/3 초록 · mergeable clean · PR 본문 preflight 37/37 status=0(e731663) · 머지 때 허브 5개 모두 비어 있음. 바뀐 것: 러너가 `scripts/lib` 만 바뀐 머지도 받아 갈아탄다 · 풀린 claim push 경보를 지운다 · tower v1.65 문제 칸에 claim push 실패 표시
- 자동 발부 0건 — 새로 고칠 개발 환경 문제 중 원인이 분명한 것 없음
- 보고만
  1. 🟡 Air 러너 쪽 CI 스캔이 "러너 놀고 있음(runner_idle)"을 잘못 냄(위 조합) — tower 는 맞음 · 원인 불명확이라 발부 안 함 · 다시 보이면 m1 진단 일감
  2. 🟡 `scripts/test/hub-runner-usage-limit.test.mjs` 3건이 main 에서 빨강(기대 2026-11-30 · 실제 2027-11-30 · 날짜가 지나 다음 해로 풀이) — M1-1226-A 가 찾음 · relay CI 에 안 들어 있어 영향 작음 · 큐에 넣을지 메인 오케 판단
  3. 🟡 다음 실행 확인 항목: all.json `runner` = v8.11.16+ed64695 · events/runner-selfupdate-blocked 새 파일 0 · tower v1.65 · M2-1219-DI 경보 사라짐
- 머지 뒤 확인(09:58Z): Air 러너가 09:47:39Z 에 ed64695 를 감지하고 비우는 중(draining · 기다리는 허브 m0 M0-1219-FT · m2 M2-1219-GB · r0 R0-1219-IF) · selfupdate-blocked 0 · last_error null — 설계대로 일 끝나면 v8.11.16 으로 다시 뜬다(최대 60분)

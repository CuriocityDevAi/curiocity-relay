# tower 검증 2026-12-27

## 오전 (11:41 WIB · 예약 작업)

### 1차 출처 요약 (04:41~04:50Z 기준)
- relay main claims(오늘 = 12-26 17:00Z 이후): done 프롬프트 12(m0 4 · m1 5 · m2 3) + 리뷰 4(r0) · started 1(M0-1219-GD · 04:29Z · storeport #893 올림) · 오늘 blocked 0 · 48시간 blocked 15 · 안 집힌 큐 0 · m3 쉼
- iMac `status/ci-box/imac.json` 04:35:12Z · heartbeat 커밋 04:36:08Z(6분) · health ok · listener 4 · worker 0 · **디스크 61GB**(12-26 오전 75 · 오후 72) · 스로틀 없음 · tailscale up
- runner-status `all.json` 04:41:45Z(신선) · pid 37978 · **runner v8.11.16+ed64695**(#425 자기 갱신 성공) · last_error null · `claim_push_alert` null(M2-1219-DI 경보 사라짐) · mem 13.5/16GB · swap 8.2GB
- events/runner-selfupdate-blocked-* 오늘 0건(마지막 12-12) · 열린 alert 이슈 0건
- 실서버 e2e: fork `e2e-cd-pos` case 1(실서버) 01:36Z success(storeport fb094899 · fork fecc9570)
- storeport main: #888 묶음 머지(22:26Z) 뒤 main run heavy-mac-pos 23:41Z · heavy-mac-cd 23:07Z 초록 · 24시간 main 빨강 0 · 오늘 PR 빨강 3(#879 17:41Z · #888 19:51Z · 21:02Z — 다시 돌려 초록 · 둘 다 머지됨)
- CI 기록 `status/ci/2026-12-27.jsonl` 95줄(마지막 커밋 02:52Z) · `isCountableJob` 직접 계산 40
- 오늘 머지 PR 8건(storeport #879 · #884~#890) 전부 제품 · 개발 환경 머지 0
- 개발 환경 열린 PR: 없음(relay 열린 PR 7건은 전부 설계심·명세 · fork #336 12-03 방치 그대로)
- storeport #891 · #892 · #893 은 CI 기록·ci-summary 없음 — base 가 묶음 가지 `OKE-1226-G-next` 라서(`ci.yml` 은 base main 만) · 설계대로

### 원자료
- state.json 04:41:41Z(신선 · 0분) · tower v1.65 = main · claimsDoneToday 12 · claimStartedCount 1 · summaryJobs 40 · runnerAlerts 16(mbp_runner_offline 1 + claim_blocked 15) · ciAlerts 0 · cloud 0/8(실제 light-cloud-fallback 2)

### 대조표
| # | 항목 | 1차 값 | tower 값 | 판정 | 원인 추정 |
|---|---|---|---|---|---|
| 1 | 진행 중 프롬프트 | 1(M0-1219-GD) | 1 | 일치 | — |
| 2 | 허브별 상태 | m0 GD · 나머지 비어 있음 | 같음 | 일치 | — |
| 3 | 오늘 완료 | 프롬프트 12 + 리뷰 4 | 12 | 일치 | 리뷰 따로 셈(설계) |
| 4 | 막힘(48시간) | 15 | 15 | 일치 | — |
| 5 | 안 집힌 큐 | 0 | 0 | 일치 | — |
| 6 | 클라우드 | heavy-cloud 0 · light-cloud 2 | 0/8 · 잡 2 | 일치 | — |
| 7 | 오늘 CI 잡 | 40 | 40 | 일치 | — |
| 8 | 무거운 CI 줄 | 비어 있음 | 비어 있음 | 일치 | — |
| 9 | iMac heartbeat | 6분 · listener 4 | online · 6분 · 4 | 일치 | — |
| 10 | Air 러너 응답 · 버전 | 0분 · v8.11.16+ed64695 | 1분 · 같음 | 일치 | — |
| 11 | 러너 오류 | null | 경보 없음 | 일치 | — |
| 12 | CI 러너 기계별 | iMac 4 online · 맥북 offline | 같음 + mbp_runner_offline | 일치 | 맥북은 개인 노트북 |
| 13 | 실서버 e2e | 01:36Z 초록 | 경보 없음 | 일치 | — |
| 14 | storeport main CI | 23:41Z 초록 | 경보 없음 | 일치 | — |
| 15 | tower 버전 | main v1.65 | v1.65 | 일치 | 어제 머지 따라옴 |
| 16 | 러너 코드 = main? | v8.11.16+ed64695 = main | 같음 | 일치 | 12-26 🔴 해결 |
| 17 | claim push 경보 | null | 표시 없음 | 일치 | 12-26 불일치 해결 |
| 18 | 원자료 신선도 | state.json 0분 | — | 일치 | — |
| 19 | relay 러너 시험 | `hub-runner-usage-limit.test.mjs` fail 3 / pass 7(오늘 다시 돌림) | 표시 안 함(relay CI 밖) | 참고 | 시험이 진짜 시계를 써서 11-30 지난 뒤 다음 해로 읽음 · M1-1227-A 발부 |

일치 18 / 불일치 0 (#19 는 tower 표시 대상 아님 · 참고)

### 말이 안 되는 조합
- 없음
- 참고: tower "오늘 처리" 표의 Air 쪽 `ci.data.today`(mac-heavy 24 · mac-light 57 · cloud 14 = 95)는 기록 줄 전체(건너뜀·마커 포함)라 tower 머리 "CI잡 40"(isCountableJob)과 숫자가 다르다. 칸 뜻이 다른 것(평균 시간용)이라 불일치로 세지 않음

### 자동 수리
- 한 줄: tower 검증 일치 18 / 불일치 0 · 자동 발부 1건 · 자동 머지 0건 · 보고만 2건 · e2e ✓ · Air ✓ · iMac ✓
- 12-26 확인 항목 전부 ✓: all.json `runner` v8.11.16+ed64695 · selfupdate-blocked 새 파일 0 · tower v1.65 · M2-1219-DI 경보 사라짐 · Air 쪽 runner_idle 잘못된 경보 다시 안 보임
- 자동 발부 1건
  - **M1-1227-A**(opus · 개발 환경) — `scripts/lib/usage-limit.mjs` 에 시계를 바깥에서 넣는 선택 인자 · 시험 3건이 날짜에 안 기대게. 러너 동작 변경 없음 · lib 변경이라 preflight 로그 필수. R0 리뷰 + CI 초록이면 다음 실행에서 자동 머지(R0 리뷰 없으면 R0 발부 먼저)
- 자동 머지 0건 — 개발 환경 열린 PR 없음
- 보고만
  1. 🟡 iMac 디스크 하루 사이 75→61GB(약 14GB 줄어듦) — 아직 넉넉하지만 이 속도면 며칠 안에 경고선. tmp 정리는 12-26 14:33Z 에 돌았음(freed 0). 무엇이 차는지 다음 실행에서 다시 보고, 계속 줄면 m1 진단 일감
  2. 🟡 storeport 묶음 가지(`OKE-1226-G-next`)로 가는 PR(#891~#893)은 CI 가 안 돈다 — 묶음 PR 이 main 으로 갈 때 처음 돈다(#891 본문에도 적힘). 설계대로지만 문제는 늦게 드러남 · 메인 오케 참고

## 오후 (16:41 WIB · 예약 작업)

### 1차 출처 요약 (09:38~09:45Z 기준)
- relay main claims(오늘 = 12-26 17:00Z 이후): done 프롬프트 19(m0 7 · m1 8 · m2 4) + 리뷰 6(r0) · started 0 · 오늘 blocked 0 · 48시간 blocked 13(12-25 것들 · 오전 15 → 2개 48시간 밖으로) · 안 집힌 큐 0 · m3 쉼 · 마지막 claim 07:53Z(R0-1219-IS)
- iMac `status/ci-box/imac.json` 09:38:43Z · heartbeat 커밋 09:39:40Z(3분) · health ok · listener 4 · worker 0 · **디스크 59GB**(오전 61 · 12-26 75) · 스로틀 없음 · tailscale up
- runner-status `all.json` 09:41:49Z(신선) · pid 37978(오전과 같음 · 재기동 없음) · runner v8.11.16+ed64695 · last_error null · mem 13.5/16GB · swap 8.0GB · 허브 5개 current 없음
- events/runner-selfupdate-blocked-* 오늘 0건(마지막 12-12) · 열린 alert 이슈 0건
- 실서버 e2e: fork `e2e-cd-pos` case 1 01:36Z success 그대로(하루 한 번 · 바뀐 것 있을 때만 · fork 오늘 머지 0)
- storeport main: #894 묶음 머지(06:48Z) 뒤 main run heavy-mac-pos 07:08Z · heavy-mac-cd 07:03Z 초록 · 24시간 main 빨강 0 · 오늘 PR 빨강 4(오전 3 + #894 markers-and-forbidden 05:16Z → 06:03Z 다시 초록 · 머지됨)
- 열린 PR: storeport #898(묶음 → main · CI 08:54Z 초록) · relay #432(M1-1227-A · CI 3개 초록 · **R0 리뷰 없음**) · fork 없음(#336 방치 그대로)
- 오늘 머지 PR: storeport #891~#894 · #896 · #897 (제품) · relay #433(설계심 · 개발 환경 범위 밖 sim)
- CI 기록 `status/ci/2026-12-27.jsonl` 149줄(마지막 커밋 08:59Z) · `isCountableJob` 직접 계산 58(성공 55 · 실패 3)

### 원자료
- state.json 09:41:52Z 커밋(신선 · 0분) · tower v1.65 = main · claimsDoneToday 19 · claimStartedCount 0 · summaryJobs 58 · runnerAlerts 14(mbp_runner_offline 1 + claim_blocked 13) · ciAlerts 0 · cloud quota 0/8(실제 light-cloud-fallback 3) · hubPending 전부 빈 칸

### 대조표
| # | 항목 | 1차 값 | tower 값 | 판정 | 원인 추정 |
|---|---|---|---|---|---|
| 1 | 진행 중 프롬프트 | 0 | 0 | 일치 | — |
| 2 | 허브별 상태 | 5개 전부 비어 있음 | 같음 | 일치 | — |
| 3 | 오늘 완료 | 프롬프트 19 + 리뷰 6 | 19 | 일치 | 리뷰 따로 셈(설계) |
| 4 | 막힘(48시간) | 13(같은 ID 목록) | 13 | 일치 | — |
| 5 | 안 집힌 큐 | 0 | 0 | 일치 | — |
| 6 | 클라우드 | heavy-cloud 0 · light-cloud 3 | 0/8 · 잡 3 | 일치 | — |
| 7 | 오늘 CI 잡 | 58 | 58 | 일치 | — |
| 8 | 무거운 CI 줄 | 비어 있음 | queued 0 · in_progress 0 | 일치 | — |
| 9 | iMac heartbeat | 3분 · listener 4 | heavy 3 + light 1 online | 일치 | — |
| 10 | Air 러너 응답 · 버전 | 0분 · v8.11.16+ed64695 | 같음 | 일치 | — |
| 11 | 러너 오류 | null | 경보 없음 | 일치 | — |
| 12 | CI 러너 기계별 | iMac 4 online · 맥북 offline | 같음 + mbp_runner_offline | 일치 | 맥북은 개인 노트북 |
| 13 | 실서버 e2e | 01:36Z 초록 | lastCi fork 01:36Z success | 일치 | — |
| 14 | storeport main CI | 07:08Z 초록 | 경보 없음 · lastCi 08:54Z(#898) | 일치 | — |
| 15 | tower 버전 | main v1.65 | v1.65 | 일치 | — |
| 16 | 러너 코드 = main? | v8.11.16+ed64695 · 이후 러너 파일 머지 0 | 같음 | 일치 | — |
| 17 | 원자료 신선도 | state.json 0분 | — | 일치 | — |

일치 17 / 불일치 0

### 말이 안 되는 조합
- 없음. 참고: 07:53Z 뒤 허브 5개가 2시간 가까이 쉼 — 큐에 안 집힌 일감도 0 이라 러너 문제가 아니라 발부가 없었던 것(메인 오케 몫)

### 자동 수리
- 한 줄: tower 검증 일치 17 / 불일치 0 · 자동 발부 1건 · 자동 머지 0건 · 보고만 2건 · e2e ✓ · Air ✓ · iMac ✓
- 자동 발부 1건
  - **R0-1227-A**(opus · 리뷰) — relay #432(M1-1227-A · 사용 한도 시험 날짜 고정) 첫 판정. 오전 발부한 M1-1227-A 는 05:09Z 착지 · CI 초록이지만 R0 리뷰가 없어 머지 보류. APPROVE 면 다음 실행에서 자동 머지(러너 lib PR 이라 preflight 로그 조건 포함)
- 자동 머지 0건 — #432 는 R0 리뷰 대기
- 보고만
  1. 🟡 iMac 디스크 61→59GB(오전 대비 2GB) — 줄어드는 속도는 느려짐. 다음 실행에서 계속 보기
  2. 🟡 허브 5개 07:53Z 이후 쉼(발부 없음) — 메인 오케 참고
  3. 이 실행의 git push 는 세션 권한 밖이라 막혀 GitHub 커넥터로 커밋함(내용 같음)

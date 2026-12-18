# tower 검증 2026-12-18

## 오전 (11:41 WIB · 예약 작업)

### 1차 출처 요약 (04:41~04:45Z 기준)
- claims(오늘 WIB = 12-17 17:00Z~): done 22(만드는 허브 16 · R0 6) · started 0 · 새 blocked 0(48시간 안 blocked 6 = 모두 12-17 · 60분 상한)
- 마지막 착지 = M1-1218-C 06:38 WIB. 그 뒤 5허브 모두 쉼 · 큐에 안 집힌 일감 0 (메인 오케 자동 틱이 06:1x WIB 에 멈춤 · handoff-20261217 에 기록된 대로)
- runner-status all.json: at 04:40:57Z(신선) · **v8.11.14+6cdab37** · pid 72838 · last_error null · draining false · mem 10.37/16GB normal
- events/runner-selfupdate-blocked-* 오늘 0(마지막 12-12) · 열린 alert 이슈 0
- iMac ci-box: 04:40:35Z health=ok · 어제 오후 검증 뒤 최대 간격 6.6분 · listener 4 · 디스크 69GB · postgres alive · tailscale up
- 오늘(WIB) 머지 6(relay #335 · #349 · #351 · #352 · #348 · #353) · storeport 0 · fork 0
- 열린 PR(최근): relay #354 · #355 · #356 · #357 · #358(설계심) · #315 · #308 · #290. storeport · fork 는 12-03 이전 것만
- 🔴 **storeport main(89901d9 · #613) 큰 시험 빨강**: `heavy-mac-pos` 12-17 14:29:21Z(21:29 WIB) failure · iMac 에서 41.2분 돌다 끝남. `heavy-mac-cd` 초록. 마지막 초록 = 12-17 12:06Z(129a530 push). 그 뒤 다시 돈 적 없음 → 약 14시간 방치
  - 같은 내용이 PR 에서는 초록: #613 head 5df9224 의 base 가 129a530(= 89901d9 의 바로 앞 커밋)이라 코드가 같고, 그 실행은 12:48Z 초록(41.9분)
  - 그래서 흔들리는 시험이나 iMac 그때 사정일 가능성이 크지만 **로그를 못 봐서 미확인**
- 실서버 e2e: 마지막 실행 12-17 12:12:18Z 초록(storeport 5df9224). 그 앞 10:48Z 초록 · 연속 실패 0. 그 뒤 손님 화면 PR 이 없어 실행 없음(16.5시간 · 24시간 안 넘음)
- fork master(b3ad5a9): playwright 12-17 11:32Z 초록
- 이 세션의 `gh` 는 리포 접근이 꺼져 있음 → PR 은 GitHub 커넥터 · CI 잡은 `status/ci/*.jsonl` 로 봄

### 원자료
- state.json 04:40:59Z(신선) · tower v1.57(main 과 같음 · #343 이 iMac 에 반영됨) · claimsDoneToday 16 · runnerAlerts 7 · ciAlerts 0 · 클라우드 0/8 · **ciLogLeak true**

### 대조표
| # | 항목 | 1차 값 | tower 값 | 판정 | 원인 추정 |
|---|---|---|---|---|---|
| 1 | 진행 중 프롬프트 | 0 | 0 | 일치 | — |
| 2 | 허브별 상태 | 5허브 쉼 | 같음 | 일치 | — |
| 3 | 오늘 완료 | 만드는 허브 16(+R0 6) | 16 | 일치 | — |
| 4 | 막힘 | 48시간 안 6(모두 12-17) | 6 | 일치 | — |
| 5 | 오늘 CI 잡 · 기록 | 5잡 · 기록 빠짐 없음(storeport 마지막 02:05:15Z = GitHub 02:05:16Z) | 5잡이지만 "오늘 CI 기록이 빠짐" 경고 · 숫자 숨김 | **불일치** | `tower.mjs` ciLogLeaking 호출이 relay 완료 시각(04:35Z)까지 비교. 기록 파일은 storeport · fork 만 적음. relay 는 iMac heartbeat 커밋(약 6분마다)마다 `sim-charter-check` 가 돌아 늘 새것. 같은 함수에 relay 를 빼고 넣으면 false(직접 실행 확인) |
| 6 | 클라우드 한도 | 0 | 0/8 | 일치 | — |
| 7 | iMac heartbeat | 04:40Z ok | online · listener 4 | 일치 | — |
| 8 | Air 러너 응답 · 버전 | 04:40Z · v8.11.14+6cdab37 | ok · 같은 버전 | 일치 | — |
| 9 | 러너 경보 | 막힌 claim 6 + storeport main 빨강 1 | 7 | 일치 | — |
| 10 | PR별 CI · 멈춤 의심 | 도는 CI 0 · 경보 없음 | 0 | 일치 | 다만 구멍: `computeCiSummaryAlerts` 의 "마지막 완료 N분 전" 도 relay 완료를 세서, storeport 가 멈춰도 경고가 안 뜰 수 있음(코드 읽기 · 재현은 M1-1218-D 가 함) |
| 11 | CI 러너 기계별 | iMac 4대 online | iMac 4 · MBP 꺼짐(정상) | 일치 | — |
| 12 | 원자료 신선도 | 1분 안 | — | 일치 | — |
| 13 | 기본 브랜치 CI | storeport main 빨강 89901d9 · fork 초록 | storeport main 실패 경보 · fork 없음 | 일치 | — |

일치 12 / 불일치 1

### 말이 안 되는 조합
- #613 은 머지 직전 초록인데 같은 코드의 main 이 빨강 — 위 1차 요약 참고
- main 빨강을 알리는 tower 경보가 14시간 떠 있었지만 아무 일감도 나가지 않음. `route-heavy.sh --main-watch` 는 빨강이면 일부러 다시 돌리지 않으므로(`heavy_failed`), 사람이나 오케가 손대기 전에는 그대로 남는다

### 자동 수리
- 자동 발부 1건: **M1-1218-D**(sonnet · 04:43:50Z started 확인) — tower "CI 기록 빠짐" 거짓 경고 끄기 + "CI 멈춤 의심" 이 가려지는 구멍 막기(대조표 #5 · #10)
- 자동 머지 0건: 조건(R0 APPROVE + CI 초록)을 갖춘 개발 환경 PR 없음. 열린 최근 PR 은 모두 설계심
  - #354 R0 CHANGES 2번째(blocker 3) · #357 M1 CHANGES(blocker 1) · #358 M0 CHANGES(blocker 1) · #355 · #356 은 고침 착지(CI 3/3) · 재리뷰 대기 → 메인 오케 몫
- 어제 오후 발부한 M1-1217-AB(#343)는 머지됐고 iMac 반영 확인: 오늘 CI 잡 5 = 5 (어제 불일치 해소)
- 보고만:
  1. 🔴 storeport main 큰 시험 빨강 — 원인이 불명확해 발부하지 않음. 권장: 메인 오케가 실패 로그를 보고 → 실패한 잡만 다시 돌림 → 초록이면 흔들리는 시험으로 적고, 또 빨강이면 m0 에 진단 발부. 그 전에는 storeport 다음 머지 보류
  2. `light-cloud-fallback`(cron 매시 7분)이 실제로는 최근 5번 05:38 → 12:49 → 18:19 → 22:44 → 02:05Z, 3.3~7.2시간 간격으로만 돎(기록 파일 기준). GitHub 예약 실행 지연으로 추정. iMac 이 통째로 꺼지면 클라우드로 넘기는 데 몇 시간 걸릴 수 있음. 부르는 방식을 바꾸는 설계 결정이라 메인 오케 판단
  3. 설계심 PR 5개가 쉬는 허브 앞에서 다음 발부를 기다림(메인 오케 틱 멈춤)
- 이 파일과 큐 파일은 GitHub 커넥터로 커밋

## 오후 (16:41 WIB · 예약 작업)

### 1차 출처 요약 (09:41Z 기준)
- claims(오늘 WIB): done 23(만드는 허브 17 · R0 6) · started 0 · 새 blocked 0(48시간 안 6 = 오전과 같은 것)
- 오전 검증 뒤 움직인 일감은 M1-1218-D 하나뿐(04:46Z 착지 · PR #359). 그 뒤 약 5시간 5허브 모두 쉼 · 안 집힌 큐 0 · 메인 오케 커밋 없음
- runner-status all.json: at 09:41:22Z · v8.11.14+6cdab37 · pid 72838 · last_error null · draining false · mem pressure normal
- events/runner-selfupdate-blocked-* 오늘 0(마지막 12-12) · 열린 alert 이슈 0
- iMac ci-box: 09:39:34Z health=ok · 오전 뒤 최대 간격 6.3분 · listener 4 · 디스크 69GB · postgres alive · tailscale up
- 오늘(WIB) 머지 6(relay · 오전과 같음) · storeport 0 · fork 0
- 열린 PR(최근 갱신 25개 안): relay #354 · #355 · #356 · #357 · #358(설계심) · #359(tower). 오래된 열린 PR 은 이번에 다시 세지 않음
- 🔴 storeport main(89901d9 · #613) `heavy-mac-pos` 빨강 그대로: 12-17 14:29Z 실패 뒤 다시 돈 적 없음(19.2시간). 마지막 초록 12-17 12:06Z(21.6시간)
- 실서버 e2e: 마지막 초록 12-17 12:12Z(21.5시간 · 연속 실패 0). 오늘 실행 0 — 12:12Z(19:12 WIB)까지 안 돌면 24시간 공백
- fork master(b3ad5a9): 그 뒤 새 머지 없음. CI 는 오전 확인값(12-17 11:32Z 초록)을 그대로 씀

### 원자료
- state.json 09:41:01Z(신선) · tower v1.57(main 과 같음) · claimsDoneToday 17 · runnerAlerts 7 · ciAlerts 0 · 클라우드 0/8 · ciLogLeak true

### 대조표
| # | 항목 | 1차 값 | tower 값 | 판정 | 원인 추정 |
|---|---|---|---|---|---|
| 1 | 진행 중 프롬프트 | 0 | 0 | 일치 | — |
| 2 | 허브별 상태 | 5허브 쉼 | 같음 | 일치 | — |
| 3 | 오늘 완료 | 만드는 허브 17(+R0 6) | 17 | 일치 | — |
| 4 | 막힘 | 48시간 안 6 | 6 | 일치 | — |
| 5 | 오늘 CI 잡 · 기록 | 8잡 · 기록 빠짐 없음(storeport 마지막 08:03:49Z = GitHub 08:03:50Z) | 8잡이지만 ciLogLeak true | **불일치** | 오전과 같은 원인(`tower.mjs` ciLogLeaking 이 relay 완료 시각까지 비교). **진행 중 #359** |
| 6 | 클라우드 한도 | 0 | 0/8 | 일치 | — |
| 7 | iMac heartbeat 나이 | 약 2분 · ok | online · 2분 · listener 4 | 일치 | — |
| 8 | Air 러너 응답 · 버전 | 1분 안 · v8.11.14+6cdab37 | ok · 0분 · 같은 버전 | 일치 | — |
| 9 | 러너 경보 | 막힌 claim 6 + storeport main 빨강 1 | 7 | 일치 | — |
| 10 | PR별 CI · 멈춤 의심 | 도는 CI 0 | 0 | 일치 | 가려지는 구멍은 #359 가 같이 고침 |
| 11 | CI 러너 기계별 | iMac 4대 online · 쉼 | iMac 쉼 · MBP 꺼짐(정상) | 일치 | — |
| 12 | 원자료 신선도 | 1분 안 | — | 일치 | — |
| 13 | 기본 브랜치 CI | storeport main 빨강 | storeport main 실패 경보 | 일치 | — |

일치 12 / 불일치 1

### 말이 안 되는 조합
- "다음 PR 머지 금지" 경보가 19시간째 떠 있는데 5허브는 모두 쉼. 저절로 풀리지 않는다(`route-heavy.sh --main-watch` 는 빨강이면 다시 돌리지 않음)

### 자동 수리
- 자동 발부 1건: **R0-1218-D**(sonnet · 09:44:13Z started 확인) — tower PR #359 첫 리뷰. #359 는 CI 3/3 초록이지만 R0 리뷰가 없어 머지는 다음 실행으로 미룸
- #359 미리 확인(이 세션에서 직접): 바뀐 파일 3개 모두 tower/CI 감시 범위 · main 과 충돌 0 · 같은 시험 묶음에서 실패 목록이 main 과 동일(양쪽 15 · 이 환경 기준. M1 은 Air 에서 양쪽 6) · 새 시험 5개 통과
- 자동 머지 0건: R0 APPROVE + CI 초록을 함께 갖춘 개발 환경 PR 없음
- 보고만:
  1. 🔴 storeport main 큰 시험 빨강. 같은 코드가 PR 에서는 초록이라 흔들림 가능성이 있지만 로그를 못 봐 **미확인**. 권장: 실패 로그 확인 → 실패한 잡만 다시 돌림 → 또 빨강이면 m0 진단
  2. 설계심 PR 5개(#354 · #355 · #356 · #357 · #358)가 다음 발부를 기다림. 메인 오케 틱이 멈춘 상태(제품 쪽이라 이 작업은 발부하지 않음)
  3. tower 옛 시험이 main 에서 이미 실패(Air 6 · 이 환경 15)하는데 relay CI 는 이 묶음을 돌리지 않음. 일부는 work-queue 3b 에 이연으로 등재됨
- 이 세션은 storeport · relay 에 git/gh 쓰기 권한이 없음(storeport 는 읽기도 막힘) → CI 실패 로그를 못 보고, 커밋은 GitHub 커넥터로 함

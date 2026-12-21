# tower 검증 2026-12-21

## 오전 (11:41 WIB · 예약 작업)

### 1차 출처 요약 (04:41~04:47Z 기준)
- claims(오늘 WIB = 12-20 17:00Z~): done 103(만드는 허브 74 · R0 29) · started 3(M0-1219-CA · M1-1219-CB · M2-1219-CA) · 48시간 안 blocked 17(모두 60분 상한 · 이 가운데 오늘 것 7) · 안 집힌 큐 0
- 검증 도중 04:46Z 에 M1-1219-CB 도 60분 상한으로 멈춤 → blocked 18 · 오늘 것 8
- runner-status all.json: at 04:40:59Z(신선) · v8.11.14+6cdab37 · pid 72838 · last_error null · draining false · mem normal
- events/runner-selfupdate-blocked-* 오늘 0(마지막 12-12) · 열린 alert 라벨 이슈 0(relay · storeport · fork)
- iMac ci-box: 04:39:37Z health=ok · 오늘 최대 간격 8.1분 · listener 4 · 디스크 64GB(어제 오후 78GB) · postgres alive · tailscale up
- 오늘(WIB) 머지: storeport 29(#677 ~ #707 가운데) · relay 14(#390 ~ #403) · fork 2(#371 · #372)
- 열린 PR(최근 움직인 것): storeport #708 · #709(둘 다 ci-summary 초록) · #650 · #627 · #626(머지 금지) / relay #385 · #371 / fork 는 모두 12-03 이전 것
- storeport main: 큰 시험 마지막 초록 04:30:01Z(50.8분) · 새 main(61566a9 · #706)은 줄에서 대기
- 🟡 storeport main 은 지금 `heavy-mac-cd` 를 돌리면 빨강이 날 상태(M3-1219-BS 가 main f47be09 에서 직접 확인): 시험이 "오늘 11:00 WIB 까지"라는 날짜에 묶여 있었음. 제품 고장 아님. 고침은 #709 안에 있음
- fork master(fecc957 · #372): CI 02:49Z 초록 · Lint 초록
- 실서버 e2e: 01:25:23Z 초록(storeport 6972f1b · fork a1d70ab) → 3.3시간 전. **어제 넣은 자동 e2e(#370)가 스스로 돈 첫 기록**: `nightly-decide` 01:17Z → e2e 01:25Z. 예약 시각 05:17 WIB 보다 약 3시간 늦게 돎
- 이 세션은 Actions 기록을 직접 못 읽음 → CI 는 `status/ci/*.jsonl` · runner-status · ci-summary 댓글로 봄

### 원자료
- state.json 04:41:16Z(신선) · tower v1.61 = main · claimsDoneToday **0** · runnerAlerts 17 · ciAlerts 0 · ciLogLeak false

### 대조표
| # | 항목 | 1차 값 | tower 값 | 판정 | 원인 추정 |
|---|---|---|---|---|---|
| 1 | 진행 중 프롬프트 | 3 | 3 | 일치 | — |
| 2 | 허브별 상태 | m0 · m1 · m2 작업 · m3 · r0 쉼 | 같음 | 일치 | — |
| 3 | 오늘 완료 | 만드는 허브 74(+R0 29) | **0** | **불일치(새것 · 원인 확인)** | `collect-view.mjs` 778 · 1440줄이 `getRecentMmddSet(now, 1)` 로 **번호 속 날짜**가 오늘 · 어제인 claim 만 읽음. 메인 오케가 12-21 에도 1219 번호를 이어 씀 → 전부 빠짐. 같은 자료로 돌려 0 재현 · 필터를 빼면 74 |
| 4 | 막힘 | 48시간 안 17 | 17 | 일치 | — |
| 5 | 클라우드 한도 | 8/8 | 8/8 | 일치 | 오늘은 자정을 걸친 잡이 없어 우연히 맞음. 세는 법(끝난 날 파일)은 어제 #6 그대로 |
| 6 | 오늘 CI 기록 | 230(880줄에서 마커 · 건너뜀 · 취소 뺌) | 230 | 일치 | — |
| 7 | 무거운 CI 줄 | main 1 | main 1 · 4분 | 일치 | — |
| 8 | iMac heartbeat | 04:39Z · ok | online · 9분 · listener 4 | 일치 | 새 heartbeat 이 2초 전에 올라와 tower 는 앞의 것을 봄 |
| 9 | Air 러너 응답 · 버전 | 1분 안 · v8.11.14+6cdab37 | ok · 0분 · 같은 버전 | 일치 | — |
| 10 | 러너 경보 | 막힌 claim 17 | 17 | 일치 | — |
| 11 | CI 러너 기계별 | iMac 4대 online · 맥북 꺼짐(정상) | 같음 | 일치 | 어제 #12(미분류 러너 빨강)는 v1.61(#392)로 풀림 |
| 12 | 실서버 e2e | 3.3시간 전 초록 | 경보 없음 | 일치 | "며칠째 안 돎"을 알리는 기능은 아직 없음 |
| 13 | storeport main CI | 마지막 큰 시험 초록 · 실패 기록 0 | 경보 없음 | 일치 | — |
| 14 | 다시 돌린 CI 잡 기록 | 누락될 수 있음 | 같음 | **불일치(어제 #15 · 코드 그대로)** | `ci-health.mjs` `collectCompletedJobs` 가 run id 로만 기억 |
| 15 | PR별 CI | #708 · #709 초록 | 막힘 표시 없음 | 일치 | — |
| 16 | tower 버전 | v1.61 | v1.61 | 일치 | — |

일치 14 / 불일치 2

### 말이 안 되는 조합
- 머리줄이 "완료 0"인데 같은 화면에 CI 잡 230 · PR 32 가 있음(#3)
- runner-status 의 클라우드 "183잡 · 성공률 7.1%": 건너뛴 잡까지 분모에 넣은 값으로 보임(어제 적은 `ci-health.mjs` 집계 문제와 같은 갈래). tower 첫 화면은 13건으로 맞게 셈

### 자동 수리
- 한 줄: tower 검증 일치 14 / 불일치 2 · 자동 발부 1건 · 자동 머지 0건 · 보고만 4건 · e2e ✓ · Air ✓ · iMac ✓
- 자동 발부 1건
  - **M1-1221-A**(opus · 04:47:19Z started 확인) — tower 가 "오늘 완료"를 번호가 아니라 실제로 끝난 시각으로 세게(#3). 같은 PR 에 한도 세는 법(#5)과 e2e 공백 알림(#12)도 넣음. m1 이 04:46Z 에 비고 이어진 큐가 없는 것을 본 뒤 냄
- 자동 머지 0건: 개발 환경 PR 가운데 R0 APPROVE + CI 초록인 것이 없음. 어제 낸 storeport #653 · fork #370 은 이미 머지됐고 둘 다 효과를 확인(main 큰 시험이 계속 돎 · e2e 가 스스로 돎)
- 보고만
  1. 🟡 **메인 오케: M1-1219-CB(#708 인사를 손님 언어로 · 작별)가 60분 상한으로 멈춤.** #708 가지에 새 커밋은 없음(head 788e9d9 그대로). m1 은 지금 M1-1221-A 를 하므로 급하면 쉬는 m3 에 새 번호로 다시 낼 것. #708 의 앞부분은 CI 초록
  2. 🟡 **메인 오케: #709 를 빨리 넣을수록 좋음.** 안 넣으면 main 과 다른 PR 의 `heavy-mac-cd` 가 날짜 때문에 빨강이 날 수 있음. CI 초록 · 제품 코드라 여기서는 안 넣음
  3. 🟡 **1월 1일부터 storeport CI 가 빨개질 시험이 하나 더 있음**(M3-1219-BS 리포트): `apps/careagent-brain/tests/cost.test.ts:438`. 제품 쪽 시험이라 보고만. 12-31 전에 고칠 일감이 필요
  4. `ci-health.mjs` 집계(#14 · 성공률)는 러너 코드라 이번 일감에서 뺌 → 다음 후보
- 메인 오케에게: M1-1221-A 의 PR 리뷰는 R0 로. 번호는 1219 를 이어 쓰지 말고 그날 날짜로 붙이면 고치기 전에도 tower 숫자가 맞음
- 이 파일과 큐 파일은 GitHub 커넥터로 커밋

## 오후 (16:41 WIB · 예약 작업)

### 1차 출처 요약 (09:39~09:43Z 기준)
- claims(오늘 WIB): done 130(만드는 허브 89 · R0 41) · started 5(M0-1219-CG · M1-1219-CH · M2-1219-CG · M3-1219-BY · R0-1219-DQ) · 48시간 안 blocked 26(모두 60분 상한 · 이 가운데 오늘 16) · 안 집힌 큐 0
- runner-status all.json: at 09:42:56Z(신선) · v8.11.14+6cdab37 · last_error null · git ahead/behind 0 · mem normal
- events/runner-selfupdate-blocked-* 오늘 0 · relay 열린 alert 라벨 이슈 0
- iMac ci-box: 09:40:56Z health=ok · 오늘 최대 간격 8.2분 · listener 4 · 디스크 59GB(오전 64GB) · postgres alive · tailscale up
- 오늘(WIB) 머지 57(세 리포 합계 · 오전 뒤 추가분에 relay #404 · #405 포함)
- 열린 PR(12-18 이후 움직인 것): storeport #720(CI 도는 중) · #715 · #650 · #627(CI 초록) · #626(머지 금지) · #616 / relay #385 · #371 · #355 / fork 는 모두 12-03 이전 것
- storeport main: 큰 시험 마지막 초록 09:19:55Z · 최신 0c483e4(#712)는 heavy-mac-pos 가 09:27Z 부터 도는 중 · 오늘 main 실패 기록 0
- fork master(fecc957): CI 02:49Z 초록 · 그 뒤 새 커밋 없음
- 실서버 e2e: 마지막 실행 01:25Z 초록 → 8.3시간 전
- 이 세션은 check-runs 를 못 읽음(403) → CI 는 `status/ci/*.jsonl` · runner-status · ci-summary 댓글로 봄

### 원자료
- state.json 09:42:47Z(신선) · tower v1.62 = main · claimsDoneToday 89 · runnerAlerts 26 · ciAlerts 1

### 대조표
| # | 항목 | 1차 값 | tower 값 | 판정 | 원인 추정 |
|---|---|---|---|---|---|
| 1 | 진행 중 프롬프트 | 5 | 5 | 일치 | — |
| 2 | 허브별 상태 | 다섯 모두 작업 | 같음 | 일치 | — |
| 3 | 오늘 완료 | 만드는 허브 89 | 89 | 일치 | 오전 #3 이 v1.62(#404)로 풀림 · iMac 화면에 실제 반영 확인 |
| 4 | 막힘 | 48시간 안 26 | 26 | 일치 | — |
| 5 | 클라우드 한도 | 8/8(heavy-cloud 성공 7 + 돌다 취소 1 · `route-heavy.sh` 규칙) | 8/8 | 일치 | runner-status `cloud_today` 는 7. 취소된 잡(#688)을 안 셈 |
| 6 | 오늘 CI 잡 | 287(마커 · 건너뜀 · 취소 뺌) | 287 | 일치 | — |
| 7 | 무거운 CI 줄 | main 은 09:27Z 부터 도는 중 · 기다리는 것 #720 | "main 18분 대기" 경보 + 도는 잡은 PR 이름 없이 "?" | **불일치(새것)** | `tower.mjs` `fetchQueuedForRepo` 가 실행(run) 상태 queued 만 보고 안의 잡은 안 봄. 잡 하나가 돌고 다른 잡이 기다리면 run 은 queued 로 남음. 경보는 `computeCiAlerts`. iMac 기록에 가지 이름이 비어 "?"로 보임. 도는 잡이 main 것이라는 판단은 push 실행 시각으로 추정 |
| 8 | iMac heartbeat | 09:40Z · ok | online · 9분(09:40:50Z 화면) · listener 4 | 일치 | 새 heartbeat 직전에 읽음 |
| 9 | Air 러너 응답 · 버전 | 1분 안 · v8.11.14+6cdab37 | ok · 0분 · 같은 버전 | 일치 | — |
| 10 | 러너 경보 | 막힌 claim 26 | 26 | 일치 | — |
| 11 | CI 러너 기계별 | iMac 4대 online · 맥북 꺼짐(정상) | 같음 | 일치 | — |
| 12 | 실서버 e2e | 8.3시간 전 초록 | 경보 없음 | 일치 | 36시간 공백 알림이 v1.62 에 들어감 |
| 13 | storeport main CI | 마지막 초록 09:19Z · 실패 0 | 실패 경보 없음 | 일치 | — |
| 14 | 다시 돌린 CI 잡 기록 | 누락될 수 있음 | 같음 | **불일치(오전 #14 · 코드 그대로)** | `ci-health.mjs` `collectCompletedJobs` |
| 15 | PR별 CI | #720 도는 중 | #720 light 도는 중 · heavy 대기 | 일치 | — |
| 16 | tower 버전 | v1.62 | v1.62 | 일치 | — |

일치 14 / 불일치 2

### 말이 안 되는 조합
- runner-status 가 한 파일 안에서 `heavy_busy 1` 인데 `in_progress` 는 비었고 경보는 "2 queued but 0 in_progress"(`runner_idle`). 거짓 경보. `ci-health.mjs` `collectInProgress` 가 in_progress 인 run 만 읽는 것이 원인(#7 과 같은 뿌리)
- 오늘 `heavy-mac-pos` 두 건(#717 51.5분 · #718 49.7분)이 iMac 을 차례로 차지해 #712 는 55분, main 미러는 70분 기다림. 클라우드 한도 8/8 이 이미 차서 넘기지 못함. tower 평균 대기 4.0분에는 이 쏠림이 안 보임

### 자동 수리
- 한 줄: tower 검증 일치 14 / 불일치 2 · 자동 발부 0건 · 자동 머지 0건 · 보고만 5건 · e2e ✓ · Air ✓ · iMac ✓
- 자동 발부 0건: 다섯 허브 모두 started claim 이 진행 중(한 허브 = 진행 중 1개 규칙). 다음 실행 후보
  1. m1 — tower 대기 줄이 run 안의 잡까지 보게(#7) + 러너의 거짓 `runner_idle`. 두 곳이 같은 뿌리
  2. m0 — Wing 등 유닛 시험을 storeport CI 에 넣기. #719 뒤로 push 때 바뀐 것만 시험하는데 wing · receipt-lines · receipt-view-model · event-contracts 유닛 시험은 CI 에 없음(M2-1219-CF 리포트). wing 잡은 #627 에 이미 만들어져 있으나 제품 코드와 섞여 있음 → CI 부분만 떼면 됨
- 자동 머지 0건: 개발 환경만 바꾸는 열린 PR 가운데 조건을 갖춘 것이 없음. 오전에 낸 M1-1221-A(#404)는 05:25Z 에 이미 머지됐고 효과 확인(#3 · #12)
- 보고만
  1. 🔴 **60분 상한으로 멈춘 일감이 오늘 16건**(오전 절 뒤로 9건 · M1-1219-CB 포함). 원인은 R0-1219-DO 가 진단: 여섯 건 중 다섯 건이 push 전 전체 시험에 걸림. #719 가 09:22Z 에 머지돼 문서 · wing 은 12~15초로 줄었으나 상담봇(brain · contracts)은 여전히 약 10분. 효과는 다음 실행에서 확인
  2. 🔴 **Kyu 확인: Air 에 남은 시험용 DB 치우기.** R0-1219-DO 가 15:35 WIB 무렵 주인 없는 것 15개를 봄(9개는 바로 · 6개는 주인 확인 뒤). 자리가 32칸뿐이라 상담봇 시험이 자리 부족으로 떨어짐. 삭제라 여기서는 안 함. 지금 몇 개인지는 미검증
  3. 🟡 Kyu 선택: Air 의 공유 메모리 한도(`shmmni` 32) 올리기. 맥 설정이고 재부팅이 필요한지는 미검증
  4. 🟡 메인 오케: 허브가 질문 창을 띄우면 러너가 못 알아챔(M1-1219-CB 53분 대기). 프롬프트 문구로는 막아 둠(eac735033) · 러너 쪽 감지는 없음
  5. 🟡 오전 보고의 1월 1일 시험(`apps/careagent-brain/tests/cost.test.ts:438`)은 이번에 다시 보지 않음(미검증)
- 이 파일은 GitHub 커넥터로 커밋

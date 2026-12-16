# tower 검증 2026-12-16

## 오전 (11:41 WIB · 예약 작업)

### 1차 출처 요약
- claims(오늘 WIB = 12-15 17:00Z~): done 0 · started 0 · blocked 0. 미해결 started 전체 0. 마지막 claim = R0-1215-A done 12-15 09:54Z — 그 뒤 약 19시간 허브 전부 쉼(새 일감 없음)
- runner-status all.json: at 04:40:53Z(신선) · v8.11.13 · pid 72716(어제와 같음) · last_error null · git_state 깨끗 · mem 10.06/16GB normal · 스왑 1.95GB
- err_tail: `status/ci/*.jsonl` state-reset checkout 실패 6줄(12-15 11:22~11:23Z 3회 · 19:18~19:19Z 3회) — 두 날 모두 줄 1개는 origin 에 있음. relay #271 이 다루는 자리. 12-15 12:13Z 러너 감시 "offline_ticks=1" 1회(잠깐 · 지금 4대 online)
- events/runner-selfupdate-blocked-*: 오늘 0(마지막 12-12) · 열린 alert 이슈 0(relay · storeport · fork)
- iMac ci-box: ts 04:39:01Z health=ok · 어제 오후 검증 뒤 최대 간격 10분 · listener 4 · worker 0 · 메모리 여유 49% · 디스크 85GB · tailscale up · postgres alive
- PR: 지난 24시간 머지 0 · 새 PR 0(이 작업의 머지 전 기준)
  - relay #307(head `8d8a577b`) = R0-1215-A APPROVE(blocker 0 · nit 3) · 체크 3개 success
  - storeport #590(R0 APPROVE · ci-summary 초록 · Kyu 확인 대기) · #588 · #584(제품) · relay #271 · #290 · #293 · #305 · #306 · fork #336 · #317(둘 다 ci-summary 빨강) 변동 없음
- 기본 브랜치: storeport main 12-14 00:55Z(#589) · fork master 12-14 03:56Z(#363) 그대로
- storeport 예약 잡은 돎: stale-deferred 12-15 19:17Z success · runner-watch 12-15 11:19Z success
- 실서버 e2e: 이 작업의 기록으로 확인되는 마지막 성공 = 12-13 #360 → 약 3일 공백. Actions · 체크 API 403 이라 직접 확인은 미검증

### 원자료
- state.json 커밋 04:41:20Z(신선) · tower v1.55(머지 전 main 과 같음) → 머지 뒤 v1.56 · pipelinePrompts [] · claimsDoneToday 0 · runnerAlerts [] · ciAlerts [] · GitHub 조회 ok · ciLogLeak true

### 대조표
| # | 항목 | 1차 값 | tower 값 | 판정 | 원인 추정 |
|---|---|---|---|---|---|
| 1 | 진행 중 프롬프트 | 0 | 0 | 일치 | — |
| 2 | 허브별 상태 | 5허브 쉼 · 마지막 R0-1215-A 09:54Z | current 전부 null · r0 09:54Z | 일치 | — |
| 3 | 오늘 완료 | 0 | 0 | 일치 | — |
| 4 | 막힘 | 오늘 0 · 최근 48시간 0 | 0 | 일치 | 어제 2 → 48시간 지나 빠짐 |
| 5 | 오늘 CI 잡 | jsonl 1(stale-deferred · Actions 직접 조회 403) | 1 | 일치 | — |
| 6 | 클라우드 규칙 · 한도 | CLOUD_DAILY_LIMIT=8 · 넘김 켜짐 | "넘김 폐지" · cloudLimit 5 | **불일치 → 이번에 해소** | relay #307 머지. 04:46:05Z 원자료부터 v1.56 · `0/8건` · limitState live |
| 7 | iMac heartbeat | 04:39Z ok(2분) | online · 2분 · listener 4 | 일치 | — |
| 8 | Air 러너 응답·버전 | 04:40:53Z · v8.11.13 | ok · v8.11.13 · 0분 | 일치 | — |
| 9 | 러너 경보 | last_error null · selfupdate 막힘 0 | 0 | 일치 | — |
| 10 | storeport PR CI | #590 초록 · #588 빨강(옛 ci-summary · 재실행 전) | ciAlerts 없음 | 일치 | 어제와 같은 기준 |
| 11 | CI 러너 기계별 | iMac 4대 online · MBP 4대 offline | iMac 쉼 · MBP "꺼짐(정상)" | 일치 | — |
| 12 | 원자료 신선도 | state.json 1분 내 | — | 일치 | — |
| 13 | 기본 브랜치·e2e | 확인된 실패 없음 · e2e 공백 약 3일 | 마지막 CI storeport 12-15 19:17Z ✓(stale-deferred) · fork 12-14 04:07Z ✓ | 일치 | 🔴 공백 자체는 따로 보고 |

일치 12 / 불일치 1(머지로 해소)

### 말이 안 되는 조합
- 없음. 참고: "storeport 마지막 CI ✓" 는 예약 점검(stale-deferred)이지 제품 시험이 아님

### 자동 수리
- 자동 머지 1건: relay **#307** → `d76b90ef`(squash). 조건 = R0 APPROVE + 체크 3개 success + tower 파일 5개만(러너 · 제품 파일 없음). 머지 전 지금 main 과 합친 사본에서 w112 + w113 시험 28 통과 / 0 실패. 머지 뒤 iMac 반영 확인(v1.56 · 한도 8 live)
- 자동 발부 0건: 새로 고칠 개발 환경 문제 없음
- 발부 안 함: relay #271 = 마지막 고침(head `05b8d4f4`) 뒤 R0 새 판정 없음 · 어제 기록대로 메인 오케가 "Kyu 가 Air 앞에 있을 때"로 보류 중
- 보고만:
  1. 🔴 실서버 e2e 약 3일 공백(실패 아님 · 제품 PR 이 없어서 돌 일이 없었음)
  2. storeport #590 머지 여부 = Kyu(클라우드 최악 비용 하루 $1.68 → $2.64)
  3. storeport #588 은 #590 머지 뒤 CI 재실행 + 고친 head `0e5fe11` 재리뷰 필요(제품 PR · 메인 오케)
  4. 클라우드 실측에서 실패한 시험 1건 `loyalty/m2-1213-p-returning-customer.spec.ts` 조사 = 메인 오케

## 오후 (16:41 WIB · 예약 작업)

### 1차 출처 요약
- claims(오늘 WIB = 12-15 17:00Z~): done 0 · started 0 · blocked 0 · 미해결 started 전체 0. 마지막 claim = R0-1215-A done 12-15 09:54Z — 약 24시간 허브 전부 쉼(1216 큐 일감 없음)
- runner-status all.json: at 09:42:58Z(신선) · v8.11.13 · pid 72716(오전과 같음) · last_error null · git_state 깨끗 · mem 6.81/16GB normal · 스왑 1.95GB
- err_tail 오전 이후 새 줄 1개: 05:09:25Z `runner-owned 상태 1건 origin 기준 복귀 · files=status/ci/2026-12-16.jsonl` = CI 기록 파일을 origin 상태로 되돌림
- events/runner-selfupdate-blocked-*: 오늘 0(마지막 12-12) · 열린 alert 이슈 0(relay · storeport · fork)
- iMac ci-box: ts 09:39:18Z health=ok · 04:30Z 이후 heartbeat 60회 · 최대 간격 5.6분 · listener 4 · worker 0 · 메모리 여유 63% · 디스크 85GB · tailscale up · postgres alive
- PR: 오늘 머지 1(relay #307 · 오전 절) · 새 PR 0 · 열린 PR 의 head 와 갱신 시각 변동 없음
  - storeport #590(head `930f358` · R0 APPROVE · ci-summary 초록 · Kyu 확인 대기) · #588(ci-summary 빨강 · 고친 head `0e5fe11` 재리뷰 없음) · #584
  - relay #271(head `05b8d4f4` · 마지막 고침 뒤 R0 새 판정 없음) · #290 · #293 · #305 · #306 · fork #336 · #317
- 기본 브랜치: storeport main 12-14 00:55Z(#589) · fork master 12-14 03:56Z(#363) 그대로
- storeport 예약 잡: stale-deferred 12-15 19:17Z success · runner-watch 12-16 05:07Z success(뒤엣것은 tower 의 GitHub 조회값 · Actions API 403 이라 직접 확인은 미검증)
- 실서버 e2e: 이 작업의 기록으로 확인되는 마지막 성공 = 12-13 #360 → 약 3일 공백(미검증 사유는 위와 같음)

### 원자료
- state.json 09:42:04Z(신선) · tower v1.56(main 과 같음) · pipelinePrompts [] · claimsDoneToday 0 · runnerAlerts [] · ciAlerts [] · cloudLimit 8(live) · ciLogLeak true · GitHub 조회 ok

### 대조표
| # | 항목 | 1차 값 | tower 값 | 판정 | 원인 추정 |
|---|---|---|---|---|---|
| 1 | 진행 중 프롬프트 | 0 | 0 | 일치 | — |
| 2 | 허브별 상태 | 5허브 쉼 | current 전부 null | 일치 | — |
| 3 | 오늘 완료 | 0 | 0 | 일치 | — |
| 4 | 막힘 | 0 | 0 | 일치 | — |
| 5 | 오늘 CI 잡 | 최소 2(stale-deferred 19:17Z · runner-watch 05:07Z) | 1 | **불일치** | 진행 중 relay #271. 파일에 runner-watch 줄이 없고, 완료 2분 뒤 러너가 그 파일을 되돌린 로그가 있음(`hub-runner-v8.11.mjs` safePull). tower 도 ciLogLeak=true 로 빠짐을 알고 있음 |
| 6 | 클라우드 한도 | CLOUD_DAILY_LIMIT=8 | 0/8건 · live | 일치 | 오전 불일치가 #307 로 해소된 것 확인 |
| 7 | iMac heartbeat | 09:39Z ok(3분) | online · 3분 · listener 4 | 일치 | — |
| 8 | Air 러너 응답·버전 | 09:42:58Z · v8.11.13 | ok · v8.11.13 · 1분 | 일치 | — |
| 9 | 러너 경보 | last_error null · selfupdate 막힘 0 | 0 | 일치 | — |
| 10 | storeport PR CI | #590 초록 · #588 빨강(옛 ci-summary) | ciAlerts 없음 | 일치 | 오전과 같은 기준 |
| 11 | CI 러너 기계별 | iMac listener 4 · worker 0 | iMac 4칸 쉼 · MBP 4칸 "꺼짐(정상)" | 일치 | — |
| 12 | 원자료 신선도 | state.json 1분 내 | — | 일치 | — |
| 13 | 기본 브랜치·e2e | 확인된 실패 없음 · e2e 공백 약 3일 | 마지막 CI storeport 05:07Z ✓(runner-watch) · fork 12-14 04:07Z ✓ | 일치 | 🔴 공백 자체는 따로 보고 |

일치 12 / 불일치 1

### 말이 안 되는 조합
- 같은 원자료 안에서 storeport 마지막 CI = 05:07Z 인데 오늘 CI 잡은 1건(19:17Z 것) → #5 와 같은 원인

### 자동 수리
- 자동 발부 0건 · 자동 머지 0건
- 발부 안 함: #5 = relay #271 진행 중. 메인 오케 handoff(12-14)가 "Kyu 가 Air 앞에 있을 때"로 보류(되돌리려면 Air 에서 손으로 해야 함) → R0 재리뷰도 내지 않음
- 머지 안 함: storeport #590 은 R0 APPROVE + CI 초록이지만 클라우드 최악 비용이 오름(하루 $1.68 → $2.64) = 돈 → Kyu
- 보고만:
  1. 🔴 실서버 e2e 약 3일 공백(실패 아님 · 제품 PR 이 없어 돌 일이 없었음)
  2. storeport #590 머지 여부 = Kyu
  3. storeport #588 = #590 머지 뒤 CI 재실행 + 고친 head 재리뷰(제품 PR · 메인 오케)
  4. `loyalty/m2-1213-p-returning-customer.spec.ts` 클라우드 실패 1건 조사 = 메인 오케
- 참고: 이 실행에서 git push 는 권한 밖(403)이라 이 파일은 GitHub 커넥터로 커밋함

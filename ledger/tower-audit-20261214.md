# tower 검증 2026-12-14

## 오전 (11:41 WIB · 예약 작업)

### 1차 출처 요약
- claims(오늘 WIB = 12-13 17:00Z~): done 83 = m* 62 + r0 21 · started 미해결 0 · 오늘 blocked 2(M3-1214-D 20:36Z · M2-1214-K 00:29Z · 둘 다 timeout 60m · 뒤 알파벳으로 넘어감) + 지난 날 blocked 5(M2-1213-S · M3-1213-J · M2-1213-B · M1-1213-B · M2-1212-J · 파일 state 그대로 blocked)
- runner-status all.json: 04:41:36Z(브랜치 커밋 04:41:36Z · 신선) · v8.11.13 · pid 72716 · last_error null · git_state 깨끗 · mem 6.97/16GB normal 스왑 2.08GB(오늘 최고 13.61) · 5허브 current 전부 null
- err_tail: gh-watchdog partial skip(정상) + **"runner-owned 상태 1건 origin 기준 복귀 · files=status/ci/2026-12-14.jsonl" 6회(02:37~04:11Z)** — 어제 #5 와 같은 증상 계속
- events/runner-selfupdate-blocked-*: 오늘 0 (마지막 12-12 02:58Z) · 열린 alert 이슈 0
- iMac ci-box: heartbeat 커밋 04:35:07Z health=ok(약 7~8분 간격 정상) · imac.json 04:32:25Z listener 4 · worker 0 · 메모리 여유 59% · 디스크 37GB · tailscale up · postgres alive
- status/ci/2026-12-14.jsonl: 5줄(전부 16:55~17:06Z · #584 heavy 2건 cancelled + light 3) — 그 뒤 안 쌓임
- CI(1차 · ci-summary 코멘트 기준 · Actions/check-runs API 403):
  - storeport #584(head 486ecaf · 02:49Z): heavy-mac-pos ✅ 39m10s · heavy-mac-cd ✅ · heavy-cloud ⏭ · rehearsal ⏳
  - storeport #588(head 0e5fe11 · 02:32Z): **heavy-cloud ❌ 35m19s(시간 초과) → heavy-mac-pos/cd ❌ 15s(Cloud gate)** · 같은 PR 앞 head 88c9078 도 heavy-cloud 시간 초과(R0-1214-P) · 어제 #584 도 같은 초과(M0-1213-AK)
  - 오늘 머지: storeport #585~#587 · #589 · fork #362 · #363 · relay 11건(handoff 기준 17)
- 열린 PR: storeport #588 · #584(제품) 외 옛 문서 PR · fork #336(R0 APPROVE · ci ❌ 12-03) · #317 · relay #306 · #305 · #293 · #290 · #271(러너 · R0 재리뷰 후 수정 · 새 R0 판정 없음 · handoff "Kyu 가 Air 앞에 있을 때 머지")
- 기본 브랜치·e2e: storeport main · fork master 직접 조회는 403(미검증) · fork #363 은 ci-summary(playwright 포함) 초록으로 머지 · 24시간+ 실패·공백 징후 없음

### 원자료
- ci-watch-state state.json: 커밋 04:41:16Z(신선) · allJson.at 04:40:27Z · pipelinePrompts [] · claimsDoneToday 62 · runnerAlerts claim_blocked 7 · ciAlerts [] · 러너 8대(MBP 표기 4 · iMac 4) online

### 대조표
| # | 항목 | 1차 값 | tower 값 | 판정 | 원인 추정 |
|---|---|---|---|---|---|
| 1 | 진행 중 프롬프트 | 0 | pipelinePrompts 0 | 일치 | — |
| 2 | 허브별 상태 | 5허브 쉼 · 마지막 M2-1214-O done 02:15Z | hubs current 전부 null | 일치 | — |
| 3 | 오늘 완료 | m* 62 (+ r0 21) | 62 | 일치 | 프롬프트 허브만 셈 |
| 4 | 막힘 | 오늘 2 + 지난 날 5 (파일 state blocked) | claim_blocked 7 | 일치 | 지난 날 5건은 뒤 알파벳으로 넘어간 것 — 정리는 메인 오케 몫 |
| 5 | 오늘 CI 잡 | 실제 수십 건(#584 heavy 39m · #588 heavy-cloud 35m×2 등) | mac-heavy 2(성공률 0) · light 3 · cloud 0 | **불일치** | 어제 #5 와 같음 — `hub-runner-v8.11.mjs` 가 safePull 때 status/ci jsonl 을 되돌림 · 고침 = relay #271(진행 중 · 머지 보류) |
| 6 | 클라우드 사용 | heavy-cloud 오늘 2회 이상 35분 초과 취소 | cloud_today 0 · 비용 $0 | **불일치** | #5 와 같은 원인(jsonl 미적재) |
| 7 | iMac heartbeat | 04:35:07Z ok (약 7분) | online · listener 4 | 일치 | — |
| 8 | Air 러너 응답·버전 | 04:41:36Z · v8.11.13 | v8.11.13 · 04:40:27Z | 일치 | — |
| 9 | 러너 경보 | last_error null · selfupdate 막힘 0 | 경보 = blocked 7 만 | 일치 | — |
| 10 | storeport PR CI | #588 = heavy-cloud 시간 초과로 빨강(오늘 2회 · 어제 #584 1회) | ciAlerts 없음 · heavy 대기 0 | **불일치(경보 없음)** | 1차 원인은 tower 가 아니라 storeport `ci.yml` heavy-cloud `timeout-minutes: 35`(주석 "과거 최장 24분") vs 지금 iMac 39분 — 클라우드 배차 PR 은 끝까지 못 감. tower 는 빨강 원인(시간 초과)을 따로 안 띄움 |
| 11 | CI 러너 기계별 | iMac 4 online · idle | heavy 3 + light 1 online · iMac 4 online | 일치 | — |
| 12 | 원자료 신선도 | state.json 1분 내 | — | 일치 | — |
| 13 | 기본 브랜치·e2e | 실패·공백 징후 없음(직접 조회 403 · 미검증) | 실패 표시 없음 | 일치 | — |

일치 10 / 불일치 3

### 말이 안 되는 조합
- 오늘 heavy-cloud 가 35분씩 돌다 취소됐는데 tower 는 클라우드 0건 · 비용 $0 (#6)
- iMac 이 39분짜리 heavy 를 초록으로 끝냈는데 tower 오늘 mac-heavy 성공률 0% (#5)

### 자동 수리
- 자동 발부 **M0-1214-P** (sonnet · storeport CI): heavy-cloud 35분 제한 때문에 클라우드 배차 PR 이 매번 빨강 — 대조표 #10. 하루 클라우드 상한은 올리지 않게 못 박음
- 발부 안 함: #5·#6 = relay #271 진행 중(R0-1213-AP 재리뷰 blocker 를 M1-1213-AC 가 닫았으나 새 R0 판정 없음 · 메인 오케 handoff 가 "Kyu 가 Air 앞에 있을 때 머지"로 보류 → 이 예약 작업은 R0 재리뷰도 내지 않음)
- 발부 안 함: 어제 오후 보류한 tower W9(imac.json 신선도) — 지금 iMac 이 잡을 안 돌려 재현 불가 · 다음 실행에 잡이 돌 때 재확인
- 자동 머지 0건: 개발 환경 PR 중 R0 APPROVE + CI 초록인 것 없음(fork #336 은 ci ❌ 12-03 · #317 R0 없음 · relay #271 R0 판정 없음)
- 보고만: ① storeport #588 은 제품 PR 이라 CI 재실행·머지는 메인 오케 몫(M0-1214-P 고침 뒤 다시 돌리면 됨) ② 지난 날 blocked claim 5건 주의 칸 잔존 — 메인 오케 정리
- 참고: Actions/check-runs API 403 → CI 판정은 ci-summary 코멘트 · iMac 보고 · runner-status · state.json 으로 함

## 오후 (16:41 WIB · 예약 작업)

### 1차 출처 요약
- claims: 오전 이후 새 claim = **M0-1214-P done 05:28Z** 1건뿐(→ m* 63) · started 미해결 0 · 새 blocked 0 · 그 뒤 4시간 허브 전부 쉼(큐 비어 있음)
- runner-status all.json: at 09:41:21Z(브랜치 커밋 09:41:21Z · 신선) · v8.11.13 · pid 72716(오전과 같음 · 재시작 없음) · last_error null · git_state 깨끗 · mem 10.17/16GB normal · 스왑 2.05GB
- err_tail: `status/ci/2026-12-14.jsonl` 되돌림 3회 더(05:05 · 05:10 · 05:52Z) — #5 증상 계속 · 06:48Z runner-status push 1회 "cannot lock ref" 거절(곧바로 다음 회차 성공 · 일시적 경합)
- self-update: 04:53~05:23Z "보류 · busy=1"(M0-1214-P 작업 중이라 정상 보류) · events/runner-selfupdate-blocked 오늘 0 · alert 이슈 0
- iMac ci-box: heartbeat 커밋 09:40:13Z health=ok · 7~8분 간격 끊김 없음
- PR:
  - storeport **#590**(M0-1214-P · head `930f358` · CI 파일 3개만 · ci-summary ✅ all green 05:08Z · heavy-cloud ⏭ iMac 배차) · **R0 리뷰 없음** · 리포트상 클라우드 실측(실행 49216154261) 결과 미검증
  - storeport #588 · #584(제품) 변동 없음 · fork 새 PR 없음(#363 03:56Z 머지 뒤) · relay #271 · #290 · #293 · #305 · #306 변동 없음
- 기본 브랜치·e2e: 직접 조회 403(미검증) · 실패 징후 없음

### 원자료
- state.json 커밋 09:41:15Z(신선) · claimsDoneToday 63 · pipelinePrompts [] · runnerAlerts claim_blocked 7 · ciAlerts [] · cloudData.realCount 0 · ci.today mac-heavy 2(성공률 0) · light 3 · cloud 0 · 러너 8대 online idle

### 대조표
| # | 항목 | 1차 값 | tower 값 | 판정 | 원인 추정 |
|---|---|---|---|---|---|
| 1 | 진행 중 프롬프트 | 0 | 0 | 일치 | — |
| 2 | 허브별 상태 | 5허브 쉼 · 마지막 M0-1214-P 05:28Z | current 전부 null · m0 last 05:28Z | 일치 | — |
| 3 | 오늘 완료 | m* 63 | 63 | 일치 | — |
| 4 | 막힘 | 오늘 2 + 지난 날 5 | claim_blocked 7 | 일치 | 오전과 같음(정리는 메인 오케) |
| 5 | 오늘 CI 잡 | #590 PR 체크 + M0-1214-P 클라우드 실측 등 오전보다 늘어남 | mac-heavy 2 · light 3(오전과 같은 숫자) | **불일치** | 오전 #5 와 같음 — jsonl 되돌림 · relay #271 보류 중 |
| 6 | 클라우드 사용 | M0-1214-P 리포트: 오늘 배차 7 + 실측 1 = 8건 | cloud_today 0 · realCount 0 · $0 | **불일치** | #5 와 같은 원인 |
| 7 | iMac heartbeat | 09:40:13Z ok | online | 일치 | — |
| 8 | Air 러너 응답·버전 | 09:41:21Z · v8.11.13 | 09:41:21Z · v8.11.13 | 일치 | — |
| 9 | 러너 경보 | last_error null · selfupdate 막힘 0 | blocked 7 만 | 일치 | — |
| 10 | storeport PR CI | #590 초록 · #588 빨강 그대로(제품 · 재실행 전) | ciAlerts 없음 | 일치(경보 없는 게 맞음 · #588 은 머지 대기 아님) | — |
| 11 | CI 러너 기계별 | iMac 4 online idle | 8대 online idle | 일치 | MBP 표기 4대는 Air 러너가 보는 GitHub 러너 목록 이름(옛 라벨) — 기능 영향 없음 |
| 12 | 원자료 신선도 | state.json 26초 전 | — | 일치 | — |
| 13 | 기본 브랜치·e2e | 실패 징후 없음(403 · 미검증) | 실패 표시 없음 | 일치 | — |

일치 11 / 불일치 2

### 말이 안 되는 조합
- 클라우드가 오늘 8번 돌았는데(M0-1214-P 실측 기록) tower 는 0건 · $0 — 하루 클라우드 한도 판단을 tower 로 하면 틀림 (#6)

### 자동 수리
- 자동 발부 **R0-1214-U** (sonnet · storeport #590 리뷰): 오전 자동 발부한 고침(#590)이 CI 초록인데 R0 리뷰가 없음 → 규칙대로 리뷰 먼저. 핵심 확인 = 클라우드 실측 실행이 55분 안에 끝났는지(cancelled 면 CHANGES)
- 자동 머지 0건: #590 은 R0 판정 뒤 다음 실행에서 머지 판단
- 발부 안 함: #5·#6 = relay #271 진행 중(메인 오케 보류 그대로)
- 보고만: storeport #588 은 #590 머지 뒤 CI 재실행 필요(제품 PR · 메인 오케 몫)

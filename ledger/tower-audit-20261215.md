# tower 검증 2026-12-15

## 오전 (11:41 WIB · 예약 작업)

### 1차 출처 요약
- claims(오늘 WIB = 12-14 17:00Z~): done 0 · started 0 · blocked 0. 마지막 claim = R0-1214-U done 12-14 09:47Z — 그 뒤 약 19시간 허브 전부 쉼(큐 비어 있음)
- runner-status all.json: at 04:41:41Z(브랜치 커밋 04:41:41Z · 신선) · v8.11.13 · pid 72716(어제와 같음) · last_error null · git_state 깨끗 · mem 11.63/16GB normal · 스왑 1.97GB
- err_tail: `status/ci/2026-12-14.jsonl` 되돌림 2회 더(12-14 13:41 · 13:46Z) — relay #271 이 고칠 증상 계속
- events/runner-selfupdate-blocked-*: 오늘 0(마지막 12-12 02:58Z) · 열린 alert 이슈 0
- iMac ci-box: 마지막 heartbeat 커밋 04:38:30Z health=ok · 어제 오후 검증 뒤 최대 간격 20분 · listener 4 · worker 0 · 메모리 여유 47% · 디스크 73GB · tailscale up · postgres alive
- PR: 오늘 머지 0 · 새 PR 0
  - storeport **#590**(head `930f358` · CI 파일 3개만 · ci-summary 초록 · mergeable clean) · **R0-1214-U APPROVE**(blocker 0 · nit 2) · 클라우드 실측 46분 46초에 끝까지 돎(시간 초과 아님 · 단 시험 1건 실패로 잡 결론 failure)
  - storeport #588 · #584(제품) · relay #305 · #306 · #293 · #290 · #271 · fork #336 · #317 변동 없음
- 기본 브랜치: storeport main 마지막 커밋 12-14 00:55Z(#589) · fork master 12-14 03:56Z(#363). 24시간 넘게 커밋도 실행도 없음
- 실서버 e2e(fork `e2e-cd-pos` · 정기 실행 없음 · PR/dispatch 때만): 이 작업의 기록으로 확인되는 마지막 성공 = 12-13 #360 → 24시간+ 공백. 그 뒤 storeport #584 · #588 이 요청한 리허설 결과는 Actions API 403 이라 미검증

### 원자료
- state.json 커밋 04:41:18Z(신선) · tower v1.55(main 과 같음) · allJson.at 04:41:07Z · pipelinePrompts [] · claimsDoneToday 0 · runnerAlerts claim_blocked 4 · ciAlerts [] · 러너 4대 online idle

### 대조표
| # | 항목 | 1차 값 | tower 값 | 판정 | 원인 추정 |
|---|---|---|---|---|---|
| 1 | 진행 중 프롬프트 | 0 | pipelinePrompts 0 | 일치 | — |
| 2 | 허브별 상태 | 5허브 쉼 · 마지막 R0-1214-U 09:47Z | current 전부 null · r0 09:47Z | 일치 | — |
| 3 | 오늘 완료 | 0 | 0 | 일치 | — |
| 4 | 막힘 | 오늘 0 · 최근 48시간 4(M2-1214-K · M3-1214-D · M2-1213-S · M3-1213-J · 모두 timeout 60m) | claim_blocked 4 | 일치 | 어제 7 → 48시간 지난 3건 빠짐 |
| 5 | 오늘 CI 잡 | 오늘 jsonl 없음 · PR 활동 0(Actions 직접 조회 403) | 0 | 일치 | 잡이 돌면 #271 전까지 다시 적게 나옴 |
| 6 | 클라우드 규칙 · 한도 | storeport `route-heavy.sh` CLOUD_DAILY_LIMIT=8 · 넘김 켜짐(Kyu 12-13) | 화면 "넘김 폐지" · cloudLimit 5 · 1건이라도 돌면 빨강 "위반" | **불일치** | `scripts/tower.mjs:112` 상수 5 · `scripts/watch/ci-watch-render.mjs` 280~287 · 316~320 · 911~916 이 11-26 규칙 그대로 |
| 7 | iMac heartbeat | 04:38:30Z ok(3분) | online · 3분 · listener 4 | 일치 | — |
| 8 | Air 러너 응답·버전 | 04:41:41Z · v8.11.13 | ok · v8.11.13 · 0분 | 일치 | — |
| 9 | 러너 경보 | last_error null · selfupdate 막힘 0 | blocked 4 만 | 일치 | — |
| 10 | storeport PR CI | #590 초록 · #588 빨강(제품 · 재실행 전) | ciAlerts 없음 | 일치 | 어제 오후와 같은 기준 |
| 11 | CI 러너 기계별 | iMac listener 4 · worker 0 | 4대 online idle | 일치 | — |
| 12 | 원자료 신선도 | state.json 1분 내 | — | 일치 | — |
| 13 | 기본 브랜치·e2e | 24시간+ 실행 공백 · 확인된 실패 없음 | 마지막 CI storeport 12-14 13:44Z(runner-watch) · fork 12-14 04:07Z ✓ | 일치 | 🔴 공백 자체는 따로 보고 |

일치 12 / 불일치 1

### 말이 안 되는 조합
- 어제 클라우드 검사가 8번 정상으로 돌았는데 화면은 "넘김 폐지" — 기록이 제대로 쌓이면 정상 검사가 "위반"으로 뜬다 (#6)

### 자동 수리
- 자동 발부 **M1-1215-A** (sonnet · tower): 클라우드 칸을 지금 규칙(하루 8건)으로 — 대조표 #6
- 자동 머지 0건. storeport **#590 은 R0 APPROVE + CI 초록이지만 머지 보류 → Kyu 확인**: 클라우드 최악 비용이 한 건 $0.21 → $0.33 · 하루 $1.68 → $2.64 로 오른다. Kyu 가 12-13 에 8건을 고를 때의 최악은 $1.68 이었다(돈 = 보고만)
- 발부 안 함: #590 의 nit 2건(시험 개수 상한 110 → 95 안팎 · 시험 폴더를 못 찾으면 iMac 으로) = 같은 문제의 PR #590 이 열려 있음
- 발부 안 함: CI 기록 줄 되돌림 = relay #271 진행 중(마지막 고침 뒤 R0 새 판정 없음 · 메인 오케가 "Kyu 가 Air 앞에 있을 때"로 보류)
- 보고만:
  1. 🔴 실서버 e2e · 기본 브랜치 24시간+ 공백(실패가 아니라 돌 일이 없었음) — 다음 제품 PR 때 돌거나 수동 1회
  2. 클라우드 실측에서 실패한 시험 1건 `loyalty/m2-1213-p-returning-customer.spec.ts`(기대 320 · 받은 값 null) — 흔들리는 시험인지 제품 결함인지 모름 → 메인 오케가 조사 일감 판단
  3. storeport #588 은 #590 머지 뒤 CI 다시 돌려야 함(제품 PR)
- 참고: Actions/check-runs API 403 → CI 판정은 ci-summary 코멘트 · 리포트 · runner-status · state.json 으로 함

## 오후 (16:41 WIB · 예약 작업)

### 1차 출처 요약
- claims(오늘 WIB): done 1 = **M1-1215-A**(started 04:45Z → done 05:01Z) · started 미해결 0 · 오늘 blocked 0 · 그 뒤 약 4시간 40분 허브 전부 쉼(큐 비어 있음)
- runner-status all.json: at 09:41:28Z(신선) · v8.11.13 · pid 72716(오전과 같음) · last_error null · git_state 깨끗 · mem 8.02/16GB normal · 스왑 1.96GB
- err_tail: 오전 이후 `status/ci/*.jsonl` 되돌림 새로 없음(CI 활동이 거의 없었음) · self-update 보류 1회(04:52Z · busy=1 · 정상)
- events/runner-selfupdate-blocked-*: 오늘 0 · 열린 alert 이슈 0(relay · storeport)
- iMac ci-box: heartbeat 커밋 09:38:21Z health=ok · 오전 이후 최대 간격 6.3분 · listener 4 · worker 0 · 메모리 여유 45% · 디스크 73GB · tailscale up · postgres alive
- PR: 오늘 머지 0 · 새 PR 1
  - relay **#307**(M1-1215-A · head `8d8a577b` · tower 5파일만 · 체크 3개 success · 리뷰 0) · w112 + w113 시험을 이 작업이 직접 돌림 → 28 통과 / 0 실패. 전체 시험 비교는 시간 초과로 미검증
  - storeport #590(R0 APPROVE · CI 초록 · Kyu 확인 대기) · #588 · #584 · relay #271 · #290 · #293 · #305 · #306 · fork #336 · #317 변동 없음
- 기본 브랜치: storeport main 12-14 00:55Z(#589) · fork master 12-14 03:56Z(#363) 그대로
- 실서버 e2e: 이 작업의 기록으로 확인되는 마지막 성공 = 12-13 #360 → 공백 계속. storeport · fork 의 체크 API 는 403 이라 직접 확인은 미검증

### 원자료
- state.json 커밋 09:41:17Z(신선) · tower v1.55(main 과 같음) · pipelinePrompts [] · claimsDoneToday 1 · runnerAlerts claim_blocked 2 · ciAlerts [] · cloudLimit 5 · ciLogLeak true · GitHub 조회 ok

### 대조표
| # | 항목 | 1차 값 | tower 값 | 판정 | 원인 추정 |
|---|---|---|---|---|---|
| 1 | 진행 중 프롬프트 | 0 | 0 | 일치 | — |
| 2 | 허브별 상태 | 5허브 쉼 · 마지막 M1-1215-A 05:01Z | current 전부 null · m1 05:01Z | 일치 | — |
| 3 | 오늘 완료 | 1 | 1 | 일치 | — |
| 4 | 막힘 | 오늘 0 · 최근 48시간 2(M2-1214-K · M3-1214-D · timeout 60m) | claim_blocked 2 | 일치 | 오전 4 → 48시간 지난 2건 빠짐 |
| 5 | 오늘 CI 잡 | storeport · fork PR 활동 0(Actions 직접 조회 403) | 0 | 일치 | relay #307 의 체크 3개는 이 칸 집계 대상이 아님 |
| 6 | 클라우드 규칙 · 한도 | CLOUD_DAILY_LIMIT=8 · 넘김 켜짐 | 화면 "넘김 폐지" · cloudLimit 5 | **불일치** | 진행 중 relay #307 (머지 전이라 그대로) |
| 7 | iMac heartbeat | 09:38:21Z ok(3분) | online | 일치 | — |
| 8 | Air 러너 응답·버전 | 09:41:28Z · v8.11.13 | ok · v8.11.13 · 1분 | 일치 | — |
| 9 | 러너 경보 | last_error null · selfupdate 막힘 0 | blocked 2 만 | 일치 | — |
| 10 | storeport PR CI | #590 초록 · #588 빨강(재실행 전) | ciAlerts 없음 | 일치 | 오전과 같은 기준 |
| 11 | CI 러너 기계별 | iMac listener 4 · worker 0 | iMac 4대 online idle · MBP 4대 "꺼짐(정상)" | 일치 | — |
| 12 | 원자료 신선도 | state.json 1분 내 | — | 일치 | — |
| 13 | 기본 브랜치·e2e | 24시간+ 실행 공백 · 확인된 실패 없음 | 마지막 CI storeport 12-14 13:44Z(runner-watch) · fork 12-14 04:07Z ✓ | 일치 | 🔴 공백 자체는 따로 보고 |

일치 12 / 불일치 1

### 말이 안 되는 조합
- 새로 생긴 것 없음

### 자동 수리
- 자동 발부 **R0-1215-A** (sonnet · relay #307 리뷰): 오전 자동 발부한 고침이 CI 초록인데 R0 리뷰가 없음 → 규칙대로 리뷰 먼저. 핵심 확인 = 한도 읽기가 실패해도 다른 화면 값이 깨지지 않는지
- 자동 머지 0건: #307 은 R0 판정 뒤 다음 실행에서 판단 · storeport #590 은 클라우드 최악 비용이 오르므로(하루 $1.68 → $2.64) 오전과 같이 Kyu 확인 대기
- 발부 안 함: relay #271 = 메인 오케가 "Kyu 가 Air 앞에 있을 때"로 보류
- 보고만:
  1. 🔴 실서버 e2e 공백 계속(실패 아님 · 돌 일이 없었음)
  2. storeport #590 머지 여부(비용) = Kyu
  3. 클라우드 실측에서 실패한 시험 1건 `loyalty/m2-1213-p-returning-customer.spec.ts` 조사 = 메인 오케
  4. storeport #588 은 #590 머지 뒤 CI 재실행(제품 PR)

# ci-watch 직접 검증 — 2026-12-06

> 예약 작업 (Kyu 11-28 09:43 요구: ci-watch 맹신 금지 · 하루 2회 1차 출처로 대조). 읽기 전용 — 코드 수정·머지·발부 없음.

## 오전 (11:41 WIB · 04:41Z)

**결과: 일치 6 / 불일치 7**

### 조사한 1차 출처
- relay main: `status/claims/*1206*` (커밋 이력 44건), `status/pipeline/{R0-1206-A,R0-1206-G,M0-1206-E}.jsonl`, `status/ci-box/imac.json` (ts 04:40:04Z) + ci-box heartbeat 커밋(5분 간격, 최신 04:40:07Z)
- runner-status 브랜치 `all.json` (at 04:41:22Z · v8.8.3)
- GitHub PR: 오늘 머지 5건 (relay #189 #190 · fork #344 #345 · test-portal #146), 오늘 열린 PR 2건 (relay #191 · fork #346) — 코멘트·체크 직접 확인
- ci-watch 값: `ci-watch-state` 브랜치 `state.json` (_fetchedAt 04:41:35Z · tower v1.39)

### 대조표

| # | 항목 | 1차 출처 값 | ci-watch 값 | 판정 | 불일치 원인 추정 |
|---|------|------------|-------------|------|------------------|
| 1 | 진행 중 프롬프트 | 2건: M2-1206-G · R0-1206-I (claims started 04:38:55Z / 04:38:58Z) | 진행 2 · 같은 2건 | 일치 | — |
| 2 | 허브별 상태 | m0 쉼 · m1 쉼 · m2 작업 · m3 쉼 · r0 작업 | 동일 | 일치 | — |
| 3 | 오늘 완료 수 | 프롬프트 done 19 (M0 4 · M1 2 · M2 6 · R0 7) + blocked 2 | 헤더 "✔오늘 59" | 불일치 | 59 = CI 잡 수(mac-heavy 57 + light 2). 프롬프트 완료와 라벨이 같아 혼동 |
| 4 | R0-1206-G 소요 | started 00:36:19Z → done_at 01:08:00Z (약 32분) | 타임라인 시작=끝 (87ms) | 불일치 | 완료 판정에 claim 의 `at`(시작 시각)을 끝으로 씀 · `done_at` 미사용. pipeline jsonl 에도 done 이벤트 없음(수동 done claim) |
| 5 | 막힌 프롬프트 2건 | M0-1206-A blocked 17:16Z (로그인 필요) · R0-1206-A blocked 18:16Z (60분 초과) | 타임라인 endMs=null → 00:16 WIB 부터 계속 도는 막대 | 불일치 | 타임라인이 blocked 를 종료로 안 봄 (진행 목록에선 올바르게 빠짐) |
| 6 | 아이맥 heartbeat 나이 | 04:40:07Z · 조회 시점 약 1.5분 · health ok | iMAC 러너 온라인 · 경고 없음 | 일치 | — |
| 7 | 러너 응답 나이 | all.json at 04:41:22Z | heartbeat 1분전 (04:40:07Z 스냅샷) | 일치 | — |
| 8 | 러너 버전 | v8.8.3 | v8.8.3 | 일치 | — |
| 9 | CI 큐·러너 | 대기 0 · 러너 8대 온라인 · busy 0 | 동일 | 일치 | — |
| 10 | fork #346 CI | ci-summary 코멘트 ❌ 2 failed (e2e case1 · playwright) | "fork ✔ ci-summary" (01:34Z) | 불일치 | ci-summary 워크플로 자체 성공을 PR CI 결과로 표시 |
| 11 | relay #191 CI | charter 체크 failure (01:44:19Z) | 표시 없음 | 불일치 | ci-watch 스캔 대상이 storeport·fork 2개뿐 — relay 빠짐 |
| 12 | 오늘 CI 잡 수 | (Actions API 권한 없음 · 1차 확인 불가) | 헤더 59 vs 기계별 합 42 (MBP 23 + iMac 19) | 불일치 | 같은 화면 안에서 숫자 모순 — 집계 범위가 다름(다른 러너·취소 잡 포함 여부 추정) |
| 13 | 러너 git 상태 | err_tail: 04:39~04:41 약 36초마다 "정리 안 된 파일 8건 → autostash 완료 → 다시 blocked" 반복 | runnerAlerts [] · 경고 없음 | 불일치 | autostash 가 untracked 파일을 실제로 치우지 못함(-u 없음 추정) · ci-watch 는 이 반복을 경보로 안 올림 |

### 말이 안 되는 조합
- R0-1206-G: 시작과 끝이 87ms 차이 — 시간이 사실상 0 (#4)
- M0-1206-A · R0-1206-A: claims 는 blocked 인데 타임라인은 아직 열려 있음 (#5)
- 러너: "autostash 완료" 직후 같은 파일로 다시 blocked — 정리가 안 됐는데 완료라고 씀 (#13). 계속되면 relay pull 이 막혀 새 큐를 못 집을 수 있음
- fork: 워크플로 success 인데 PR 결과는 ❌ (#10)
- all.json `claim_push_alert` 가 11-30 R0-1130-T 건 그대로 6일째 남아 있음 (오래된 경보 미해제)

### 고칠 것 (발부는 메인 오케 창에서)
1. `scripts/tower.mjs` (또는 ci-watch 헤더 집계) — "✔오늘" 을 프롬프트 완료 수로 바꾸거나 라벨을 "CI 잡" 으로 분리 · 59 vs 42 집계 범위 통일
2. ci-watch 타임라인 계산 — done 은 `done_at` 우선, blocked 는 claim `at` 을 끝으로 처리
3. ci-watch lastCiByRepo — 워크플로 결론 대신 PR ci-summary 코멘트의 결과(✅/❌ N failed) 표시
4. ci-watch 스캔 대상 — curiocity-relay 추가 (charter·dup-gate)
5. `scripts/hub-runner.mjs` git 정리 — untracked 파일 autostash 에 `-u` 또는 별도 처리 · 같은 blocked 3회 반복 시 runnerAlerts 로 올리기
6. runner 의 수동 done 경로 — pipeline jsonl 에도 done 이벤트 기록 (R0-1206-G 사례)
7. all.json claim_push_alert — 해소된 경보 자동 해제

## 오후 (16:41 WIB · 09:41Z)

**결과: 일치 11 / 불일치 3**

### 조사한 1차 출처
- relay main: `status/claims` 커밋 이력 04:30Z 이후 21건 (started 11 · done 10) · `status/claims/M0-1206-H.json` 원본 · `queue/r0/R0-1206-M.md` · ci-box heartbeat 커밋(5분 간격 · 최신 09:37:51Z) · `status/ci-box/imac.json` (ts 09:37:48Z · health ok · listener 4 · worker 0)
- runner-status 브랜치 `all.json` (at 09:41:11Z · v8.8.3 · git ahead 4 / behind 6 · err_tail)
- GitHub PR: 오늘 머지 9건 (relay #189 #190 #191 #192 · fork #344 #345 #346 #347 · test-portal #146) · 열린 PR 2건 (relay #193 M1-1206-D · relay #194 M0-1206-H) · fork #347 ci-summary 코멘트 ✅ all green · relay #193/#194 헌장 코멘트 🟡 REPORT 34 (증가 없음 · 보고 전용)
- ci-watch 값: `ci-watch-state` 브랜치 `state.json` (_fetchedAt 09:41:18Z · tower v1.40 — 아직 머지 안 된 #193 브랜치 버전으로 돌고 있음)

### 대조표

| # | 항목 | 1차 출처 값 | ci-watch 값 | 판정 | 불일치 원인 추정 |
|---|------|------------|-------------|------|------------------|
| 1 | 진행 중 프롬프트 | claims: M0-1206-H `started` (05:50:12Z) 그대로 · 실제로는 relay PR #194 가 06:20Z 에 열림(착지) · 러너 hubs 전부 current=null | 헤더 "진행 0" · 그런데 타임라인 M0-1206-H endMs=null(열린 막대) · claimStartedCount 1 | 불일치 | 러너가 06:31Z 경부터 relay 와 동기화가 막혀 M0-1206-H done claim 을 못 올림(ahead 4). ci-watch 는 러너 current 로 "진행 0", 타임라인은 claims 로 "진행 중" — 같은 화면 두 곳이 다른 출처를 씀 |
| 2 | 허브별 상태 | 5개 허브 전부 쉼 (러너 current 전부 null) | 전부 "—"(쉼) | 일치 | — |
| 3 | 오늘 완료 수 | claims done 29 (오전 19 + 오후 R0-I·M1-C·M2-G·M0-F·R0-J·R0-K·M0-G·M2-H·R0-L·M1-D 10) + blocked 2 | "✔완료 29" (CI 잡과 라벨 분리됨) | 일치 | (실제 착지는 30 — M0-1206-H done 이 러너 로컬에 묶여 있음 · #1 과 같은 뿌리) |
| 4 | R0-1206-G 소요 | 약 32분 | 타임라인 약 31.7분 | 일치 | 오전 #4 수리 반영(v1.40) |
| 5 | 막힌 프롬프트 막대 | M0-1206-A · R0-1206-A blocked | 두 막대 모두 종료(약 15초 · 약 60분) | 일치 | 오전 #5 수리 반영 |
| 6 | 아이맥 heartbeat 나이 | 09:37:51Z · 조회 시점 약 3.5분 · health ok | iMAC 러너 쉼 · 경고 없음 | 일치 | — |
| 7 | 러너 응답 나이 | all.json at 09:39:56Z(스냅샷 시점) / 09:41:11Z(현재) | "heartbeat 1분전" | 일치 | — |
| 8 | 러너 버전 | v8.8.3 | v8.8.3 | 일치 | — |
| 9 | CI 큐·러너 | 대기 0 · 러너 8대 온라인 · busy 0 | 동일 (SH 0 · SL 0 · FH 0 · FL 0) | 일치 | — |
| 10 | fork 최근 PR CI | #347 ci-summary ✅ all green (05:47Z) | fork ✔ ci-summary (06:14Z) | 일치 | 값은 맞음 · 다만 여전히 워크플로 결론을 표시하는 방식인지는 #193 머지 후 재확인 |
| 11 | relay CI 표시 | #193·#194 헌장 🟡 REPORT(보고 전용 · 통과) · sim-charter-check success | relay ✔ sim-charter-check (09:38Z) | 일치 | 오전 #4(relay 스캔) 수리 반영 |
| 12 | 오늘 CI 잡 수 | 러너 all.json ci.today: mac-heavy 114 + mac-light 3 = 117 | 헤더 "CI잡 81" = MBP 43 + iMac 38 (화면 안에선 일치) | 불일치 | 화면 내부 모순은 해소됐으나 러너 집계(117)와 36건 차이 — 러너는 storeport·fork 전체 잡(취소·스킵 포함 추정)을 heavy/light 로 나누고, ci-watch 는 풀×기계에 매핑된 잡만 셈. fork-light 44건이 러너 쪽에선 mac-heavy 로 분류되는 것으로 보임 |
| 13 | 러너 git 상태 | err_tail: 약 37초마다 `fetch + merge` 실패 — 로컬에서 고친 `status/ci/2026-12-06.jsonl` 이 merge 를 막음 · ci-health push 3분마다 실패 · ahead 4 / behind 6 · needs_human=false | runnerAlerts "GitHub에 못 올린 기록 4개 · 190분 지속" + "미투입: R0-1206-M (199분)" | 불일치 | 경보는 떴지만 원인이 빠짐 — 진짜 문제는 "못 올림"보다 "못 받음"(behind 6)이라 새 큐(R0-1206-M)를 러너가 아예 못 봄. 두 경보가 같은 뿌리인데 따로 표시. 러너 자신은 190분째 needs_human=false |

### 말이 안 되는 조합
- M0-1206-H: claims 는 started · PR #194 는 이미 열림 · 헤더는 진행 0 · 타임라인은 계속 도는 막대 — 한 프롬프트에 세 가지 상태 (#1)
- 러너: 오전 문제(untracked autostash 루프)는 #192 머지로 사라졌지만, 이번엔 러너가 직접 쓰는 tracked 파일 `status/ci/2026-12-06.jsonl` 이 pull 을 막음. 190분째 막혀 있는데 `needs_human=false` (#13)
- R0-1206-M (relay #193 리뷰): 큐에 06:22Z 경 올라갔지만 러너가 relay 를 못 받아 199분째 미투입 — #193 머지가 리뷰 대기로 묶임
- tower 가 v1.40 으로 돌고 있는데 v1.40 PR(#193)은 아직 open — 머지 전 브랜치 코드가 운영 중
- 오전 #7(claim_push_alert 6일째 잔존)은 해소됨(null)

### 고칠 것 (발부는 메인 오케 창에서)
1. **지금 막힘 해소(Kyu Mac)** — 러너의 relay 로컬 clone 에서 `status/ci/2026-12-06.jsonl` 로컬 변경을 정리해야 pull 이 풀림 → R0-1206-M 투입 · M0-1206-H done claim push 가 따라옴
2. `scripts/hub-runner.mjs` — 자기가 쓰는 `status/ci/<날짜>.jsonl` 을 merge 전에 커밋(또는 runner-status 브랜치로 이전)해 자기 파일과 충돌하지 않게 · 같은 merge 실패 N회(예 5회) 연속이면 `needs_human=true` + 경보
3. ci-watch 러너 경보 — git_ahead 와 미투입을 한 줄로 묶어 원인 표시("러너가 relay 를 못 받음 · behind N · 새 큐 안 보임") · err_tail 반복 실패를 붉은 글씨로
4. ci-watch 진행 판정 통일 — 헤더 진행 수와 타임라인 열린 막대가 같은 출처를 쓰게 · claims started 인데 러너 current=null 이고 PR 이 열려 있으면 "착지(완료 기록 미반영)" 로 표시
5. CI 잡 수 — 러너 ci.today(117)와 ci-watch(81) 집계 범위·heavy/light 분류 통일, 또는 라벨에 범위 명시

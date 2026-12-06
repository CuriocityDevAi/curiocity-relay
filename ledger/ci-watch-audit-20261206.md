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

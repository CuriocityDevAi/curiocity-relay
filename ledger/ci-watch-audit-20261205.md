# ci-watch 직접 검증 — 2026-12-05

## 오전 (11:41 WIB · 04:41Z)

비교 시점: ci-watch 스냅샷 `ci-watch-state/state.json` (timeStr 12/05/2026 11:41:39 · tower v1.39) ↔ 1차 출처(relay main 커밋·claims, imac.json, runner-status, GitHub PR·체크·ci-summary 코멘트).

### 1차 출처 요약
- 오늘(WIB 12-05) 발부 12건: 완료 10 (M0-1205-A · M1-1205-A/B/C/E · M2-1205-A/B/C · R0-1205-A/B) · blocked 1 (M1-1205-D, exit 143, 04:22:54Z) · 진행 1 (R0-1205-C, started 04:34:00Z)
- 아이맥 heartbeat: imac.json ts 04:36:46Z · 마지막 heartbeat 커밋 04:37:00Z · health=ok · 약 5분 간격 정상
- 러너: runner-status 커밋 04:42:26Z · claims 모두 runner-v8.8.3
- PR: fork #342 open(04:34Z, M1-1205-D 내용·E 가 push) — ci-summary "⏳ 1 pending"(CI running, Lint 2개 ✅) · relay #186 open(04:25Z, M0-1205-A) — dup-gate·charter ✅
- 오늘 머지(WIB): relay #182 · #183 · #184

### 대조표
| 항목 | 1차 출처 | ci-watch | 판정 | 원인 추정 |
|---|---|---|---|---|
| 허브 작업 중 | 1 (R0-1205-C) | 1 (claimStartedCount 1) | 일치 | — |
| 허브별 상태 | m0·m1·m2·m3 쉼 · r0 작업 | 동일 | 일치 | — |
| 파이프라인 진행 | R0-1205-C · M1-1205-E(#342) · M0-1205-A(#186) | 진행 3 (같은 3건) | 일치 | — |
| 아이맥 heartbeat | 04:37Z · ok | 경고 없음 · iMac 러너 #342 assertions 실행 표시 | 일치 | — |
| 러너 응답·버전 | 04:42Z · v8.8.3 | at 04:39:56Z · v8.8.3 · "heartbeat 2분전" | 일치 | — |
| 오늘 완료 수 | 프롬프트 10 완료 + 1 blocked | "✔오늘 4" | 불일치 | 헤더 숫자가 CI 잡 수(mac-heavy 3 + mac-light 1)라 프롬프트 완료로 읽힘 |
| M1-1205-D 상태 | blocked (exit 143, 04:22:54Z) | todayTimeline endMs=null(진행 중처럼) · 파이프라인·경고 어디에도 없음 | 불일치 | blocked claim 을 timeline 종료로 처리 안 함 |
| M1-1205-C 걸린 시간 | 00:30:12Z→00:40:56Z (약 10분 44초) | start≈end (0.1초) | 불일치 | done 시각을 claim 커밋이 아니라 다른 값(started 재사용 추정)으로 계산 |
| fork #342 CI | 진행 중(unit-tests·assertions 실행, ci-summary pending) | "CI결과 ▲" · conclusion success(Lint) | 불일치 | 끝난 잡 하나(Lint)의 결과를 PR 전체 결과로 표시 |
| relay #186 CI | dup-gate·charter ✅ | "CI 없음(리뷰 대기)" | 불일치 | repos_scanned 에 curiocity-relay 가 없음(storeport·fork 만) |
| 오늘 CI 잡 수(내부) | — | 헤더 4 vs 하단 "전체 오늘 잡 3" | 불일치 | 머신별 집계(mbp 2 + imac 1)와 풀 집계(todayStats 4)의 기준이 다름 |

### 말이 안 되는 조합
- r0: `started_at 04:33:59Z` 인데 `last_activity 01:10:21Z` — 시작보다 마지막 활동이 앞섬(시간 거꾸로). start 때 last_activity 미갱신
- 헤더 "■주의 0" 인데 진행 줄 M0-1205-A 는 빨간 ■ — 주의 카운트와 표시가 다름
- err_tail: 러너가 40초마다 "러너 폴더에 정리 안 된 파일(customer-display@0.1.0, expo) → autostash" 반복 중인데 runnerAlerts 비어 있음 — 경고 없이 stash 가 계속 쌓임
- claim_push_alert(R0-1130-T, 11-30) 가 5일째 남아 있음 — 해소된 경고가 안 지워짐
- busyJobMap 은 #342 를 M1-1205-D, 파이프라인은 M1-1205-E 로 표기 — 같은 PR 두 ID

### 고칠 것 (발부는 메인 오케 창에서)
1. tower 헤더 "✔오늘 N" — CI 잡 수 대신 오늘 완료 프롬프트 수로(또는 라벨을 "CI 잡"으로) · scripts/tower.mjs
2. todayTimeline — blocked claim 도 종료로 처리 + 파이프라인/경고에 blocked 표시 · ci-watch timeline 계산부
3. todayTimeline endMs — done claim 커밋 시각 사용(M1-1205-C 0초 버그) · 같은 곳
4. PR CI 단계 — 진행 중 잡이 남아 있으면 "CI 진행"으로, 결과는 ci-summary 코멘트 기준 · ci 수집부
5. repos_scanned 에 curiocity-relay 추가(설계심 PR 이 relay 로 감) · ci 수집 설정
6. 잡 수 집계 기준 통일(헤더 4 vs 하단 3) · tower.mjs
7. hub started 때 last_activity 갱신 · scripts/hub-runner.mjs
8. "주의" 카운트에 빨간 ■ 포함 · tower.mjs
9. autostash 반복을 runnerAlerts 로 올리기 + 러너 폴더 untracked(customer-display@0.1.0, expo) 정리 · hub-runner.mjs (정리는 Kyu Mac)
10. 오래된 claim_push_alert 자동 해제 · hub-runner.mjs

# ci-watch 검증 — 2026-12-02

## 오전 (11:41 WIB · 04:41Z 기준)

ci-watch 값 출처: `ci-watch-state` 브랜치 `state.json` (스냅샷 2026-12-02T04:42:12Z · **v1.29** · all.json at 04:41:38Z 포함)
1차 출처: relay main `status/claims` 커밋 이력(12-01 17:00Z = 오늘 00:00 WIB 이후) · `status/claims/M3-1201-D.json` · `status/pipeline/M0-1201-R·M3-1201-P` · `status/ci-box/imac.json`(ts 04:41:13Z) · `status/ci/2026-12-01.jsonl` · `status/ci/runner-restarts-2026-12-02.jsonl` · `runner-status/all.json` · GitHub PR(storeport · fork · relay) open/오늘 merged + ci-summary 코멘트

결과: **일치 5 / 불일치 5** (+ 이상 조합 5)

| 항목 | 1차 출처 값 | ci-watch 값 | 판정 | 불일치 원인 추정 |
|---|---|---|---|---|
| 진행 중 프롬프트(러너 기준) | 0 (all.json hubs.current 전부 null · 마지막 claim 01:12Z blocked) | 진행 0 | 일치 | — |
| 허브별 상태 | m0·m1·m2·m3·r0 모두 쉼 | 허브 큐 전부 — | 일치 | — |
| claims "started" 미종결 | **1** — M3-1201-D (started 12-01 06:56Z · 약 22시간째 · done/blocked 없음) | claimStartedCount 0 · 표시 없음 | **불일치** | 어제 오후 발견한 고아 claim 이 그대로 · ci-watch 는 "오늘" 범위 밖이라 세지도 않게 됨 → 영영 안 보임 |
| 오늘 완료 프롬프트 (00:00 WIB 이후 종료) | **16 done + 2 blocked(timeout)** — done: M3-P·Q · R0-O·P·Q·R·S · M1-M·N·O · M0-M·N·O·P·Q · M2-J / blocked: M0-1201-R · R0-1201-T | todayTimeline {} · "오늘 완료 0" | **불일치** | ci-watch 가 "오늘"을 프롬프트 ID 날짜(1202)로 거르는 것으로 보임 → 자정 넘어 돈 1201 프롬프트 18건이 0으로 보임 |
| 아이맥 heartbeat 나이 | 약 1분 (imac.json ts 04:41:13Z · health=ok · listener 4 · worker 0 · 디스크 96GB) | 경고 없음 | 일치 | — |
| 러너 응답 나이 | 약 1분 (all.json at 04:41:38Z) | "heartbeat 1분전" · runnerAlerts 없음 | 일치 | — |
| 러너 버전 | v8.8.0 | v8.8.0 | 일치 | — |
| CI 큐·진행 | 대기 0 · 진행 0 (all.json ci heavy/light in_progress 비어 있음 · ci_runners 8대 전부 busy=false · imac worker 0) | 헤더 "SH 0 … FL 0" 이지만 runState 에 **fork #312 e2e·unit-tests 2잡 진행 3764분** · iMAC 칸 ⠋#312 · 주의 "잡 3764분 경과" | **불일치** | #312 는 11-29 23:18Z 에 이미 머지됨 · 러너·아이맥 모두 일 없음 → 유령 잡. 구버전(v1.29) ci-watch 가 오래된 캐시나 GitHub 쪽에 in_progress 로 남은 run 을 계속 보여 주는 것으로 추정 (Actions 직접 조회는 커넥터 403 으로 확인 불가) |
| 오늘 CI 잡 수 | 최소 1+ — storeport ci-summary 17:38Z(00:38 WIB) 완료 · #522 heavy-mac-pos 16분 등 자정 경계 · **status/ci jsonl 은 11-30 21:50Z 이후 기록 0** (12-01 WIB 파일에 fork #327 6잡만 · 어제 storeport #520~#524 머지 CI 전부 누락) | 오늘 처리(잡) 0 · todayStats 전부 0 · jsonl_added 0 | **불일치** | CI 잡 수집기가 storeport 잡을 하루 넘게 못 적고 있음 → ci-watch 잡 통계 자체가 빈 원천 위에 있음 |
| CI 결과 | 오늘 머지: storeport #522 ✅(ci-summary all green) · relay #110·#112·#113·#114·#115 · fork 0 / open: storeport #519 ✅ · **fork #332 ❌(2 failed · 11-30 이후 그대로)** · relay #116 체크 없음(pending 0건) · #111 · #109 | 주의 = 유령 #312 하나 · lastCiByRepo 둘 다 success · #332 빨간 CI 미표시 | **불일치** | 어제 이월 — 열린 PR 의 빨간 CI 안 보임 + 유령 경보가 진짜 경보 자리를 차지 |

참고: Actions check-runs 직접 조회는 여전히 커넥터 403 → 잡 단위 대조는 PR ci-summary 코멘트와 relay jsonl 로만.

### 말이 안 되는 조합

1. **ci-watch 버전 역행** — 어제 스냅샷은 v1.31 이었는데 오늘 state.json 은 v1.29 가 쓰고 있음("최신 v1.31 있음" 경고 자기 표시) → 구버전 프로세스가 재기동됐거나 두 인스턴스가 같은 브랜치에 씀. 유령 #312·오늘 0 도 구버전 탓일 가능성
2. 헤더 "CI 큐 SH 0 · FH 0 · FL 0 · 진행 0" 인데 같은 화면 iMAC 칸에 #312 2잡 돌고 있음 + 주의 1 — 한 화면 안에서 서로 모순
3. M0-1201-R · R0-1201-T: 23:47Z started → 01:12Z "timeout 60m" blocked = 실제 85분 (Mac 잠자기 23:48~23:56Z · 00:05Z · 00:30Z wake 기록) — 60분 상한이 잠든 시간까지 늦게 잡힘 · pipeline started 이벤트 hub="?" 여전 · blocked reason="oke"(timeout 인데)
4. M3-1201-P pipeline 에 done 1줄만(queued·started 없음) — 기록 누락
5. all.json `claim_push_alert` = R0-1130-T(11-30 05:29Z) 3일째 그대로 · err_tail 에 03:26Z "cannot lock ref" fetch 실패 + 04:15Z runner-status push rejected 인데 git_state 는 전부 정상(needs_human=false)

### 고칠 것 (허브 발부는 메인 오케 창에서)

- **[신규] ci-watch 버전 역행** — v1.29 가 state.json 을 쓰는 중 → Mac 의 ci-watch 프로세스 확인·v1.31 로 재기동, 이중 실행 방지 (ci-watch 기동 스크립트 · launchd)
- **[신규] ci-watch 유령 잡** — 머지된 #312 잡이 3764분 진행으로 표시 · all.json ci.in_progress 가 비면 runState 도 비우기 / 오래된 run 만료 (ci-watch runState 계산부)
- **[신규] CI 잡 수집 끊김** — status/ci/*.jsonl 이 11-30 21:50Z 이후 storeport 잡을 안 적음 · jsonl_added 0 (hub-runner ci 수집부 · storeport 잡 필터)
- **[신규] ci-watch "오늘" 기준** — 프롬프트 ID 날짜가 아니라 WIB 자정 기준 종료 시각으로 (ci-watch todayTimeline)
- [어제 이월] hub-runner 고아 claim 정리 — M3-1201-D 22시간째 started (scripts/hub-runner.mjs claim·watchdog 부) + ci-watch 가 날짜 밖 미종결 claim 도 주의에 표시
- [어제 이월] ci-watch 열린 PR ci-summary ❌ 표시 (fork #332) (lastCiByRepo)
- [어제 이월] hub-runner timeout 판정이 잠든 시간 포함 · pipeline hub="?" · blocked reason 오기 · 해소된 claim_push_alert 미삭제 · err_tail 과 git_state 불일치 (scripts/hub-runner.mjs)

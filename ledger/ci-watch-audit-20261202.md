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

## 오후 (16:41 WIB · 09:41Z 기준)

ci-watch 값 출처: `ci-watch-state` 브랜치 `state.json` (스냅샷 _fetchedAt 2026-12-02T09:41:57Z · **v1.31** · all.json at 09:41:02Z 포함)
1차 출처: relay main `status/claims` 커밋 이력(12-01 17:00Z 이후 전부) · `status/claims/R0-1202-B.json` · `status/claims/M3-1201-D.json` · `status/ci-box/imac.json`(ts 09:38:42Z · heartbeat 커밋 09:39:03Z) · `runner-status/all.json`(at 09:41:41Z) · GitHub PR(storeport #526·#519 · fork #332 · relay #117·#116·#111) + storeport #526 ci-summary·R0 코멘트

결과: **일치 6 / 불일치 5** (+ 이상 조합 6)

오전 대비 해소: ci-watch 버전 역행(v1.29 → v1.31 복귀) · 유령 #312 잡(runState 비어 있음)

| 항목 | 1차 출처 값 | ci-watch 값 | 판정 | 불일치 원인 추정 |
|---|---|---|---|---|
| 진행 중 프롬프트(러너 기준) | **3** — M0-1202-A(09:18Z) · M3-1202-B(09:21Z) · M2-1202-D(09:33Z) (all.json hubs.current) | 진행 3 · 같은 3건 | 일치 | — |
| 허브별 상태 | m0·m2·m3 작업 중 · m1 쉼 · r0 러너상 쉼(current null) · m3 큐 M3-1202-C 대기 | m0·m2·m3 작업 중 · m1·r0 — · m3 대기 [M3-1202-C 9분] | 일치 | — |
| claims "started" 미종결 | **5** — 위 3건 + **R0-1202-B**(09:21Z started · 리뷰 코멘트 09:27Z·리포트 수거 09:28Z 끝났는데 done 없음) + **M3-1201-D**(12-01 06:56Z · 약 27시간째) | claimStartedCount 4 · 화면 진행 3 · 주의 0 · R0·M3-1201-D 둘 다 표시 없음 | **불일치** | R0-1202-B 는 일 끝났는데 러너가 done claim 을 못 씀(err_tail "dispatch 보류 · relay started · recovery 대기" 20분 반복) · ci-watch 는 4건 세고도 3건만 보여 주고 차이를 경보하지 않음 · M3-1201-D 는 날짜 밖이라 안 셈(오전 이월) |
| 허브 모델 표시 | claim 기록: M2-1202-D **opus** · R0-1202-B **opus** · M2-1202-C opus · M3-1202-A opus | all.json·ci-watch: M2-1202-D sonnet · R0-1202-B·M2-1202-C·M3-1202-A sonnet | **불일치** | 같은 러너가 claim 메모에는 opus, all.json 에는 sonnet 을 적음 → 러너 내부 model 필드 두 군데가 따로 놀고 ci-watch 는 all.json 쪽을 믿음 (어느 쪽이 실제 실행 모델인지 로그로 확인 필요) |
| 오늘 완료 프롬프트 (00:00 WIB 이후 종료) | **22 done + 2 blocked** — 오전 16 done(1201 ID) + 오늘 M1-1202-A · M2-1202-A · R0-1202-A · M2-1202-B · M3-1202-A · M2-1202-C / blocked M0-1201-R · R0-1201-T | todayTimeline 종료 6건(1202 ID만) · 헤더 "✔오늘 2"는 CI 런 개수 | **불일치** | 오전 이월 — "오늘"을 ID 날짜로 거름 → 자정 넘어 끝난 1201 프롬프트 18건 누락 · 헤더 ✔오늘 숫자가 프롬프트가 아니라 CI 런이라 헷갈림 |
| 아이맥 heartbeat 나이 | 약 3분 (imac.json ts 09:38:42Z · health=ok · listener 4 · worker 0 · 디스크 97GB · 메모리 여유 54%) | 경고 없음 | 일치 | — |
| 러너 응답 나이 | 1분 미만 (all.json at 09:41:41Z) | "heartbeat 1분전" · runnerAlerts 없음 | 일치 | — |
| 러너·ci-watch 버전 | 러너 v8.8.0 · ci-watch 최신 v1.31 | runner v8.8.0 · ci-watch v1.31 | 일치 | 오전 역행 해소 |
| CI 큐·진행 | 대기 0 · 진행 0 (all.json heavy/light 비어 있음 · ci_runners 8대 busy=false · imac worker 0) | SH 0 · SL 0 · FH 0 · FL 0 · 진행 0 | 일치 | 오전 유령 #312 해소 |
| 오늘 CI 잡 수 | storeport #526 한 PR 만으로 7체크 — **heavy-mac-pos 15m42s · heavy-mac-cd 1m46s** + light 4개(08:54Z 완료) · 자정 직후 #522 머지 CI 도 있음 | mac-heavy **0** · mac-light 2 · 오늘 처리(잡) 2 · jsonl_added 0 | **불일치** | 오전 이월 — CI 잡 수집기가 storeport heavy 잡을 여전히 안 적음 (jsonl_added 0) → 잡 통계가 빈 원천 위에 있음 |
| CI 결과 | open: storeport **#526 ✅ all green**(단 R0 REQUEST_CHANGES → M2-1202-D 수정 중) · #519 ✅ · **fork #332 ❌**(11-30 이후 그대로) · relay #117 open / 오늘 머지: storeport #522 ✅(17:11Z) · relay #116 · #111 · fork 0 | lastCiByRepo storeport = **runner-watch** 성공(09:10Z) · fork = 12-01 10:03Z e2e-cd-pos 성공 · "오늘 완료" 칸에 **1419분 전(어제) fork 런** 포함 · #526·#332 미표시 | **불일치** | "마지막 CI"를 PR CI 가 아닌 아무 워크플로(runner-watch)로 잡음 · "오늘" 칸이 날짜를 안 거름 · 열린 PR 빨간 CI 안 보임(이월) |

### 말이 안 되는 조합

1. **R0-1202-B 일은 끝났는데 claim 은 started** — PR #526 리뷰 코멘트 09:27Z · 리포트 수거 커밋 09:28Z 인데 done claim 없음 · 러너는 같은 프롬프트를 "relay started · recovery 대기"로 20분째 반복 · all.json r0 current=null(쉼). 오늘 07:00Z 머지된 relay #111(claim push 재시도 + exit 파일 우선 보류 해제)이 이 경우를 못 막음 — 러너 self-update 가 "busy=3" 으로 보류 중이라 아직 적용 전일 가능성
2. claimStartedCount 4 · 화면 진행 3 — 한 화면 안에서 숫자가 다른데 주의 0
3. **시간 역순** — all.json m0 `last_activity` 01:12Z 가 `started_at` 09:18Z 보다 8시간 앞 (시작할 때 last_activity 를 안 갱신)
4. **모델 이중 기록** — 같은 프롬프트(M2-1202-D·R0-1202-B 등)가 claim 메모엔 opus, all.json 엔 sonnet
5. "오늘 완료" 칸에 어제 17:03 WIB(1419분 전) fork 런이 들어감
6. err_tail 09:40:23Z runner-status push 1차 실패인데 git_state 정상 · claim_push_alert R0-1130-T(11-30) 4일째 그대로 (오전 이월)

### 고칠 것 (허브 발부는 메인 오케 창에서)

- **[신규] R0-1202-B done 미기록** — 리포트 수거 후 done claim 을 안 쓰고 recovery 대기 반복 · #111 적용 여부(러너 self-update 보류) 확인 (scripts/hub-runner.mjs claim done·recovery 부)
- **[신규] 모델 이중 기록** — claim note 와 all.json hubs.model 이 다름 → 실제 실행 모델 하나로 통일 (scripts/hub-runner.mjs model 결정·state 기록부)
- **[신규] last_activity 시간 역순** — started 시 last_activity 갱신 (scripts/hub-runner.mjs state)
- **[신규] ci-watch lastCiByRepo·오늘 완료** — PR CI(ci 워크플로) 기준으로, runner-watch 같은 보조 워크플로 제외 · "오늘 완료"에 WIB 날짜 필터 (ci-watch lastCiByRepo·완료 목록부)
- **[신규] ci-watch claimStartedCount ≠ 진행 수일 때 주의 표시** (ci-watch 주의 계산부)
- [오전 이월] CI 잡 수집 끊김 — storeport heavy 잡 미기록 · jsonl_added 0 (hub-runner ci 수집부)
- [오전 이월] ci-watch "오늘" = ID 날짜 → WIB 자정 기준 종료 시각 (todayTimeline)
- [오전 이월] 고아 claim M3-1201-D(27시간째) 정리 + 날짜 밖 미종결 claim 주의 표시
- [오전 이월] 열린 PR ci-summary ❌ 표시 (fork #332)
- [오전 이월] 해소된 claim_push_alert 미삭제 · err_tail push 실패와 git_state 불일치

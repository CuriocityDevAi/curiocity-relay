# ci-watch 검증 — 2026-12-01

## 오전 (11:41 WIB · 04:41Z 기준)

ci-watch 값 출처: `ci-watch-state` 브랜치 `state.json` (스냅샷 2026-12-01T04:41:55Z · v1.31)
1차 출처: relay main `status/claims/*-1201-*` · `status/pipeline/*-1201-*` · `status/ci-box/imac.json` + ci-box heartbeat 커밋 · `runner-status/all.json` · GitHub PR(storeport · fork · relay) ci-summary 코멘트

결과: **일치 6 / 불일치 3** (+ 이상 조합 5)

| 항목 | 1차 출처 값 | ci-watch 값 | 판정 | 불일치 원인 추정 |
|---|---|---|---|---|
| 진행 중 프롬프트 | 0 (오늘 claims 17건 전부 done · all.json current 전부 null) | 진행 0 · claimStartedCount 0 | 일치 | — |
| 허브별 상태 | m0·m1·m2·m3·r0 모두 쉼 | 허브 큐 전부 — (쉼) | 일치 | — |
| 오늘 완료 프롬프트 | 17 (M0 3 · M1 5 · M2 1 · M3 3 · R0 5) | todayTimeline 17건 | 일치 | — |
| 헤더 "✔오늘 6" / "오늘 완료 6" | 프롬프트 17 · CI 잡 mac-heavy 6 | 헤더 6, 목록 2줄, 머신별 합 4잡 | **불일치(표기)** | "오늘 완료"가 프롬프트가 아니라 CI 잡 수(mac-heavy 6)인데 라벨이 같아 혼동 · 같은 화면 안에서도 6/4/2 로 숫자가 서로 다름 |
| 아이맥 heartbeat 나이 | 0.5분 (커밋 04:41:27Z · health=ok · listener 4 · worker 0) | 경고 없음 | 일치 | — |
| 러너 응답 나이 | 18분 (all.json at 04:23:51Z · heartbeat 주기 30분 · err_tail 04:17까지 활동) | 18분 + 경고 "러너 응답 없음(Mac 잠자기?)" | **불일치(경고)** | 경고 문턱이 러너 heartbeat 주기(30분)보다 짧아 정상 상태에서 오경보 |
| 러너 버전 | v8.8.0 | v8.8.0 | 일치 | — |
| CI 큐·진행 | 대기 0 · 진행 0 (imac worker 0) | SH/SL/FH/FL 0 · 진행 0 | 일치 | — |
| CI 결과 | 오늘 머지 3건(fork #325·#327·#331) · #327 ✅ · open storeport #519 ✅ · **open fork #332 ❌ 2 failed (e2e case1 · playwright, 17:32Z)** | ciAlerts 없음 · lastCiByRepo 둘 다 success | **불일치** | ci-watch가 레포별 "마지막 완료 1건"만 보여 줘 열린 PR의 빨간 CI가 안 보임 (#332는 설계심 승인 전 머지 금지 시제품 PR) |

참고: Actions check-runs 직접 조회는 커넥터 권한(403)으로 불가 → CI 잡 수(6 vs 4)는 1차 검증 못 함, PR ci-summary 코멘트로만 대조.

### 말이 안 되는 조합

1. all.json `err_tail` 마지막에 "merge 연속 3회 실패 · needs_human=true"(04:12:53Z)인데 같은 파일 `git_state.needs_human=false` · ahead/behind 0 — 회복된 건지 값이 안 갱신된 건지 구분 불가
2. pipeline `M1-1201-E` · `R0-1201-E` = queued·started만 있고 done 없음 (started 이벤트 hub="?") — claims 는 손으로 쓴 done(at 끝 .000Z · runner 문구 없음). ci-watch는 claims 로 끝 시각을 잡아 화면은 맞지만 pipeline 원천이 비어 있음
3. all.json `hubs.m2.last_activity = null` 인데 M2-1201-A 가 오늘 18:11Z 에 실제로 돌고 done
4. all.json `claim_push_alert` = R0-1130-T blocked(11-30 05:29Z)가 23시간째 남아 있음 — 실제 claim 은 done
5. runner-status push "remote rejected (failed)" 03:59Z · 04:17Z 2회 — 이번엔 04:23 push 성공했지만 실패가 반복되면 러너 응답 나이가 실제보다 커 보임

### 고칠 것 (허브 발부는 메인 오케 창에서)

- ci-watch 러너 경고 문턱 — `heartbeat_ms`(30분)보다 짧은 기준으로 "응답 없음" 판정 → 문턱을 heartbeat_ms+여유로 (ci-watch 러너 경고 계산부)
- ci-watch "✔오늘 N" 라벨 — CI 잡 수인데 프롬프트 완료로 읽힘 · 6/4/2 불일치 → 라벨 분리(프롬프트 완료 17 / CI 잡) + 잡 수 계산 하나로 통일 (ci-watch todayStats · todayMachineStats)
- ci-watch CI 결과 — 열린 PR 중 ci-summary ❌ 인 것을 주의 칸에 표시 (현재 lastCiByRepo 마지막 1건만)
- hub-runner — 수동 claim(done) 시 pipeline done 이벤트 미기록 · started hub="?" (scripts/hub-runner.mjs pipeline 기록부)
- hub-runner — m2 last_activity 미갱신 · 해소된 claim_push_alert 미삭제 · err_tail needs_human 와 git_state 불일치 (scripts/hub-runner.mjs state 기록부)

## 오후 (16:41 WIB · 09:41Z 기준)

ci-watch 값 출처: `ci-watch-state` 브랜치 `state.json` (스냅샷 2026-12-01T09:41:55Z · v1.31 · all.json at 09:41:02Z 포함)
1차 출처: relay main `status/claims` 커밋 이력(11-30 17:00Z 이후) · `status/claims/M3-1201-D.json` · `status/pipeline/*-1201-*` · `status/ci-box/imac.json`(ts 09:36:18Z) + heartbeat 커밋(최신 09:37:00Z) · GitHub PR(storeport · fork · relay · sim-channel) open/오늘 merged + ci-summary 코멘트

결과: **일치 7 / 불일치 3** (+ 이상 조합 4)

| 항목 | 1차 출처 값 | ci-watch 값 | 판정 | 불일치 원인 추정 |
|---|---|---|---|---|
| 진행 중 프롬프트(러너 기준) | M0-1201-F(09:36Z~) · M1-1201-G(08:41Z~) · M2-1201-B(09:36Z~) = 3 | 진행 3 · 같은 3건 · M1-G 60분 빨강 | 일치 | M1-1201-G 는 1초 뒤 09:41:56Z timeout blocked claim — 스냅샷 시점 차이일 뿐 |
| claims "started" 미종결 수 | **4** (위 3 + **M3-1201-D** started 06:56:05Z · done/blocked 없음 · 리포트 커밋 없음 · pipeline 175B = 발부·시작만) | 화면 진행 3 · 내부 `claimStartedCount 4` · todayTimeline M3-1201-D endMs null | **불일치** | 러너(all.json m3.current=null)는 M3-D 를 잃어버렸는데 claim 은 started 로 2시간 45분째 남음 · 60분 상한 timeout 도 안 걸림 · ci-watch 는 4를 세고도 화면엔 안 띄움 |
| 허브별 상태 | 러너: m0·m1·m2 작업 · m3·r0 쉼 | m0·m1·m2 작업 · m3·r0 — | 일치 | (m3 은 claims 기준으론 열린 상태 — 위 항목) |
| 오늘 완료 프롬프트(ID 1201) | 22 (M0 5 · M1 6 · M2 1 · M3 5 · R0 5) | todayTimeline endMs 있는 것 22 | 일치 | — |
| 헤더 "✔오늘 6" / "오늘 완료 6" | 프롬프트 22 · CI 잡 mac-heavy 6 | 헤더 6 · 머신별 합 4잡(mbp 2 · imac 2) · mac-light 0인데 fork-light 풀 2잡 | **불일치(표기)** | 오전과 동일 — 미수정 · 라벨이 CI 잡인데 프롬프트로 읽히고 잡 수도 6/4 로 갈림 |
| 아이맥 heartbeat 나이 | 약 5분 (커밋 09:37:00Z · health=ok · listener 4 · worker 0 · 디스크 90GB) | 경고 없음 | 일치 | — |
| 러너 응답 나이 | 약 1분 (all.json at 09:41:02Z · claim push 09:41:56Z 성공) | "heartbeat 1분전" · 경고 없음 | 일치 | 오전 오경보는 이번엔 재현 안 됨(문턱 수정 여부는 미확인) |
| 러너 버전 | v8.8.0 (claims note) | v8.8.0 | 일치 | — |
| CI 큐·진행 | 대기 0 · 진행 0 (imac worker 0 · 오늘 storeport 머지 0) | SH/SL/FH/FL 0 · 진행 0 · runners 8 online | 일치 | — |
| CI 결과 | 오늘 머지 3건(fork #331·#325·#327) · #327 ✅ · open storeport #519 ✅ · **open fork #332 ❌ 2 failed 여전히** | ciAlerts 없음 · lastCiByRepo storeport runner-watch ✅ · fork ci-summary ✅ | **불일치** | 오전과 동일 — 열린 PR 빨간 CI 미표시 · storeport "오늘 완료" 줄이 PR CI 가 아니라 예약 워크플로(runner-watch) |

참고: check-runs 직접 조회는 여전히 커넥터 403 → CI 잡 수는 PR 코멘트로만 대조.

### 말이 안 되는 조합

1. **M3-1201-D 고아 claim** — started(06:56Z, model=opus) 뒤 2시간 45분 무소식 · 러너 m3 은 쉼 · 그 사이 M3-1201-E·F 가 같은 허브에서 시작·완료됨(07:56Z~09:00Z) → "허브는 한 번에 1개"인데 M3 에 started 가 2개 겹친 기록
2. all.json `claim_push_alert` = R0-1130-T blocked(11-30 05:29Z) — 오전에 이어 28시간째 그대로
3. all.json `hubs.m1.last_activity` 08:03:40Z · `m0.last_activity` 09:24:15Z — 현재 작업 시작 시각(08:41Z · 09:36Z)보다 이전 · last_activity 가 "작업 끝" 때만 갱신되는 것으로 보임(라벨과 의미 불일치)
4. MBP 메모리 used 15.84/16GB · swap 7.07GB 인데 pressure "normal" — 오늘 피크 15.89GB · 허브 3개 동시(opus 1) 중 · 경고 안 뜸

### 고칠 것 (허브 발부는 메인 오케 창에서)

- **[신규] hub-runner 고아 claim 정리** — 러너가 잃어버린 started claim(M3-1201-D)이 timeout 도 done 도 없이 남음 → 러너 기동/틱마다 "claims started 인데 hubs.current 아님" 을 찾아 blocked(orphan) 로 닫기 (scripts/hub-runner.mjs claim·watchdog 부)
- **[신규] ci-watch 진행 칸** — `claimStartedCount`(4)와 진행 목록(3)이 다르면 차이 항목을 주의로 표시 (ci-watch pipelinePrompts 계산부)
- [오전 이월] ci-watch "✔오늘 N" 라벨 분리 + 잡 수 계산 통일 (todayStats · todayMachineStats · mac-light 분류)
- [오전 이월] ci-watch 열린 PR ci-summary ❌ 표시 (fork #332) · "오늘 완료" CI 줄에서 예약 워크플로 제외 (lastCiByRepo)
- [오전 이월] hub-runner 해소된 claim_push_alert 미삭제 · last_activity 의미 정리 (scripts/hub-runner.mjs state 기록부)
- [관찰] MBP 메모리 압박 판정 — swap 7GB 에도 normal → 문턱 점검 (hub-runner mem 수집부)

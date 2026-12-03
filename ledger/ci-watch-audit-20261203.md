# ci-watch 직접 검증 — 2026-12-03

## 오전 (11:42 WIB · 04:42Z 기준)

ci-watch 값 출처: `ci-watch-state` 브랜치 `state.json` (스냅샷 _fetchedAt 2026-12-03T04:41:42Z · **v1.29** · allJson at 04:41:39Z 포함)
1차 출처: relay main `status/claims` 커밋 이력(12-02 17:00Z 이후 전부) · `status/pipeline/*-1203-*.jsonl` · `status/ci/2026-12-03.jsonl` · `status/ci-box/imac.json`(ts 04:38:04Z · heartbeat 커밋 04:39:01Z) · `runner-status/all.json`(at 04:42:18Z) · `scripts/tower.mjs`(CI_WATCH_VERSION 1.36) · GitHub PR(오늘 머지 15건 · open storeport #534·#530·#519 · fork #332 · relay #147·#148·#149) + storeport #534 · fork #334 ci-summary 코멘트

결과: **일치 5 / 불일치 7** (+ 이상 조합 7)

| 항목 | 1차 출처 값 | ci-watch 값 | 판정 | 불일치 원인 추정 |
|---|---|---|---|---|
| 진행 중 프롬프트(러너 기준) | 스냅샷 시각 2건 — M1-1203-G(04:33Z) · R0-1203-G(04:33Z · 04:42:08Z done) | 진행 2 · 같은 2건 · claimStartedCount 2 | 일치 | — |
| 허브별 상태 | m1·r0 작업 중 · m0·m2·m3 쉼 · 큐 대기 없음 | m1·r0 허브작업 · 나머지 — · hubPending 전부 빈칸 | 일치 | — |
| claims "started" 미종결(오늘 이외) | **M3-1201-D**(12-01 06:56Z · 약 46시간째) + 11월 고아 started 80건 | 표시·주의 없음 | **불일치** | 이월 — 날짜 밖 미종결 claim 을 세지 않음 · 러너도 정리 안 함 |
| 허브 모델 표시 | claim started 메모: R0-1203-G **opus** · M0-1203-C·D **sonnet** · M2-1203-A **opus** / done 메모: R0-1203-G sonnet · M0-1203-C·D opus | all.json·timeline: R0-1203-G sonnet · M0 전부 opus · M2-1203-A sonnet | **불일치** | 이월 — 러너가 started 와 done 에 서로 다른 model 값을 적음 · ci-watch 는 done/all.json 쪽을 믿음 |
| 오늘 완료 프롬프트 (00:00 WIB 이후 종료) | **33 done + 1 blocked**(M1-1202-K timeout) — 1202 ID 7건(M0-J · M1-J · M2-O·P · R0-O·P·Q) + 1203 ID 26건 | todayTimeline 종료 **22건** | **불일치** | ① "오늘"을 ID 날짜로 거름(1202 ID 7건 누락 · 이월) ② started 이벤트가 없는 1203 프롬프트 4건(M0-1203-A · M1-1203-A · M3-1203-C · R0-1203-F)이 timeline 에서 빠짐 |
| 아이맥 heartbeat 나이 | 약 4분 (ts 04:38:04Z · health=ok · listener 4 · worker 0 · 디스크 93GB · 메모리 여유 56%) | 경고 없음 | 일치 | — |
| 러너 응답 나이 | 1분 미만 (all.json at 04:42:18Z · last_error 없음 · git_state 정상) | runnerAlerts 에 러너 끊김 경보 없음 | 일치 | — |
| 러너·ci-watch 버전 | 러너 v8.8.0 · ci-watch(tower) 최신 **v1.36** (relay main · 오늘 10:04 WIB 수정) | runner v8.8.0 · state.json 은 **v1.29** 가 씀 · versionNote "최신 내용 다름 — Ctrl+C 후 재시작" | **불일치** | Mac 에서 구버전 ci-watch 프로세스가 계속 state.json 을 씀 (어제 오전과 같은 역행 · 오후 v1.31 복귀 뒤 다시 v1.29) · tower 이름 변경(#140) 뒤 새 프로세스로 안 갈아탄 것으로 추정 |
| CI 큐·진행 | 대기 0 · 진행 0 (all.json heavy/light in_progress 빈칸 · ci_runners 8대 busy=false · imac worker 0) | runState 에 **fork #312 e2e·unit-tests 2잡 진행 5204분** · ciAlerts "잡 5204분 경과 (#312)" | **불일치** | 유령 잡 재발 — #312 는 11-29 머지 · v1.29 의 오래된 runState 로직 (어제 오후 v1.31 에서는 사라졌던 것) |
| 오늘 CI 잡 수 | 오늘 storeport 머지 CI(17:52Z) 6잡 + #533 6잡 + **#534 7잡(04:17~04:33Z · heavy-mac-pos ❌)** + fork #334 9잡(playwright ❌) + fork main 머지 CI | status/ci jsonl 12줄(storeport 2회분만) · mac-heavy 4 · mac-light 8 · **fork 0** · light 성공률 75% | **불일치** | CI 잡 수집기가 fork 잡과 storeport #534 를 안 적음 · light 성공률 75% 는 heavy-cloud **skipped 2건을 실패로 계산** |
| CI 결과 | open: storeport **#534 ❌**(heavy-mac-pos · pos-integration 실패 · 04:33Z) · #519 ✅ · fork **#332 ❌**(11-30 이후 그대로) / 오늘 머지: storeport #533 ✅ · #531 · #528 · #527 · **fork #334 — PR CI playwright ❌ 인 상태로 03:58:52Z 머지** · relay 10건 | lastCiByRepo storeport **success** 04:33:20Z · fork **success** 04:09:23Z (둘 다 ci-summary 워크플로 자체 성공) · #534·#332 빨간 CI 미표시 | **불일치** | "마지막 CI"를 ci-summary 워크플로의 성공으로 봄 — 그 워크플로는 결과 코멘트만 쓰므로 PR CI 가 ❌ 여도 success · 열린 PR 빨간 CI 안 보임(이월) |
| main CI 경보 | fork #334 머지 직후 같은 코드의 playwright ❌ → main 2a1d532(03:58:52Z) CI 실패 정황 (main run 자체는 커넥터 403 으로 직접 확인 불가) | runnerAlerts "agilo-medusa-pos-fork main CI 실패 · 2a1d532 · 43분 전 — 다음 PR 머지 금지" | 일치 | — (경보 자체는 맞음) |

참고: Actions check-runs·combined status 직접 조회는 여전히 커넥터 403 → 잡 단위 대조는 PR ci-summary 코멘트와 relay jsonl 로만.

### 말이 안 되는 조합

1. **fork #334 가 빨간 CI 로 머지됨** — PR head 244792a 의 playwright ❌(03:59Z 확정)인데 03:58:52Z 머지 → main CI 실패 → "다음 PR 머지 금지" 경보. 머지 시점에 CI 가 아직 안 끝났거나 실패를 보지 않고 머지한 것으로 보임 (fork 에는 storeport 같은 main-ci-green 머지 규칙 없음)
2. **같은 화면 안 모순** — lastCiByRepo fork = success(04:09Z) 인데 runnerAlerts 는 fork main CI 실패 · storeport = success 인데 #534 는 ❌
3. ci-watch 버전 역행 재발 — 어제 오후 v1.31 → 오늘 v1.29 (최신 v1.36) · 유령 #312 도 함께 재발
4. pipeline started 이벤트 hub="?" — 오늘 프롬프트 파일 28개 (이월)
5. pipeline·claims 에 started 없이 report/done 만 있는 프롬프트 5건 — M0-1203-A · M1-1203-A · M3-1203-C · R0-1203-F · R0-1202-P
6. **시간 역순** — CI jsonl heavy-cloud(skipped) 줄 completed_at 이 started_at 보다 1초 앞 (17:52:47 → 17:52:46 · 03:01:24 → 03:01:23)
7. all.json claim_push_alert = R0-1130-T(11-30) 5일째 그대로 · git_state 는 정상 (이월)

### 고칠 것 (허브 발부는 메인 오케 창에서)

- **[신규·급] fork main CI 빨강** — #334 가 playwright ❌ 로 머지 → main 2a1d532 빨강 · 다음 fork PR 머지 전에 수정 필요 (fork playwright 테스트 · #334 영수증 번호 변경과 기대값)
- **[신규] storeport #534 CI ❌** — heavy-mac-pos · pos-integration 실패 (M0-1203-F Xendit 실환불 · R0-1203-G REQUEST_CHANGES 와 같이 처리)
- **[신규] fork 에 main-ci-green 머지 규칙 추가 검토** — storeport 처럼 PR CI 가 초록일 때만 머지 (GitHub ruleset · 오케 머지 절차)
- **[이월·재발] ci-watch 버전 역행** — v1.29 가 state.json 을 씀 → Mac 의 옛 ci-watch 프로세스 끄고 tower v1.36 하나만 (launchd·기동 스크립트 · 이중 실행 방지)
- **[이월·재발] 유령 잡 #312** — v1.36 로 갈아타면 사라지는지 확인 · 아니면 runState 만료 (tower runState 계산부)
- **[신규] lastCiByRepo 가 ci-summary 워크플로 성공을 CI 성공으로 봄** — ci 워크플로(PR CI) 결론 기준으로 (tower lastCiByRepo)
- **[신규] CI 잡 수집이 fork 잡·storeport #534 누락** · skipped 를 실패로 계산 (hub-runner ci 수집부 · 성공률 계산)
- **[신규] started 이벤트 없이 done 된 프롬프트 timeline 누락** — started 없으면 queued/report 시각으로 대체 (tower todayTimeline · hub-runner started 기록)
- [이월] "오늘" = ID 날짜 → WIB 자정 기준 종료 시각 (tower todayTimeline)
- [이월] 고아 claim M3-1201-D(46시간째) 정리 + 날짜 밖 미종결 claim 주의 표시
- [이월] 모델 이중 기록 (started ≠ done ≠ all.json) (scripts/hub-runner.mjs)
- [이월] 열린 PR ci-summary ❌ 표시 (fork #332 · storeport #534)
- [이월] pipeline hub="?" · claim_push_alert 미삭제 · jsonl 시간 역순 (scripts/hub-runner.mjs)

## 오후 (16:42 WIB · 09:42Z 기준)

ci-watch 값 출처: `ci-watch-state` 브랜치 `state.json` (_fetchedAt 09:41:47Z · **여전히 v1.29** · allJson at 09:41:40Z)
1차 출처: relay main `status/claims` 커밋 이력(04:40Z 이후 76커밋) + `status/claims/R0-1203-J.json` · `status/ci/2026-12-03.jsonl` · `status/ci/runner-restarts-2026-12-03.jsonl` · `status/ci-box/imac.json`(ts 09:38:26Z · heartbeat 커밋 09:39:05Z) · `status/hubs.json` · `runner-status/all.json`(at 09:41:40Z) · GitHub PR(storeport #535·#534 · fork #336·#337~#340 · relay #147~#161) ci-summary·리뷰 코멘트

결과: **일치 7 / 불일치 7** (+ 이상 조합 8)

| 항목 | 1차 출처 값 | ci-watch 값 | 판정 | 불일치 원인 추정 |
|---|---|---|---|---|
| 진행 중 프롬프트 | 0건 (마지막 started M2-1203-O 09:27:39Z → 09:39:09Z done · 이후 started 없음) | 진행 0 · claimStartedCount 0 | 일치 | — |
| 허브별 상태 | m0·m1·m2·m3·r0 전부 쉼 (all.json current 전부 null) · 큐 대기 없음 | 전부 — · hubPending 빈칸 | 일치 | — |
| 막힌(blocked) 프롬프트 | **R0-1203-J blocked · blocked_by=kyu** (06:02:57Z · pane busy 재시도 소진 · 이후 재발부 없음 · r0 3시간 40분째 쉼) | 표시·주의 없음 | **불일치** | ci-watch 가 blocked claim 을 화면에 안 올림 (진행·완료만 셈) |
| 오늘 완료 프롬프트 | **약 71 done + 2 blocked** (오전 33 + 오후 38 · blocked M1-1202-K·R0-1203-J) | todayTimeline **57건** | **불일치** | ① 1202 ID 7건 누락(이월) ② started 없는 1203 6건 누락(M0-A·M1-A·M1-I·M2-F·M3-C·R0-F) ③ **started 가 있는데도 빠진 2건** M1-1203-L(08:08→08:12Z) · M2-1203-N(09:11→09:13Z) — 원인 미상 |
| 허브 모델 표시 | started 메모: M0-1203-I·J·K·L **sonnet** · M1-1203-J · M3-1203-F·G·I·N **opus** | timeline: M0 전부 opus · M1·M3 전부 sonnet | **불일치** | 이월 — started 와 done/all.json 모델 값이 다름 |
| 아이맥 heartbeat 나이 | 약 3분 (ts 09:38:26Z · health=ok · listener 4 · worker 0 · 디스크 88GB) | 경고 없음 | 일치 | — |
| 러너 응답 나이 | 1분 미만 (all.json at 09:41:40Z · last_error 없음 · git_state 정상) | heartbeat 0분전 · 러너 경보 없음 | 일치 | — |
| 러너·ci-watch 버전 | 러너 v8.8.0 · tower 최신 **v1.38 이상** (relay #150 v1.38 → #151·#152 추가 머지) | **v1.29** · versionNote "최신 내용 다름" | **불일치** | 오전과 같음 — 옛 ci-watch 프로세스가 아직 state.json 을 씀 |
| CI 대기(큐) | **fork #336 CI 04:48Z 부터 · storeport #535 ci 05:55Z 부터 ⏳ (약 5시간)** · ci_runners 8대 전부 online·busy=false | 대기 fork#336 294분 · storeport#535 225분 · "CI 멈춤 의심" 경보 | 일치 | — (경보 맞음 · 원인은 아래 이상 조합 1) |
| CI 진행 | 진행 0 (ci_runners busy 0 · imac worker 0 · all.json in_progress 빈칸) | runState 에 **fork #312 e2e·unit-tests 진행 5504분** · "잡 5504분 경과" 경보 | **불일치** | 유령 잡 #312 (이월 · v1.29 runState) |
| 오늘 CI 잡 수 | 오전 이후 storeport #534 재실행 7잡(heavy-mac-pos 15분46초 ✅) + fork #337·#338·#339·#340 PR CI·머지 CI(#340 만 8잡 · playwright 7분12초) 등 **수십 잡** | mac-heavy 4 · mac-light 8 (**오전과 숫자 똑같음**) · jsonl_added 0 | **불일치** | CI 잡 수집이 03:01Z 이후 멈춤 — jsonl 마지막 줄 03:01:23Z · fork 잡은 오늘 0건 |
| CI 결과 | 오늘 머지 storeport #534 ✅(05:34Z 재실행 초록 → 05:42Z 머지) · fork #337·#338·#339·#340 · #340 ✅ all green · relay 10건 / open storeport #535 ⏳(+R0 REQUEST_CHANGES) · #530 · fork #336 ⏳ · relay #158·#160·#161 | lastCiByRepo storeport success 08:58Z · fork success 08:13Z | 일치 | 결과는 맞음 · 단 근거가 여전히 ci-summary 워크플로(이월) |
| main CI 경보 | fork #340(master CI 수정 · PR CI 전부 초록)이 08:02Z 머지 → 오전 빨강 원인 해소 | runnerAlerts 비어 있음 | 일치 | — |
| 러너 재시작 실패 | all.json gh_runner_alert 09:28:46Z — mac-heavy svc.sh stop·start **2회 연속 실패** (runner-restarts jsonl 에는 기록 없음) | 표시 없음 | **불일치** | ci-watch 가 gh_runner_alert 를 안 읽음 · 러너도 jsonl 에 안 남김 |

참고: Actions check-runs 직접 조회는 계속 커넥터 403 → PR ci-summary 코멘트 기준.

### 말이 안 되는 조합

1. **러너 8대가 놀고 있는데 heavy 잡 2개가 5시간 대기** — 두 PR(fork #336 · storeport #535)이 바로 "heavy iMac 우선" 라우팅을 바꾸는 M1-1203-G PR 자신 → 바뀐 runs_on 라벨을 받을 러너가 없어 영원히 대기하는 것으로 추정 · 워치독은 러너 탓으로 보고 svc 재시작을 시도하다 2회 실패. storeport #535 는 R0 리뷰 REQUEST_CHANGES(필수 체크명 heavy-mac-pos/cd 가 사라져 머지 후 전 PR 막힘)도 걸려 있음
2. **같은 화면 모순** — ci-watch 머리줄 "진행 0" 인데 CI 큐 칸에는 iMac 에서 #312 가 돌고 있다고(⠋) 표시
3. 머리줄 "✔오늘 12" 는 CI 잡 수인데 "오늘 완료 12" 제목으로 붙어 프롬프트 완료 수(약 71)로 읽힘
4. iMac load_1 13.5 인데 CI worker 0 · 진행 0 (CI 외 무거운 일이 iMac 에서 돌고 있음)
5. MBP 메모리 used 15.83/16GB · swap 15.6GB 인데 pressure "normal"
6. relay `status/hubs.json` 은 6허브(n0·t0·m0·k0·k1·k2)만 — 실제 쓰는 m1·m2·m3·r0 없음 · 러너 로그는 "10 hubs rewritten" 인데 auto 커밋 "(6 hubs · K1-0915-D)" 가 다시 덮는 것으로 보임
7. M0-1203-M 은 elapsed=60m(실행 상한) 도달 → "복구 shell-pane" 으로 done 처리 · timeline 에선 정상 완료처럼 보임
8. 시간 역순 이월 — CI jsonl skipped 줄 completed < started · runner-restarts jsonl 23:19Z 줄이 23:13Z 줄 앞 · claim_push_alert R0-1130-T 그대로

### 고칠 것 (허브 발부는 메인 오케 창에서)

- **[신규·급] heavy CI 5시간 정체** — fork #336 · storeport #535 (M1-1203-G 라우팅 PR) 의 runs_on 라벨과 실제 러너 라벨 대조 · 필요하면 두 PR CI 취소 (route-heavy.sh · route-fork.sh · ci.yml)
- **[신규·급] R0-1203-J blocked(blocked_by=kyu)** — pane busy 로 3시간 40분째 멈춤 · 재발부 또는 폐기 결정 필요
- **[신규] ci-watch 가 blocked claim · gh_runner_alert 를 안 보여줌** (tower 주의 칸)
- **[신규] CI 잡 수집 03:01Z 이후 멈춤** (jsonl_added 0 · hub-runner ci 수집부)
- **[신규] started 있는데 timeline 누락 2건** M1-1203-L · M2-1203-N (tower todayTimeline)
- **[신규] relay status/hubs.json 6허브만** — K1-0915-D auto 빌더가 m1·m2·m3·r0 를 빼고 덮어씀 (status 빌드 워크플로)
- **[신규] svc 재시작 실패가 runner-restarts jsonl 에 안 남음** (hub-runner gh-watchdog)
- [이월·재발] ci-watch v1.29 → 최신 tower 하나만 기동 (Mac launchd·기동 스크립트)
- [이월] 유령 잡 #312 · "진행 0" 과 CI 큐 ⠋ 모순 (tower runState)
- [이월] 오늘 = ID 날짜 · started 없는 프롬프트 누락 (tower todayTimeline)
- [이월] 모델 이중 기록 · lastCiByRepo ci-summary 근거 · jsonl 시간 역순 · claim_push_alert (hub-runner.mjs · tower)

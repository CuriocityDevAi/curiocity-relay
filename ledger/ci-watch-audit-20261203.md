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

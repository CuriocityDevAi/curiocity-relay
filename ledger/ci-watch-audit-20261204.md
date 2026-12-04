# ci-watch 직접 검증 — 2026-12-04

## 오전 (11:42 WIB · 04:42Z 기준)

ci-watch 값 출처: `ci-watch-state` 브랜치 `state.json` — **마지막 스냅샷 커밋 2026-12-03T18:02:30Z (01:02 WIB) · 이후 갱신 없음 = 약 10시간 40분 멈춤** · v1.29 · 안에 든 allJson at 18:01:30Z · 러너 pid 78011
1차 출처: relay main 커밋 이력(12-03 17:00Z 이후 전부 · claims started/done 메시지) · `status/ci-box/imac.json`(ts 04:36:38Z · heartbeat 커밋 04:37:41Z) · `runner-status/all.json`(at 04:41:33Z · pid 19427 · v8.8.2) · GitHub PR(오늘 머지 storeport #539 · open storeport #538·#530 · fork #336·#332 · relay #173·#174 · test-portal #144) ci-summary 코멘트

결과: **일치 4 / 불일치 8** (+ 이상 조합 5)

| 항목 | 1차 출처 값 | ci-watch 값 | 판정 | 불일치 원인 추정 |
|---|---|---|---|---|
| 진행 중 프롬프트 | **1건** — M3-1204-A (token-meter 복구 · 04:29:37Z started · model=sonnet) | 진행 0 · claimStartedCount 0 | **불일치** | 스냅샷 멈춤 (01:02 WIB 이후 안 씀) |
| 허브별 상태 | m3 작업 중 · m0·m1·m2·r0 쉼 · 큐 대기 없음 | 전부 — | **불일치** | 스냅샷 멈춤 |
| 오늘 완료 프롬프트 (00:00 WIB 이후) | **6 done · 0 blocked** — M2-1204-A(02:53Z) · M1-1204-A(04:02Z) · M2-1204-B · R0-1204-A(04:21Z) · M0-1204-A(04:30Z) · M2-1204-C(04:32Z) | 오늘 완료 0 · todayTimeline 비어 있음 | **불일치** | 스냅샷 멈춤 (오늘 활동이 전부 멈춘 뒤에 일어남) |
| 허브 모델 표시 | started 메모와 done 메모가 오늘 6건 모두 같음 (M0-1204-A opus · 나머지 sonnet) · all.json m3 sonnet = started 와 같음 | (스냅샷에 오늘 프롬프트 없음) | — | 판정 제외 · 참고: 어제까지의 started≠done 모델 이중 기록은 오늘 건에서는 재현 안 됨 |
| 아이맥 heartbeat 나이 | 약 5분 (ts 04:36:38Z · health=ok · listener 4 · worker 1 · 디스크 86GB · 업타임 8.5일 = iMac 은 재부팅 안 함) | 경고 없음 | 일치 | — (결과만 맞음 · 값은 멈춘 시각 기준) |
| 러너 응답 나이 | 1분 미만 (all.json at 04:41:33Z · **pid 19427** · last_error 없음 · git 정상) | "heartbeat 1분전" · **pid 78011** · at 12-03 18:01Z | **불일치** | MBP 재부팅(handoff-20261204 "재부팅 복구")으로 러너는 새 pid 로 다시 떴지만 ci-watch 는 다시 안 뜸 → 10시간 전 값을 "1분전"으로 보여줌 |
| 러너·ci-watch 버전 | 러너 v8.8.2 · tower 최신은 v1.38 이상 | runner v8.8.2 · ci-watch **v1.29** · "최신 내용 다름" | **불일치** | 이월 — 옛 v1.29 가 스냅샷을 쓰다가 그나마 멈춤 |
| CI 대기(큐) | 0 (heavy·light queued 0) | 0 | 일치 | — |
| CI 진행 | storeport **main** heavy-mac-cd 진행 1분 (#539 머지 CI · iMac heavy · imac.json worker 1 · 그 앞 heavy-mac-pos 04:24Z 시작) | **fork #312 e2e·unit-tests 6004분** 진행 · "잡 6004분 경과" 주의 | **불일치** | 유령 잡 #312 (이월) + 스냅샷 멈춤 |
| 오늘 CI 잡 수 | all.json today: mac-heavy 5 (성공 80%) · mac-light 8 (100%) · cloud 1 (run 0분 · 성공 0%) | 전부 0 | **불일치** | 스냅샷 멈춤 · cloud 1 은 heavy-cloud skipped 를 셈(이월) |
| CI 결과 | 오늘 머지 storeport **#539 ✅ all green**(04:23:35Z) / open storeport **#538 ❌**(feature-map-check 미분류 파일 2개 · 12-03 15:40Z) · fork **#336 ❌**(playwright · 12-03 10:04Z) · #332 ❌(이월) | lastCiByRepo storeport success 16:29Z(ci-summary) · fork failure 16:12Z(e2e-cd-pos) · 열린 PR 빨강 미표시 | **불일치** | 스냅샷 멈춤 + 열린 PR ci-summary ❌ 미표시(이월) + ci-summary 워크플로 근거(이월) |
| main CI·러너 경보 | gh_runner_alert null · last_error null · main CI 빨강 정황 없음 | runnerAlerts 비어 있음 | 일치 | — |
| claim_push_alert | R0-1130-T (11-30) 그대로 | 같음 | 일치 | — (값은 같음 · 경보 자체가 낡음은 이상 조합 4) |

참고: Actions check-runs 직접 조회는 커넥터 403 이 이어져 PR ci-summary 코멘트와 all.json 으로만 대조.

### 말이 안 되는 조합

1. **ci-watch 가 10시간 40분째 멈췄는데 화면은 "heartbeat 1분전" · 경고 없음** — 스냅샷이 자기 나이를 검사하지 않아 낡은 값을 최신처럼 보여줌. 웹 화면을 보는 사람은 01:02 시각 표시 말고는 알 길 없음
2. 같은 스냅샷 안 모순 이월 — 머리줄 "진행 0" 인데 CI 큐 fork-heavy·fork-light 칸에 #312 ⠋ 진행 표시
3. all.json today cloud jobs 1 · run 0분 · 성공 0% 인데 cloud_today 0 — skipped heavy-cloud 를 실패한 클라우드 잡으로 셈 (이월)
4. claim_push_alert R0-1130-T 4일째 그대로 · git_state 는 정상 (이월)
5. relay `status/hubs.json` — 러너 로그는 "10 hubs rewritten" 인데 auto 커밋 "(6 hubs · K1-0915-D)" 가 오늘도 4회(00:09·00:10·01:25·03:41·04:19Z) 다시 덮음 (이월)

### 고칠 것 (허브 발부는 메인 오케 창에서)

- **[신규·급] ci-watch 스냅샷 멈춤** — MBP 재부팅 뒤 ci-watch-web 이 안 뜸 · 최신 tower 로 다시 띄우고 launchd 등록으로 재부팅 후 자동 기동 (Mac launchd · ci-watch 기동 스크립트)
- **[신규] 스냅샷 나이 경고** — state.json _fetchedAt 이 10분 이상 지나면 화면 맨 위 빨강 "갱신 멈춤 N분" · runner pid 가 all.json 과 다르면 경고 (tower 머리줄 · ci-watch-web)
- **[신규] storeport #538 CI ❌** — feature-map-check: `apps/commerce-core/src/api/admin/sim-clock/route.ts` · `docs/ops/ruleset-main-ci-green.md` 가 docs/feature-map.yaml 에 미분류 (M0-1203-Y)
- **[이월] fork #336 CI ❌** (playwright · M1-1203-G 라우팅 PR · 12-03 10:04Z 이후 그대로)
- [이월·재발] ci-watch v1.29 → 최신 tower 하나만 (위 재기동 때 같이)
- [이월] 유령 잡 #312 · "진행 0" 과 CI 큐 ⠋ 모순 (tower runState)
- [이월] 열린 PR ci-summary ❌ 표시 (storeport #538 · fork #336·#332) · lastCiByRepo ci-summary 근거 (tower)
- [이월] skipped heavy-cloud 를 cloud 잡·실패로 계산 (hub-runner ci 수집부)
- [이월] hubs.json 6허브 덮어쓰기 (K1-0915-D status 빌드 워크플로) · claim_push_alert R0-1130-T 미삭제 (hub-runner.mjs)

## 오후 (16:41 WIB · 09:41Z 기준)

ci-watch 값 출처: `ci-watch-state` 브랜치 `state.json` — 스냅샷 커밋 **09:41:31Z (갱신 정상 · 나이 0분)** · tower **v1.39** · allJson at 09:39:48Z · pid 79536 · `_runnerPidMismatch: false`
1차 출처: relay main claims 커밋(12-03 17:00Z 이후 전부 · started 15 / done 15 / blocked 0) · `status/pipeline/*-1204-*.jsonl` 15개 · `status/ci-box/imac.json`(ts 09:36:30Z · heartbeat 커밋 09:37:11Z) · `runner-status/all.json`(at 09:41:10Z · pid 79536 · **v8.8.3**) · GitHub PR(오늘 머지 storeport #539 · relay #173·#174·#175·#177·#178·#179 · test-portal #144 / #538 은 머지 없이 닫힘(#539 로 대체) / open fork #336·#332 · storeport #530) ci-summary 코멘트

결과: **일치 10 / 불일치 5** (+ 이상 조합 5) — 오전 급한 문제(스냅샷 멈춤·pid 어긋남·유령 잡 #312·버전 v1.29)는 전부 해소 (M3-1204-B · relay #175 자동 기동, 러너 v8.8.3 재기동)

| 항목 | 1차 출처 값 | ci-watch 값 | 판정 | 불일치 원인 추정 |
|---|---|---|---|---|
| 진행 중 프롬프트 | 0 (마지막 claim = R0-1204-C done 06:26Z · 이후 started 없음 · all.json hubs current 전부 null) | 진행 0 · claimStartedCount 0 | 일치 | — |
| 허브별 상태 | m0·m1·m2·m3·r0 전부 쉼 · 큐 대기 없음 | 허브 큐 전부 — · hubPending 비어 있음 | 일치 | — |
| 오늘 완료 프롬프트 (00:00 WIB 이후) | **15 done · 0 blocked** (m0 1 · m1 3 · m2 5 · m3 3 · r0 3) · pipeline jsonl 15개 | todayTimeline 15건(허브별 수·시작/끝 시각 claims 와 같음) | 일치 | — |
| 머리줄 "✔오늘" 숫자 | 프롬프트 완료 15 | **✔오늘 22** · "오늘 완료 22" 절 안에는 CI 2줄만 | **불일치** | 22 = 프롬프트 15 + 다른 것(오늘 mac-heavy 잡 7 또는 머지 PR 수) 합산 추정 · 라벨과 내용이 안 맞음 |
| 아이맥 heartbeat 나이 | 약 5분 (ts 09:36:30Z · health=ok · listener 4 · worker 0 · 디스크 86GB) | 경고 없음 | 일치 | — |
| 러너 응답 나이 | 1분 미만 (at 09:41:10Z · pid 79536 · last_error 없음 · git 정상) | "heartbeat 2분전" · pid 79536 | 일치 | — (스냅샷 시각 기준 1.7분) |
| 러너·ci-watch 버전 | 러너 v8.8.3 (#178 머지 06:50Z 뒤 재기동) | runner v8.8.3 · tower v1.39 | 일치 | — |
| 스냅샷 신선도 | 커밋 09:41:31Z | _fetchedAt 09:41:31Z | 일치 | — (오전 멈춤 해소) |
| CI 대기·진행 | heavy·light queued 0 · in_progress 0 · iMac worker 0 · heavy_busy 0 | CI 큐 0 · runState 비어 있음 · 진행 0 | 일치 | — (유령 #312 사라짐) |
| 오늘 CI 잡 수 | all.json today: mac-heavy **7** + mac-light **13** = **20** | 화면 "오늘 처리(잡)" MBP 5 + iMac 8 = **13** (풀별: SH 6 · SL 6 · FH 1) | **불일치** | 집계 출처 다름 — all.json 은 라벨별(runner-watch 같은 감시 워크플로 light 잡 포함 추정), 화면은 머신·풀별 ci-history 로 셈 |
| 클라우드 잡 | 실제 클라우드 실행 0 · 단 all.json today cloud jobs **2** · 성공 0% · run 0분 | 클라우드 0건 $0.00 | **불일치** (이월) | all.json 이 skipped heavy-cloud 를 클라우드 잡으로 셈 — 화면 0 이 실제와 맞음 · 1차 원천 쪽 버그 |
| 열린 PR CI 결과 | fork **#336 ❌** (playwright 7m17s · 12-03 10:04Z 그대로) · #332 ❌(이월) | 열린 PR 빨강 표시 없음 · 주의 0 | **불일치** (이월) | 열린 PR ci-summary ❌ 를 안 읽음 |
| storeport 최근 CI | 마지막 PR CI = **#539 ✅ all green 04:23Z** | lastCiByRepo storeport = **runner-watch** success 07:43Z | **불일치** (이월) | 감시용 워크플로(runner-watch)를 CI 결과로 표시 — ci-summary/ci 워크플로 근거여야 함 |
| fork 최근 CI | fork main 오늘 커밋 없음 · check-runs 조회 커넥터 403 | e2e-cd-pos failure 03:43Z | 판정 제외 | 확인 불가 — 예약 실행(e2e-cd-pos) 실패로 보이나 1차 출처로 못 봄 · 주의 칸에 안 뜸 |
| 러너·CI 경보 | gh_runner_alert null · ci alerts [] · 러너 8대 online · busy 0 | runnerAlerts·ciAlerts 비어 있음 | 일치 | — |
| claim_push_alert | R0-1130-T (11-30) 그대로 | 같음 | 일치 | — (경보 자체가 낡음은 이상 조합 3) |

### 말이 안 되는 조합

1. 머리줄 **"✔오늘 22"** 인데 오늘 끝난 프롬프트는 15 · 그 아래 "오늘 완료 22" 절에는 CI 결과 2줄만 — 숫자 뜻이 화면에서 안 보임
2. all.json `today.cloud` jobs 2 · 성공 0% 인데 `cloud_today` 0 · 클라우드 실행 0 (skipped 를 실패로 셈 · 이월)
3. claim_push_alert R0-1130-T 5일째 그대로 · git_state 는 정상 (이월)
4. all.json err_tail 마지막 줄 "state.json push 1차 실패 · runner-status remote rejected" (09:29Z) — 다음 push(09:41Z) 성공으로 실제 피해 없음 · 화면 경고 없음은 맞음 (참고)
5. relay `status/hubs.json` — auto 커밋 "(6 hubs · K1-0915-D)" 가 오후에도 계속 덮음 (06:50Z · 09:11Z · 이월)

### 고칠 것 (허브 발부는 메인 오케 창에서)

- **[신규] "✔오늘" 숫자 라벨** — 프롬프트 완료 수만 쓰거나 "프롬프트 15 · 잡 7"처럼 나눠 표시 (tower 머리줄·오늘 완료 절)
- **[신규] 오늘 CI 잡 수 두 집계 통일** — 화면 13 vs all.json 20 · 감시 워크플로(runner-watch) 제외 기준 하나로 (tower todayMachineStats · hub-runner ci 수집부)
- [이월] fork #336 CI ❌ (playwright) · #332 ❌ — 열린 PR ci-summary ❌ 화면 표시 (tower)
- [이월] lastCiByRepo 가 runner-watch 를 CI 결과로 씀 → ci 워크플로/ci-summary 기준 (tower)
- [이월] skipped heavy-cloud 를 cloud 잡·실패로 계산 (hub-runner ci 수집부)
- [이월] hubs.json 6허브 덮어쓰기 (K1-0915-D status 빌드 워크플로) · claim_push_alert R0-1130-T 미삭제 (hub-runner.mjs)
- [해소] 오전 "스냅샷 멈춤 · 나이 경고 · pid 어긋남 · v1.29 · 유령 #312 · storeport #538" — 오후 기준 전부 정상(#538 은 #539 로 대체 닫힘)

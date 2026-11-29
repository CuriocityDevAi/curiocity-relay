# ci-watch 직접 검증 · 2026-11-29

## 오전 · 기준 시각 2026-11-29T04:41Z (11:41 WIB)

ci-watch 값 = `ci-watch-state` 브랜치 `state.json` (snapshot 커밋 cb39ea4 · 04:41:19Z · v1.28 · 내부 allJson.at 04:39:46Z).
1차 출처 = relay main `status/claims/*-1129-*.json` · `status/pipeline/*-1129-*.jsonl` · main 커밋 로그 · `status/ci-box/imac.json` + heartbeat 커밋 · `runner-status/all.json`(at 04:42:00Z) · GitHub PR(storeport · agilo-medusa-pos-fork · curiocity-relay) + ci-summary 코멘트.

어제(11-28 오후) 고칠 것 대비: main 사본 정체 → **해결**(스냅샷이 최신 커밋과 1~2분 차이) · todayStats null → **복구**됨 · pipeline `started` 이벤트 hub `"?"` → **여전함**(예: M1-1129-G, M2-1129-G, M3-1129-C).

### 대조표

| 항목 | 1차 출처 값 | ci-watch 값 | 판정 | 불일치 원인 추정 |
|---|---|---|---|---|
| 진행 중 프롬프트 수·목록 | 스냅샷 시점: R0-1129-P 1건(started 04:27:41Z → done 04:41:10Z). 현재 0 | claimStartedCount 1 · r0 current R0-1129-P | ✅ 일치 | 스냅샷이 쓴 all.json 이 93초 낡아 done 9초 차로 못 봄 — 허용 지연 |
| 허브별 상태 | all.json: m0·m1·m2·m3 쉼 · r0 R0-P 처리 후 쉼 | m0~m3 쉼 · r0 작업 중 | ✅ 일치 | 같은 93초 지연 |
| 오늘 완료/막힘 | 오늘 ID 43개 = done 41 · blocked 2 (M3-1129-C kyu 22:26Z · M3-1129-D oke timeout 23:29Z) | todayTimeline: 끝난 막대 40 + R0-P 진행 + M3-C·M3-D 를 endMs null(끝 없음)로 표시 · summaryPT 41 | ❌ 불일치 | blocked 를 "막힘"으로 구분하지 않고 미완료 막대로 그림(어제와 같은 증상). summaryPT 41 의 정의(완료인지 시작인지) 라벨 불명 |
| 아이맥 heartbeat 나이 | imac.json ts 04:40:16Z · 커밋 04:40:45Z(약 5.5분 간격 정상) · health ok · listener 4 · worker 0 | 경고 없음 | ✅ 일치 | — |
| 러너 응답 나이·버전 | all.json at 04:42:00Z · v8.3.8 · 최근 claim 커밋 v8.3.8 | allJson.at 04:39:46Z · v8.3.8 | ✅ 일치 | — |
| 러너 오류 | all.json last_error 04:39:43Z "blocked: 러너 폴더에 정리 안 된 파일 r0/evidence/" · err_tail ci-health push 실패 5회(04:29~04:39Z) · relay 마지막 ci-health 커밋 04:16:09Z(그전엔 약 7분 간격) | runnerAlerts [] · ciAlerts [] | ❌ 불일치 | ci-watch 가 last_error·push 실패를 경보 규칙에 안 넣음. 실제 원인 = R0 허브가 relay 러너 폴더에 r0/evidence/·status/evidence/ 를 남김 → git 정리 전 ci-health push 막힘 |
| CI 진행/대기 | fork#307 ci-summary 에 `e2e-cd-pos · storeport/60ef61a… (running) ⏳` 가 02:26Z 부터 2시간+ 유지 · all.json ci_runners 에 ci-box-fork-heavy-imac busy=true · imac.json worker_count 0 (check-runs/status API 는 권한 403 으로 직접 확인 불가) | heavy/light inProgress·queued 전부 0 · heavy_busy 0 | ❌ 불일치(의심) | 크로스 레포 커밋 상태(storeport→fork e2e)가 "running" 으로 남은 유령이거나 ci-summary 미갱신. ci_runners busy 와 heavy_busy 0 이 서로 모순 |
| 리뷰·머지 파이프라인 | 오늘 머지: fork 9(#303~#310 중 #307 제외 · #292) · storeport 6(#489~#494) · relay 4(#81·#83·#84·#86). 열린 PR: fork#307(M1-1129-E · R0-L CHANGES · CI ❌2 ⏳1) · relay#87(M2-1129-G · R0-P 리뷰 04:41Z) · relay#85(M1-1129-E 문서) · fork#300(M3-1128-J · #301 로 대체된 듯 방치) | pipelinePrompts: M3-1129-H(fork#309)·M3-1129-I(fork#310) 를 "리뷰 · 예측·머지 여부 모름" · #307·#87 없음 | ❌ 불일치 | ① pipeline jsonl 에 merged 이벤트가 없고 ci-watch 가 PR 상태를 GitHub 에서 안 읽음 → 머지된 #309(03:52Z)·#310(04:28Z) 이 리뷰 칸에 남음 ② relay 레포가 repos_scanned 에 없음 → relay#87 누락 ③ M1-1129-E(fork#307, done 00:27Z) 는 이유 불명 누락(시간 창 밖 제외 추정) |
| 레포별 마지막 CI | fork#310 ci-summary 04:15Z ✅ all green · storeport#494 00:50Z ✅ all green | fork 04:15:28Z ci-summary success · storeport 01:39:52Z runner-watch success | ✅ 일치 | — |
| 오늘 CI 통계 | (1차 집계 불가 — 참고) | today mac-heavy 445 + mac-light 109 + cloud 10 = 564 jobs · summaryJobs 339 · cloud jobs 10 인데 cloud_today 0 · cloudTodayCount 0 | ❌ 불일치(내부 모순) | "today" 집계 창이 서로 다름(UTC 하루 vs WIB 하루 또는 rolling 24h) 추정. cloud 10건은 건너뛴(⏭ heavy-cloud) 잡을 센 것으로 추정 — 0원이지만 "클라우드 10회"로 오해 소지 |

### 말이 안 되는 조합

1. 러너 last_error 는 "blocked"(04:39Z) 인데 ci-watch 경보 0 — 그리고 그 뒤에도 claim 은 push 성공(04:41Z). 즉 claim 경로와 ci-health 경로가 다른 규칙으로 막힘.
2. ci_runners 에서 ci-box-fork-heavy-imac busy=true 인데 같은 파일 ci.data heavy_busy 0 · imac.json worker_count 0.
3. fork#307 ci-summary 에 2시간 넘게 "running" 레그가 있는데 CI 대기/진행 0.
4. 머지된 PR(#309·#310) 이 리뷰 칸에 "머지 여부 모름"으로 남음 — 11-19 Kyu 결정("머지됨 칸 삭제") 상 사라져야 할 카드.
5. all.json m0 last_activity null — 오늘 M0-1129-A~D 4건이 돌았는데 활동 기록 없음(러너 재시작으로 초기화 추정).
6. pipeline `started` 이벤트 hub 필드 `"?"` 계속(어제 지적 미수정).

### 고칠 것 (발부는 메인 오케 창에서)

- `ci-watch-web` 경보 규칙: all.json `last_error`(blocked 계열)·err_tail "push 실패" 연속 N회·ci-health 커밋 나이 > 15분 을 runnerAlerts 로 올리기.
- 러너 폴더 침범: R0 허브가 relay 러너 폴더에 `r0/evidence/`·`status/evidence/` 를 남김 → R0 프롬프트/러너에서 evidence 경로를 격리 폴더로 고정 + 지금 남은 파일 정리(오케/Kyu 확인 후).
- ci-watch 파이프라인: 카드마다 PR 상태를 GitHub 에서 조회해 머지되면 카드 제거 · relay 레포를 repos_scanned 에 추가 · M1-1129-E(fork#307) 누락 원인 확인.
- todayTimeline: blocked 프롬프트는 endMs = blocked 시각 + "막힘" 색으로 표시.
- 오늘 통계: today·summaryJobs·cloud_today 의 집계 창을 WIB 하루로 통일하고 라벨에 정의 표기 · 건너뛴(⏭) 클라우드 잡은 cloud jobs 에서 제외.
- ci_runners busy 와 ci.data heavy_busy 가 어긋나는 원인 확인(같은 시각 다른 소스인지).
- fork#307 의 `e2e-cd-pos · storeport/60ef61a (running)` 유령 상태 확인 · ci-summary 가 크로스 레포 상태를 언제 닫는지 확인.
- hub-runner pipeline `started` 이벤트 hub 필드 `"?"` → 실제 허브명 (어제부터 이월).
- fork#300(M3-1128-J) 방치 PR 정리 여부 결정.

## 오후 · 기준 시각 2026-11-29T09:42Z (16:42 WIB)

ci-watch 값 = `ci-watch-state` 브랜치 `state.json` (_fetchedAt 09:42:02Z · v1.28 · 내부 allJson.at 09:33:22Z · ci.data.at 09:23:08Z).
1차 출처 = relay main 커밋 로그(04:40Z 이후) · `status/claims/M0-1129-F.json` 등 · `status/pipeline/M0-1129-H.jsonl` · `status/ci-box/imac.json`(ts 09:37:26Z) + heartbeat 커밋 · `runner-status/all.json`(at 09:33:22Z) · GitHub PR 검색(열린 PR · 04:40Z 이후 머지) + ci-summary 코멘트.

오전 고칠 것 대비: relay PR 이 카드에 잡히기 시작(relay#89·#90) → **부분 개선** · ci_runners busy↔heavy_busy 모순 → **지금은 해소**(전부 busy=false) · 머지된 PR 카드 잔류 → **여전함** · blocked 표시 → **여전함 + 악화**(M0-1129-F 는 아예 누락) · ci-health push 막힘 → **재발**(원인 파일 바뀜) · pipeline `started` hub `"?"` → **여전함**(M0-1129-H 07:55:37Z).

### 대조표

| 항목 | 1차 출처 값 | ci-watch 값 | 판정 | 불일치 원인 추정 |
|---|---|---|---|---|
| 진행 중 프롬프트 수·목록 | 0 — 마지막 started R0-1129-U(08:25:52Z) → done 08:39:11Z · 마지막 done M3-1129-K 08:41:50Z · 그 뒤 started 커밋 없음 | claimStartedCount 0 · hubPending 전부 빈 배열 | ✅ 일치 | — |
| 허브별 상태 | all.json m0~m3·r0 current null(쉼) · last_activity 08:25~08:41Z | 전부 쉼 | ✅ 일치 | — |
| 오늘 완료/막힘 | 오늘 ID 58개(타임라인 57 + M0-1129-F) = done 55 · blocked 3 (M3-1129-C · M3-1129-D · **M0-1129-F oke timeout 07:03:32Z**) | todayTimeline 57막대: 끝난 막대 55 · M3-C·M3-D endMs null · **M0-1129-F 막대 없음** | ❌ 불일치 | blocked 처리 규칙 불일관 — 아침 blocked 2건은 "끝 없음" 막대, 오후 timeout blocked 는 아예 제외. M0-1129-F 작업(storeport#495)은 M0-1129-G 가 이어받아 07:47Z 머지됐는데 F 자체 기록은 사라짐 |
| 아이맥 heartbeat 나이 | imac.json ts 09:37:26Z · 마지막 heartbeat 커밋 09:38:01Z(약 5.5분 간격 정상) · health ok · listener 4 · worker 0 | 경고 없음 | ✅ 일치 | — |
| 러너 응답 나이·버전 | all.json at 09:33:22Z(검증 시점 기준 약 9분 · heartbeat_ms 30분 안) · v8.3.8 · err_tail 에 sleep gap 196~534초 반복(맥북 잠자기) | allJson.at 09:33:22Z · v8.3.8 | ✅ 일치 | — |
| 러너 오류 | all.json last_error 08:27:17Z "blocked: 러너 폴더에 정리 안 된 파일 m1/M1-1129-H-progress.md" · claim 경고 "스코프 밖 변경 4건: m1/M1-1129-H-progress.md, status/pipeline/M3-1129-K.jsonl, r0/evidence/" · err_tail 09:23:12Z ci-health push 실패 · relay 마지막 ci-health 커밋 **08:44:09Z(약 58분 전)** · 09:23Z fork runners API 실패(gh_status unknown) | runnerAlerts [] · ciAlerts [] · ciDimAlerts [] | ❌ 불일치 | 오전과 같은 구조. 경보 규칙에 last_error·push 실패·ci-health 커밋 나이가 없음. 이번엔 M1 허브의 progress.md 와 r0/evidence/ 가 러너 폴더에 남아 막음 |
| 러너 온라인 수 | ci_runners: heavy 계열 online = ci-box-storeport-heavy-imac · ci-box-fork-heavy-imac **2대** · 맥북 러너 4개(Youngkyus-MacBook-Pro-M1 · curiocity-mac-light · curiocity-mac-fork · curiocity-mac-fork-light) 전부 offline | ci.data.runners heavy_online **3** · light_online **1** (light online 실제 2: storeport-light-imac · fork-light-imac) | ❌ 불일치 | ci.data(09:23Z)와 ci_runners 가 다른 시각·다른 소스. 09:23Z 에 fork runners API 가 실패해 fork 쪽이 반쯤 빠진 값으로 계산된 것으로 추정. 맥북이 잠자기라 맥북 러너 offline 은 정상이나 ci-watch 는 이를 경보하지 않음(오늘 맥북이 196잡 처리한 주력) |
| CI 진행/대기 | ci_runners busy 전부 false · imac worker 0 · storeport#497(08:36Z)·fork#312(08:41Z) ci-summary 완료 | heavy/light inProgress·queued 0 · heavy_busy 0 | ✅ 일치 | — |
| 리뷰·머지 파이프라인 | 04:40Z 이후 머지: storeport#495(M0-1129-F/G, 07:47Z) · fork#311(M3-1129-J, 08:24Z) · relay#90(M2-1129-I, 08:24Z) · relay#88(06:00Z) · relay#87(05:05Z). 열린 PR: storeport#497(M0-1129-H · R0-U APPROVE · CI ❌1) · relay#89(M2-1129-H→J 반영 · 재리뷰 대기) · **fork#312(M1-1129-H · 리뷰 없음 · CI ❌3)** · **fork#313(M3-1129-K · mergeable_state dirty=충돌 · CI 미실행)** · fork#307 · relay#85 · fork#300 | pipelinePrompts 5장 전부 "리뷰 · 예측·머지 여부 모름": M0-1129-F(#495) · M2-1129-H(relay#89) · M3-1129-J(fork#311) · M2-1129-I(relay#90) · M0-1129-H(storeport#497) | ❌ 불일치 | ① 머지된 3건(#495·fork#311·relay#90)이 여전히 리뷰 칸 — PR 상태를 GitHub 에서 안 읽음 ② 착지했지만 리뷰 전인 fork#312·#313 카드 없음 — 리뷰 리포트가 있어야만 카드가 생기는 구조로 추정 ③ storeport#497 은 R0 APPROVE 지만 CI ❌ 인데 초록(green ●) 표시 |
| 레포별 마지막 CI | storeport 마지막 = #497 ci-summary 08:36Z **❌ 1 failed (heavy-mac · customer-display e2e)** · fork 마지막 = #312 ci-summary 08:41Z **❌ 3 failed (e2e-cd-pos 2 · playwright)** | storeport 08:36:15Z ci-summary **success** · fork 08:41:43Z ci-summary **success** | ❌ 불일치 | ci-watch 가 "ci-summary 워크플로의 post 잡이 성공했는지"(=요약 코멘트를 잘 썼는지)를 CI 결과로 보여줌. 실제 CI 결과는 빨강. 오전엔 둘 다 초록이라 우연히 일치했던 것 |
| 오늘 CI 통계 | (1차 집계 불가 — 참고) | today mac-heavy 492 + mac-light 144 + cloud 10 · summaryJobs 396 · cloud jobs 10 인데 cloud_today 0 · cloudTodayCount 0 · todayMachineStats mbp 196 + imac 200 = 396 | ❌ 불일치(내부 모순 · 오전과 동일) | 오전 추정 그대로 — 집계 창 차이 + 건너뛴(⏭) 클라우드 잡을 cloud jobs 로 셈 |

### 말이 안 되는 조합

1. 마지막 CI 가 "success" 인데 같은 시각 해당 PR ci-summary 본문은 ❌ — 대시보드만 보면 CI 가 초록으로 오해됨.
2. 머지된 PR 3건이 "리뷰 · 머지 여부 모름" — 11-19 Kyu 결정("머지됨 칸 삭제")상 사라져야 함(오전부터 이월).
3. 실제로 Kyu/오케가 봐야 할 열린 PR(fork#312 CI 빨강 · fork#313 충돌로 CI 미실행)은 카드가 없음 — 반대로 끝난 것만 보이는 상태.
4. 러너 ci-health 커밋이 약 58분 끊겼는데 경보 0. claim 커밋은 08:41Z 까지 push 성공 — 경로마다 막힘 규칙이 다름(오전과 같은 패턴, 원인 파일만 바뀜).
5. heavy_online 3 인데 같은 파일 ci_runners 의 heavy 계열 online 은 2. light_online 1 인데 실제 2.
6. 아침 blocked(M3-C·D)는 끝 없는 막대, 오후 blocked(M0-F)는 막대 자체 없음 — 같은 상태를 두 가지로 처리.
7. pipeline `started` 이벤트 hub `"?"` 계속(11-28부터 이월).

### 고칠 것 (발부는 메인 오케 창에서)

- `ci-watch-web` 마지막 CI(lastCiByRepo): ci-summary post 잡 결론이 아니라 ci-summary 본문의 "CI: ✅/❌" 또는 실제 체크 결론을 표시.
- `ci-watch-web` 파이프라인 카드: PR 상태 GitHub 조회로 머지 카드 제거(오전 이월) · pipeline jsonl `artifact` 이벤트(pr_number)만 있어도 "착지/CI" 카드 생성 → fork#312·#313 같은 리뷰 전 PR 표시 · CI 빨강·충돌(dirty)이면 초록 대신 경고색.
- `ci-watch-web` todayTimeline: blocked 는 전부 같은 규칙(endMs = blocked 시각 · 막힘 색) — timeout blocked 누락(M0-1129-F) 원인 확인.
- `ci-watch-web` 경보 규칙: last_error(blocked)·push 실패·ci-health 커밋 나이 > 15분 · 맥북 러너 offline(주력 머신) 경보(오전 이월 + 추가).
- `hub-runner` heavy_online/light_online 계산: ci_runners 와 같은 소스·시각으로 계산하거나 API 실패(repos 부분 실패) 시 값에 "부분" 표시 — 지금은 runners API 실패가 repos_failed 에 안 잡힘.
- 러너 폴더 침범 재발: M1 허브 `m1/M1-1129-H-progress.md`, R0 `r0/evidence/`, `status/pipeline/M3-1129-K.jsonl` 미커밋 → 허브 산출물 경로 격리(오전 이월) + 지금 남은 파일 정리(오케/Kyu 확인 후).
- fork#313(M3-1129-K) 충돌로 CI 미실행 — master 재기반 필요(오케가 다음 M3 발부 때 판단).
- fork#312(M1-1129-H) CI ❌3 · 리뷰 미발부 — 오케 판단 필요.
- hub-runner pipeline `started` hub `"?"` → 실제 허브명(이월).
- 오늘 통계 집계 창·cloud ⏭ 집계(오전 이월).

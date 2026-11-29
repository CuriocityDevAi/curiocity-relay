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

## 오후

(오후 검증 때 추가)

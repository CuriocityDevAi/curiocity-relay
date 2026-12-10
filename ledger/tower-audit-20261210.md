# tower 데이터 직접 검증 — 2026-12-10

## 오전 (11:45 WIB · 04:45Z)

원자료: relay `ci-watch-state` state.json snapshot 04:41:05Z (약 1분 전 · 신선 ✓) · tower v1.47 = main CI_WATCH_VERSION 1.47 ✓
1차 출처: relay main claims/pipeline · ci-box/imac.json + heartbeat 커밋 · runner-status all.json(04:40:05Z · v8.11.5) · GitHub PR 검색(3리포 · 12-09 09:00Z 이후 갱신 0건) · storeport main / fork master 커밋

### 대조표
| # | 항목 | 1차 출처 값 | tower 값 | 판정 | 원인 추정 |
|---|---|---|---|---|---|
| 1 | 진행 중 프롬프트 | 0 (12-09·12-10 claim 0건 · 최신 claim R0-1208-A · hubs.current 전부 null) | ●진행 0 | 일치 | — |
| 2 | 허브별 상태 | m0~m3·r0 전부 쉼 | m0 M0-1130-AA 13955분 · m1 M1-1130-AC 13942분 · m2 M2-1130-U 14137분 · m3 M3-1201-D 12825분 (claim) | **불일치(12-08부터 같음)** | `scripts/tower.mjs` `loadStartedClaimsPerHub()` 유령 started 폴백 (hubClaimFallback isStale=false) |
| 3 | r0 | R0-1208-A started + 리포트 있음 | "리포트 착지 · claim 미정리" | 일치 | — |
| 4 | 막힘 | M0-1208-A blocked(oke · 12-08 02:36Z) 그대로 | 화면에 없음 · ■주의 0 · **이번엔 state.json allPromptEntries 도 []** (어제 오후엔 blocked 로 들어 있었음) | **불일치(악화)** | 렌더 미사용 + 이제 `collectData()` 쪽 allPromptEntries 수집(`scripts/tower.mjs` 2084·2112줄 catch 경로 의심)에서도 빠짐 |
| 5 | 오늘 완료 | done claim 0 | ✔완료 0 | 일치 | — |
| 6 | 오늘 CI잡 | 러너 ci.today: mac-light 1잡(0.3분) | 헤더 CI잡 0 · 풀 표 "1건·18s" · 요약 "잡 0" | **불일치(어제와 같음)** | 헤더·`summaryJobs` vs `todayStats` 출처 둘 |
| 7 | CI 러너 상태 | ci_runners 8대 online(기계 이름) · iMac listener 4 · worker 0 | 4풀 MBP·iMAC 전부 "쉼" · 미분류 경고 없음 | **일치(해결됨)** | ci_runners name 이 기계 이름으로 돌아옴 |
| 8 | 아이맥 heartbeat | imac.json ts 04:37:53Z · 커밋 04:37:56Z · health=ok → 약 3분 | 경보 없음 | 일치 | — |
| 9 | 러너 응답 나이 | all.json at 04:40:05Z → 1분 | heartbeat 1분전 | 일치 | — |
| 10 | 러너 경보 | last_error "blocked: 정리 안 된 파일 scripts/ci-watch-v2.mjs"(12-09 01:19Z · 27시간째) · git behind **584**(어제 오후 361) · err_tail ci-health push 실패 2분 반 간격 연속 | runnerAlerts 0 · "git: behind=584" 회색 줄 | **불일치(경보 누락)** | `scripts/watch/runner-alerts.mjs` `computeRunnerAlerts()` — blocked·behind·push 반복 실패 미경보 |
| 11 | 마지막 CI(리포별) | storeport 04:02Z runner-watch ✓ · fork 12-07 10:51Z Lint ✓ · relay 04:38Z sim-charter-check ✓ | 같은 값 · fork "17:51 WIB (3949분 전)" 날짜 없음 | 일치(값) · 표기 문제 그대로 | `ci-watch-render.mjs` 오늘 아닌 런 날짜 미표기 |
| 12 | PR CI | 3리포 12-09 09:00Z 이후 갱신 PR 0 · 오늘 머지 0 | 머지 0 | 일치 | — |
| 13 | 원자료 신선도·버전 | 04:41:05Z · 1.47 | 1.47 | 일치 | — |

일치 9 (#1 #3 #5 #7 #8 #9 #11 #12 #13) / 불일치 4 (#2 #4 #6 #10)

### 말이 안 되는 조합
- 헤더 "진행 0" + 허브 4줄 1만 3천~1만 4천 분째 작업 중.
- 러너 relay 뒤처짐 361 → 584 로 계속 커지고 27시간째 blocked 인데 경보 0. 큐에 넣으면 러너가 못 집을 가능성 큼.
- ci-health push 는 계속 실패하는데 runner-status 브랜치 push·iMac heartbeat 커밋은 정상 — main 쪽만 non-fast-forward 추정.
- blocked 프롬프트(M0-1208-A)가 1차 출처엔 있는데 원자료·화면 모두 없음.

### 기본 브랜치 CI·실서버 e2e
- Actions 런 직접 조회 수단 없음 → 러너 ci 스캔·lastCiByRepo·커밋 이력으로 간접 확인.
- storeport main: 마지막 커밋 12-08 02:26Z(#546) · 마지막 CI 04:02Z runner-watch ✓ · 실패 기록 없음.
- fork master: 마지막 커밋 12-07 10:49Z(#350) · 마지막 CI 12-07 10:51Z Lint ✓ · 그 뒤 런 없음.
- 🔴 **fork 실서버 e2e 공백 약 66시간** (마지막 성공 12-07 10:35Z) — 실패는 아니지만 실행 자체가 없음.

### 고칠 것 (발부는 메인 오케 창에서)
1. 🔴 러너 git 복구(Mac 손) — 러너 폴더 `scripts/ci-watch-v2.mjs` 정리 → pull (behind 584) · ci-health push 실패 해소.
2. 🔴 fork 실서버 e2e 수동 1회 실행 (66시간 공백).
3. `scripts/watch/runner-alerts.mjs` `computeRunnerAlerts()` — blocked · behind 임계 · push 반복 실패 경보.
4. `scripts/tower.mjs` `loadStartedClaimsPerHub()` — 24시간+ started 는 유령 표시 · blocked 우선 · ■주의에 blocked 포함 · M0-1208-A 오케 해소.
5. `scripts/tower.mjs` allPromptEntries 수집 — blocked claim 이 원자료에서 빠진 원인 확인 (신규).
6. 헤더·요약 CI잡 출처 `todayStats` 로 통일.
7. `ci-watch-render.mjs` 오늘 아닌 마지막 런 날짜 표기.
- (해결) `ci_runners[].name` 기계 이름 회귀 — 이번 회차에서 정상 확인.

## 오후 (16:41 WIB · 09:41Z)

원자료: relay `ci-watch-state` state.json `_fetchedAt` 09:41:06Z (신선 ✓) · tower v1.47 = main CI_WATCH_VERSION 1.47 ✓ · 화면값은 state.json `tuiFrames` (tower 가 실제 그린 프레임) 로 확인
1차 출처: relay main claims(최신 12-08 02:37Z · 이후 0건) · queue(최신 커밋 12-08 02:27Z) · pipeline(12-08 이후 0건) · ci-box/imac.json(ts 09:41:05Z) + heartbeat 커밋(09:41:09Z) · runner-status all.json(09:41:31Z · v8.11.5) · GitHub PR 검색(열린 PR 44 · 12-08 이후 머지 2건 = relay #221 · storeport #546, 오늘 머지 0) · storeport main / fork master 커밋·워크플로

### 대조표
| # | 항목 | 1차 출처 값 | tower 값 | 판정 | 원인 추정 |
|---|---|---|---|---|---|
| 1 | 진행 중 프롬프트 | 0 (오늘 claim 0 · hubs.current 전부 null) | ●진행 0 | 일치 | — |
| 2 | 허브별 상태 | m0~m3·r0 전부 쉼 | m0 M0-1130-AA 14255분 · m1 M1-1130-AC 14242분 · m2 M2-1130-U 14437분 · m3 M3-1201-D 13125분 (claim) | **불일치(오전과 같음 · 분만 +300)** | `scripts/tower.mjs` `loadStartedClaimsPerHub()` 유령 started 폴백 · hubClaimFallback m0~m3 isStale=false (10일 묵은 started 인데 stale 아님 판정) |
| 3 | r0 | R0-1208-A started · done claim 없음 | "리포트 착지 · claim 미정리" (isStale=true) | 일치 | — |
| 4 | 막힘 | M0-1208-A blocked(12-08 02:36Z) 그대로 | 화면 없음 · ■주의 0 · allPromptEntries [] | **불일치(오전과 같음)** | 오전 #4 와 같음 |
| 5 | 오늘 완료 | done claim 0 | ✔완료 0 | 일치 | — |
| 6 | 오늘 CI잡 | 러너 ci.today mac-light 1잡(0.3분) · relay sim-charter-check 16:36 WIB 런 | 헤더 CI잡 0 · "오늘 CI잡 0" 제목 · 풀 표 "1건·18s" · 전체 오늘 잡 0 | **불일치(같음)** | 헤더·`summaryJobs` vs `todayStats` 출처 둘 · relay 리포 런은 집계 대상 밖 |
| 7 | CI 러너 상태 | ci_runners 8대 online · name 이 **다시 "mac-heavy"/"mac-light"** (기계 이름 아님) · iMac listener 4 · worker 0 | 4풀 MBP·iMAC 전부 **OFF**(빨강) · "⚠ 미분류 러너: mac-heavy / mac-light" | **불일치(재발 · 오전엔 해결)** | 러너 쪽 `ci_runners[].name` 이 풀 이름으로 회귀 → `ci-watch-render.mjs` 기계 매핑 실패 → 실제 online 인데 OFF 로 그림 |
| 8 | 아이맥 heartbeat | imac.json 09:41:05Z · 커밋 09:41:09Z · health=ok → 0~1분 | 경보 없음 | 일치 | — |
| 9 | 러너 응답 나이 | all.json at 09:41:31Z (state.json 안 값 09:40:14Z) → 1분 | heartbeat 1분전 | 일치 | — |
| 10 | 러너 경보 | last_error blocked(scripts/ci-watch-v2.mjs · 12-09 01:19Z · 32시간째) · git behind **645**(오전 584) · err_tail ci-health push 실패 2분 간격 연속(08:55Z~09:39Z 20회) | runnerAlerts 0 · claim_push_alert null · "git: behind=644" 회색 줄 | **불일치(경보 누락 · 악화 중)** | `scripts/watch/runner-alerts.mjs` `computeRunnerAlerts()` |
| 11 | 마지막 CI(리포별) | storeport 04:02Z runner-watch ✓ · fork 12-07 10:51Z Lint ✓ · relay 09:36Z sim-charter-check ✓ | 같은 값 · fork "17:51 WIB (4249분 전)" 날짜 없음 | 일치(값) · 표기 문제 그대로 | `ci-watch-render.mjs` 날짜 미표기 |
| 12 | PR CI | 오늘 갱신·머지 PR 0 (열린 PR 최신 갱신 12-08 02:42Z) | 머지 0 · 진행 PR 없음 | 일치 | — |
| 13 | 원자료 신선도·버전 | 09:41:06Z · 1.47 | 1.47 | 일치 | — |

일치 8 (#1 #3 #5 #8 #9 #11 #12 #13) / 불일치 5 (#2 #4 #6 #7 #10)

### 말이 안 되는 조합
- 헤더 "진행 0" + 허브 4줄 1만 3천~1만 4천 분째 작업 중 (isStale=false).
- CI 러너 8대 online 인데 화면은 4풀 전부 OFF(빨강).
- 러너 relay 뒤처짐 584 → 645 계속 증가 · 32시간째 blocked · ci-health push 20회 연속 실패인데 경보 0. queue 도 12-08 이후 새 일 0건이라 아직 "못 집은 일"은 드러나지 않았지만, 새로 큐에 넣으면 러너가 못 볼 가능성 큼.
- blocked 프롬프트(M0-1208-A) 1차 출처엔 있는데 원자료·화면 모두 없음.

### 기본 브랜치 CI·실서버 e2e
- Actions 런 직접 조회 수단 없음 → 러너 ci 스캔·lastCiByRepo·커밋·워크플로 정의로 간접 확인.
- storeport main: 마지막 커밋 12-08 02:26Z(#546) · 마지막 CI 04:02Z runner-watch ✓ · nightly-commerce-core-smoke 는 schedule 꺼져 있음(07-28 Kyu 결정) · 실패 기록 없음.
- fork master: 마지막 커밋 12-07 10:49Z(#350) · 마지막 CI 12-07 10:51Z Lint ✓.
- fork `e2e-cd-pos.yml` 은 schedule 없음(PR 경로 변경·dispatch 때만) → 커밋 없으면 실행 0 이 정상 동작이지만 결과적으로 공백.
- 🔴 **fork 실서버 e2e 공백 약 71시간** (마지막 성공 12-07 10:35Z) — 실패 아님 · 실행 없음. 추가로 e2e 는 러너 라벨 `curiocity-mac-fork` 를 요구하는데 러너 이름이 mac-heavy/mac-light 로 보고되고 있어, 수동 실행 시 집을 러너가 있는지 함께 확인 필요.

### 고칠 것 (발부는 메인 오케 창에서)
1. 🔴 러너 git 복구(Mac 손) — 러너 폴더 `scripts/ci-watch-v2.mjs` 정리 → pull (behind 645) · ci-health push 실패 해소.
2. 🔴 fork 실서버 e2e 수동 1회 실행(71시간 공백) — 실행 전 `curiocity-mac-fork` 라벨 러너 online 확인.
3. `scripts/watch/runner-alerts.mjs` `computeRunnerAlerts()` — blocked · behind 임계 · push 반복 실패 경보.
4. `scripts/tower.mjs` `loadStartedClaimsPerHub()` — 24시간+ started 를 isStale=true 로 · blocked 우선 · ■주의에 blocked 포함 · M0-1208-A 오케 해소.
5. `scripts/tower.mjs` allPromptEntries 수집 — blocked claim 누락 원인.
6. 헤더·요약 CI잡 출처 `todayStats` 로 통일.
7. `ci-watch-render.mjs` 오늘 아닌 마지막 런 날짜 표기.
8. (재발) 러너 `ci_runners[].name` 이 풀 이름(mac-heavy/mac-light)으로 보고 → `ci-watch-render.mjs` 기계 매핑이 OFF 로 오판. 러너 보고 형식 고정 또는 렌더가 풀 이름도 받도록.

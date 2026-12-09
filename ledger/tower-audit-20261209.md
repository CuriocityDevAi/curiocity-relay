# tower 직접 검증 — 2026-12-09

## 오전 (11:43 WIB · 04:43Z)

원자료: relay `ci-watch-state` state.json snapshot 04:41:03Z (2분 전 · 신선 ✓) · tower v1.47 = main CI_WATCH_VERSION 1.47 ✓
1차 출처: relay main claims/queue/pipeline · ci-box/imac.json + heartbeat 커밋 · runner-status all.json(04:36:36Z · v8.11.5) · GitHub PR 검색(open/오늘 머지)

### 대조표
| # | 항목 | 1차 출처 값 | tower 값 | 판정 | 원인 추정 |
|---|---|---|---|---|---|
| 1 | 진행 중 프롬프트 | 0 (오늘 claim 0건 · 마지막 claim 12-08 R0-1208-A/M0-1208-A · all.json hubs.current 전부 null) | ●진행 0 | 일치 | — |
| 2 | 허브별 상태 | m0~m3·r0 전부 쉼 (큐에 새 프롬프트 없음 · 마지막 발부 12-08) | m0 M0-1130-AA 12515분 · m1 M1-1130-AC 12502분 · m2 M2-1130-U 12697분 · m3 M3-1201-D 11385분 (claim) — 일하는 것처럼 보임 | **불일치(어제와 같음)** | `scripts/tower.mjs` `loadStartedClaimsPerHub()` — 9일 지난 started claim(리포트 없음)을 나이 제한 없이 폴백 · isStale 은 리포트 존재만 봄 |
| 3 | r0 | R0-1208-A started(12-08 02:27Z) + 리포트 r0/R0-1208-A-report.md 있음 | "리포트 착지 · claim 미정리" | 일치 | — |
| 4 | 막힘 | M0-1208-A blocked(blocked_by=oke · 12-08 02:36Z · 리포트 없음 orphan) | 어디에도 안 보임 | **불일치(어제와 같음)** | 허브 큐 줄이 blocked 보다 유령 started 폴백을 우선 |
| 5 | 오늘 완료 | done claim 0 | ✔완료 0 | 일치 | — |
| 6 | 오늘 CI잡 | 러너 ci.today: mac-light 1잡(0.3분) · 나머지 0 | 헤더 CI잡 0 · "오늘 처리 1건·18s" · 요약 "잡 0" — 같은 화면에서 0 과 1 이 같이 뜸 | **불일치(어제와 같음)** | 헤더·요약(`summaryJobs`)은 JSONL 기준, 풀 표는 `todayStats` 기준 — 출처 둘 |
| 7 | CI 러너 상태 | ci_runners 8대 online(mac-heavy 6 · mac-light 2) · iMac listener 4 · worker 0 | 4풀 MBP·iMAC 전부 **OFF** + "⚠ 미분류 러너: mac-heavy / mac-light" | **불일치(어제와 같음)** | 러너가 `ci_runners[].name` 에 기계 이름 대신 라벨(mac-heavy)을 넣음 → `ci-watch-render.mjs` `classifyRunner()`/기계 판정 실패 |
| 8 | 아이맥 heartbeat | imac.json ts 04:39:24Z · 커밋 04:39:28Z · health=ok → 약 2분 | 경보 없음 | 일치 | — |
| 9 | 러너 응답 나이 | all.json at 04:36:36Z → 약 4분 | heartbeat 4분전 | 일치 | — |
| 10 | 러너 경보 | last_error = "blocked: 러너 폴더에 정리 안 된 파일 scripts/ci-watch-v2.mjs"(01:19Z) · git behind **300**(어제 20) · err_tail = ci-health push 2분 반 간격 연속 실패(03:45Z~04:34Z 전부) | runnerAlerts 0 · "git: ahead=0 behind=300" 회색 줄 하나 | **불일치(경보 누락 · 어제와 같음)** | `scripts/watch/runner-alerts.mjs` `computeRunnerAlerts()` — last_error blocked·behind 큰 값·err_tail push 실패 반복을 경보로 안 올림 |
| 11 | 마지막 CI(리포별) | storeport 01:15Z runner-watch ✓ · fork 12-07 10:51Z Lint ✓ · relay 04:39Z sim-charter-check ✓ | 같은 값 · fork 는 "오늘 CI잡" 칸에 "17:51 WIB (2509분 전)" | 일치(값) · 표기 어제와 같은 문제 | `ci-watch-render.mjs` 오늘 아닌 런 날짜 표기 없음 |
| 12 | PR CI | open PR 새것 없음(relay #222·#223·#224 마지막 갱신 12-08 02:3xZ) · 오늘 머지 0건 | 섹션 없음(설계) · 머지 0 | 일치 | — |
| 13 | 원자료 신선도·버전 | 04:41:03Z · 1.47 | 1.47 | 일치 | — |

일치 8 (#1 #3 #5 #8 #9 #11 #12 #13) / 불일치 5 (#2 #4 #6 #7 #10)

### 말이 안 되는 조합
- **헤더 "진행 0" 인데 허브 4줄이 1만 분 넘게 일하는 중**: 같은 화면 안 모순. 실제로는 전부 쉼.
- **러너가 relay 를 못 받아오는데 경보 없음**: behind 가 어제 20 → 오늘 300 으로 커짐. 러너 last_error 가 "blocked(정리 안 된 파일)". `scripts/ci-watch-v2.mjs` 는 main 에 11-25 부터 있는 추적 파일이라, Mac 러너 폴더 쪽 git 상태(인덱스/체크아웃)가 꼬여 pull 이 막힌 것으로 보임. 큐에 프롬프트를 넣어도 러너가 못 집을 가능성 큼.
- **ci-health push 가 50분 내내 2분 반마다 실패**인데 경보 0.
- **CI잡 0 과 1건이 한 화면에**.

### 기본 브랜치 CI·실서버 e2e
- 이 세션에서 GitHub Actions 런 목록을 직접 조회할 수단 없음(gh 토큰 무효 · MCP 에 Actions 조회 없음) → 러너 ci 스캔·lastCiByRepo·커밋 이력으로 간접 확인.
- storeport main: 마지막 CI 01:15Z runner-watch ✓ · 실패 기록 없음.
- fork master: 마지막 CI 12-07 10:51Z Lint ✓ · 그 뒤 fork master 런 기록 없음.
- 🔴 **fork 실서버 e2e(e2e-cd-pos) 공백 약 42시간** — 마지막 성공 12-07 10:35Z 뒤 실행 기록 없음(실패는 아님). 어제 저녁 audit 에서 "24시간 공백이면 올릴 것" 으로 남긴 조건 도달. 12-03~06 4일 공백과 같은 모양.

### 고칠 것 (발부는 메인 오케 창에서)
1. 🔴 **러너 git 복구(Mac 손 · 최우선)** — 러너 폴더 `git status` 로 scripts/ci-watch-v2.mjs 상태 확인 → 정리 뒤 pull (behind 300 해소) · ci-health push 실패 원인 확인. 이게 풀려야 큐 프롬프트가 집힘.
2. 🔴 **fork 실서버 e2e 수동 1회 실행** — 42시간 공백 해소 · 결과 확인.
3. `scripts/watch/runner-alerts.mjs` `computeRunnerAlerts()` — last_error blocked · behind>임계 · err_tail push 실패 반복 → 경보 (어제부터 미해결).
4. `scripts/tower.mjs` `loadStartedClaimsPerHub()` — 오래된(예: 24시간+) started claim 은 "유령" 으로 표시하고 blocked claim 을 우선 (어제부터 미해결) · M0-1208-A blocked(oke) 는 오케가 직접 해소.
5. 러너 ci-health `ci_runners[].name` = 라벨 → 기계 이름 회귀 / 또는 `classifyRunner()` 가 라벨도 받게 (어제부터 미해결).
6. 헤더·요약 CI잡 출처를 풀 표(`todayStats`)와 하나로 (어제부터 미해결).
7. `ci-watch-render.mjs` 오늘 아닌 마지막 런에 날짜 표기 (어제 신규 · 미해결).

## 오후 (16:43 WIB · 09:43Z)

원자료: relay `ci-watch-state` state.json snapshot 09:41:03Z (2분 전 · 신선 ✓) · tower v1.47 = main CI_WATCH_VERSION 1.47 ✓
1차 출처: relay main claims/queue/pipeline · ci-box/imac.json + heartbeat 커밋 · runner-status all.json(09:41:02Z · v8.11.5) · GitHub PR 검색(12-08 04:00Z 이후 갱신 0건) · storeport/fork 기본 브랜치 커밋

### 대조표
| # | 항목 | 1차 출처 값 | tower 값 | 판정 | 원인 추정 |
|---|---|---|---|---|---|
| 1 | 진행 중 프롬프트 | 0 (오늘 claim 0건 · 오전 뒤 relay main 에 heartbeat·index·audit 커밋만 · hubs.current 전부 null) | ●진행 0 | 일치 | — |
| 2 | 허브별 상태 | m0~m3·r0 전부 쉼 | m0 M0-1130-AA 12815분 · m1 M1-1130-AC 12802분 · m2 M2-1130-U 12997분 · m3 M3-1201-D 11685분 (claim) | **불일치(오전과 같음)** | `scripts/tower.mjs` `loadStartedClaimsPerHub()` 유령 started 폴백 (hubClaimFallback isStale=false) |
| 3 | r0 | R0-1208-A started + 리포트 있음 | "리포트 착지 · claim 미정리" | 일치 | — |
| 4 | 막힘 | M0-1208-A blocked(oke · 12-08 02:36Z) — state.json allPromptEntries 에도 claimState=blocked 로 들어 있음 | 화면 어디에도 안 보임 · ■주의 0 | **불일치(오전과 같음)** | 원자료엔 있는데 렌더가 안 씀 — 허브 큐 줄이 유령 started 우선 · 주의 집계에 blocked 미포함 |
| 5 | 오늘 완료 | done claim 0 | ✔완료 0 | 일치 | — |
| 6 | 오늘 CI잡 | 러너 ci.today: mac-light 1잡(0.3분) | 헤더 CI잡 0 · 풀 표 "1건·18s" · 요약 "잡 0" | **불일치(오전과 같음)** | 헤더·`summaryJobs`(JSONL) vs `todayStats` 출처 둘 |
| 7 | CI 러너 상태 | ci_runners 8대 online(heavy 6 · light 2) · iMac listener 4 · worker 0 | 4풀 MBP·iMAC 전부 OFF + "⚠ 미분류 러너" 2줄 | **불일치(오전과 같음)** | `ci_runners[].name` = 라벨 → `classifyRunner()` 실패 |
| 8 | 아이맥 heartbeat | imac.json ts 09:38:53Z · 커밋 09:38:59Z · health=ok → 약 2분 | 경보 없음 | 일치 | — |
| 9 | 러너 응답 나이 | all.json at 09:41:02Z → 1분 안 | heartbeat 1분전 | 일치 | — |
| 10 | 러너 경보 | last_error "blocked: 정리 안 된 파일 scripts/ci-watch-v2.mjs"(01:19Z · 8시간째) · git behind **361**(오전 300) · err_tail ci-health push 실패 08:49Z~09:0xZ 2분 반 간격 연속 | runnerAlerts 0 · "git: behind=361" 회색 줄 | **불일치(경보 누락 · 오전과 같음)** | `scripts/watch/runner-alerts.mjs` `computeRunnerAlerts()` — blocked·behind·push 반복 실패 미경보 |
| 11 | 마지막 CI(리포별) | storeport 01:15Z runner-watch ✓ · fork 12-07 10:51Z Lint ✓ · relay 09:39Z sim-charter-check ✓ | 같은 값 · fork "17:51 WIB (2809분 전)" 날짜 없음 | 일치(값) · 표기 문제 그대로 | `ci-watch-render.mjs` 오늘 아닌 런 날짜 미표기 |
| 12 | PR CI | 3리포 모두 12-08 04:00Z 이후 갱신 PR 0 · 오늘 머지 0 | 머지 0 | 일치 | — |
| 13 | 원자료 신선도·버전 | 09:41:03Z · 1.47 | 1.47 | 일치 | — |

일치 8 (#1 #3 #5 #8 #9 #11 #12 #13) / 불일치 5 (#2 #4 #6 #7 #10)

### 말이 안 되는 조합
- 헤더 "진행 0" + 허브 4줄 1만 2천 분째 작업 중 (오전과 같음).
- 러너 relay 뒤처짐 300 → 361 로 계속 커지는데 경보 0 · 러너는 8시간째 blocked 상태. 오늘 발부가 없어 아직 피해는 없지만, 큐에 넣으면 못 집을 가능성 큼.
- ci-health push 는 계속 실패하는데 runner-status 브랜치 push(all.json)와 iMac heartbeat 커밋은 정상 — push 실패는 main 쪽(뒤처짐 361 → non-fast-forward 추정)에만 생김.
- blocked 프롬프트(M0-1208-A)가 원자료에 있는데 ■주의 0.

### 기본 브랜치 CI·실서버 e2e
- Actions 런 직접 조회 수단 없음(오전과 같음) → 러너 ci 스캔·lastCiByRepo·커밋 이력으로 간접 확인.
- storeport main: 마지막 커밋 12-08 02:26Z(#546) · 마지막 CI 01:15Z runner-watch ✓ · 실패 기록 없음.
- fork master: 마지막 커밋 12-07 10:49Z(#350) · 마지막 CI 12-07 10:51Z Lint ✓ · 그 뒤 런 없음.
- 🔴 **fork 실서버 e2e 공백 약 47시간** (마지막 성공 12-07 10:35Z) — 오전 42시간에서 그대로 늘어남, 실행 안 됨.

### 고칠 것 (발부는 메인 오케 창에서 · 오전 목록 그대로 유효)
1. 🔴 러너 git 복구(Mac 손) — `scripts/ci-watch-v2.mjs` 정리 → pull (behind 361) · ci-health push 실패 해소.
2. 🔴 fork 실서버 e2e 수동 1회 실행 (47시간 공백).
3. `scripts/watch/runner-alerts.mjs` `computeRunnerAlerts()` — blocked · behind 임계 · push 반복 실패 경보.
4. `scripts/tower.mjs` `loadStartedClaimsPerHub()` — 24시간+ started 는 유령 표시 · blocked 우선 · ■주의에 blocked 포함 · M0-1208-A 오케 해소.
5. `ci_runners[].name` 기계 이름 회귀 / `classifyRunner()` 라벨 수용.
6. 헤더·요약 CI잡 출처 `todayStats` 로 통일.
7. `ci-watch-render.mjs` 오늘 아닌 마지막 런 날짜 표기.

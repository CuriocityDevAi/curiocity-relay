# tower 직접 검증 — 2026-12-08

> 검증 대상 = tower 터미널 화면(`ci-watch-state` state.json 의 tuiFrames + collectData 결과). 1차 출처 = relay main(claims·pipeline·ci-box·ci jsonl·커밋) · runner-status 브랜치 all.json · GitHub PR/check runs/ci-summary 코멘트.

## 오전 (11:41~11:55 WIB · 예약 실행)

### 원자료 신선도
- state.json snapshot 04:41:01Z(11:41 WIB) — 신선 ✓
- tower 버전: 화면 v1.47 = main `scripts/tower.mjs` CI_WATCH_VERSION 1.47 — 일치
- 러너: all.json `runner v8.11.5` = main `scripts/hub-runner-v8.11.mjs` v8.11.5 — 일치 · 단 git behind=20(아래 경보 참고)
- GitHub Actions API: 이번 예약 실행에 storeport·fork 리포 Actions 권한 없음 → 기본 브랜치 CI 는 relay ci jsonl + all.json ci.data(러너가 GitHub 에서 직접 센 값) + ci-summary 로 판단

### 대조표

| # | 항목 | 1차 출처 값 | tower 값 | 판정 | 불일치 원인 추정 |
|---|------|------------|---------|------|----------------|
| 1 | 진행 중 수 | 실제 돌고 있는 프롬프트 0 (all.json hubs 전부 current null · R0-1208-A 는 리포트 착지 02:36Z, claim 만 started) | ●진행 0 | 일치 | — |
| 2 | 허브별 상태 m0~m3 | 전부 쉼. m0 마지막 = M0-1208-A **blocked(orphan, 리포트 없음 · 오케가 풀 것)** | m0 M0-1130-AA 11075분 +15 · m1 M1-1130-AC 11062분 +14 · m2 M2-1130-U 11257분 +16 · m3 M3-1201-D 9945분 +8 — 빨강 "작업 중처럼" | **불일치** | `scripts/tower.mjs` `loadStartedClaimsPerHub()` (#221 · M3-1207-L) — 나이 상한 없이 started claim 을 다 주움. 11-10~12-01 의 유령 started claim **76개**가 허브마다 폴백으로 뜸. `isStale` 은 리포트 파일 유무만 봐서 8일 묵은 것도 false |
| 3 | 허브 r0 | R0-1208-A 리포트 착지 · claim started 그대로 | "R0-1208-A 리포트 착지 · claim 미정리" | 일치 | — |
| 4 | M0-1208-A 막힘 | claim blocked 02:36Z · blocked_by=oke | 화면 어디에도 없음(m0 줄은 유령 M0-1130-AA 가 차지) | **불일치(누락)** | #2 와 같은 곳 — 폴백이 blocked claim 보다 옛 started 를 우선 |
| 5 | 오늘 완료 수 | claims done(WIB 12-08): 프롬프트 3(M0-1130-T · M1-1207-L · M3-1207-M) + 리뷰 3(R0-1207-AB · AF · AG) = 6 | ✔완료 2 | **불일치(12-07 부터 같은 버그)** | `scripts/watch/collect-view.mjs` `scanClaimsDirGitFast(repoRoot, mmddSet)` — ID 의 날짜(MMDD)가 오늘인 claim 만 읽음 → 어제·11월 ID 를 오늘 끝낸 건 빠짐 |
| 6 | 오늘 CI 잡 수 | all.json ci.data.today(러너가 GitHub 에서 직접 셈): mac-heavy 3 · mac-light 6 · cloud 1 = **10** · relay ci jsonl 은 2줄(02:27Z 이후 추가 0) | CI잡 1 | **불일치** | 헤더가 relay jsonl 을 셈 — 러너 push 실패(#9)로 jsonl 이 09:27 WIB 이후 멈춤 |
| 7 | CI 기계 상태 | ci_runners 8개 전부 online · busy 0 · iMac listener 4 | MBP·iMAC 전 풀 **OFF** + "⚠ 미분류 러너: mac-heavy / mac-light" | **불일치** | all.json `ci_runners[].name` 에 러너 이름 대신 종류(mac-heavy/mac-light)가 들어감 → `ci-watch-render.mjs` 기계 분류 실패 → OFF. 러너 v8.11 ci-health 쪽 필드 회귀 추정 |
| 8 | 러너 응답 나이 | all.json at 04:22:53Z → 18분 | heartbeat 18분전 | 일치(숫자) | — |
| 9 | 러너 경보 | last_error "blocked: 러너 폴더에 정리 안 된 파일 scripts/ci-watch-v2.mjs" (02:36Z) · err_tail: "ci-health push 실패" 2분마다 반복 · "queue checkout 실패: cannot lock ref refs/remotes/origin/main" · behind=20 | ■주의 1 = "러너 응답 없음(Mac 잠자기?) · 18분" 뿐 · git 줄은 흐린 글씨 | **불일치(경보 누락·원인 오표시)** | `scripts/watch/runner-alerts.mjs` `computeRunnerAlerts()` 가 last_error·err_tail·behind 를 안 봄. 러너는 살아 있는데 relay 를 못 받아오고 못 올리는 상태 — "잠자기?" 는 틀린 원인 |
| 10 | 아이맥 heartbeat | ci-box/imac.json 04:40:43Z · 커밋 11:41:04 WIB · health ok → 0.3분 | 경보 없음 | 일치 | — |
| 11 | CI 큐 | heavy/light 대기 0 · 실행 0 | SH 0 · SL 0 · FH 0 · FL 0 | 일치 | — |
| 12 | 마지막 CI(리포별) | storeport 03:03Z runner-watch ✓ · fork 12-07 10:51Z Lint ✓ · relay 04:36Z sim-charter-check ✓ | 같은 값 | 일치 | — |
| 13 | PR별 CI | relay #222 charter ✓ dup-gate ✓(02:43Z) · relay #224 ✓ · relay #223 **check 0개** · storeport #546 ci-summary all green → 02:26Z 머지 · relay #221 머지 | 진행 중 섹션 삭제(#219)로 PR 카드 없음 | 표시 안 함(설계) | — |

일치 7 (#1 #3 #8 #10 #11 #12 · 버전/신선도) / 불일치 6 (#2 #4 #5 #6 #7 #9) · 표시 안 함 1 (#13)

### 말이 안 되는 조합
- **유령이 일하는 화면**: m0~m3 가 8일 넘게 "작업 중"(빨강 11075분)인데 진행 0 · all.json 은 4허브 다 current null.
- **러너가 relay 를 못 받아오는데 경보 0**: behind=20 · push 2분마다 실패 · queue checkout 실패 — 새 프롬프트를 큐에 넣어도 러너가 못 집는 상태. tower 는 "Mac 잠자기?" 로만 표시.
- **러너 8개 online 인데 전부 OFF**: 같은 all.json 안에서 ci.data.runners heavy_online 6 · light_online 2 와 화면 OFF 가 충돌.
- **원자료 모델 뒤바뀜**: queue 파일·claim 은 M0-1208-A=sonnet · R0-1208-A=opus 인데 `status/pipeline/*.jsonl` queued 이벤트는 M0=opus · R0=sonnet(서로 바뀜) → 웹 타임라인 모델 표시가 틀림(터미널 화면 영향 없음).
- relay #223(tower 수정 PR) 에 CI 가 하나도 안 돌았음 — #222·#224 는 charter·dup-gate 가 돌았음. 경로 필터 탓인지 확인 필요.

### 기본 브랜치 CI·실서버 e2e
- storeport main: 12-07 13:31Z(#545 머지 뒤) heavy-mac-pos·cd ✓ (jsonl) · #546 머지(02:26Z) 뒤 main CI 는 jsonl 미기록, all.json 오늘 mac-heavy 3잡 성공률 100% → ✓ 로 판단(직접 런 확인은 권한 없음)
- fork master: 12-07 10:49~10:59Z(#350 머지 뒤) CI·Lint·playwright 전부 ✓
- 실서버 e2e(e2e-cd-pos): 마지막 성공 12-07 10:35Z(fork #350) · 그 뒤 실행 기록 없음 · 마지막 실패 12-07 08:19Z → 24시간 연속 실패 아님 → 🔴 아님. 단 러너 push 가 멈춰 그 뒤 런이 있었는지는 jsonl 로 확인 불가

### 고칠 것 (발부는 메인 오케 창에서)
1. 러너 relay 막힘 해소(사람/오케 손) — Mac 러너 폴더의 `scripts/ci-watch-v2.mjs` 정리 + `cannot lock ref` 정리(`git remote prune origin` 류) → behind 20 해소. 지금 새 큐를 못 집음.
2. `scripts/watch/runner-alerts.mjs` — all.json last_error(blocked)·err_tail push 실패 반복·behind>0 지속을 경보로. heartbeat 경보 문구도 push 실패일 땐 "잠자기?" 대신 실제 원인.
3. `scripts/tower.mjs` `loadStartedClaimsPerHub()` — 나이 상한(예: run_timeout 60분 넘은 started 는 유령) + 같은 허브에 더 최근 blocked/done 이 있으면 그걸 우선. + 유령 started claim 76개 일괄 정리.
4. `scripts/watch/collect-view.mjs` 오늘 완료 집계 — ID 날짜(MMDD) 필터 대신 claim `at` 의 WIB 날짜로(12-07 부터 미수정).
5. 러너 ci-health `ci_runners[].name` 회귀 — 러너 실제 이름(MacBook/iMac) 복원 → tower 기계 칸 OFF·미분류 해소.
6. 헤더 CI잡 — relay jsonl 이 멈추면 all.json ci.data.today 로 폴백하거나 "집계 멈춤" 표시.
7. pipeline queued 이벤트 model 값 뒤바뀜(작성 주체 확인) · relay #223 CI 미실행 확인.

## 오후 (16:41~16:55 WIB · 예약 실행)

### 원자료 신선도
- state.json snapshot `2026-12-08T09:41:02Z`(16:41 WIB) — 신선 ✓ (ci-watch-web 은 60초마다 정상 push 중 → **Mac 은 깨어 있음**)
- tower 버전 v1.47 = main CI_WATCH_VERSION 1.47 (오전 뒤 main 에 코드 커밋 없음) — 일치
- 러너 all.json(runner-status) `at` **04:22:53Z 그대로 → 318분(5시간 18분) 갱신 없음** · 내용도 오전과 같음(behind 20 · push 실패 err_tail · last_error blocked)
- relay main 04:45Z 이후 커밋 = iMac heartbeat · 오전 audit · index 재빌드뿐 — claims/queue/pipeline/ci jsonl 변화 0 · 오전 뒤 PR 활동 0(storeport·fork·relay 열린 PR #222·#223·#224 변화 없음)

### 대조표

| # | 항목 | 1차 출처 값 | tower 값 | 판정 | 불일치 원인 추정 |
|---|------|------------|---------|------|----------------|
| 1 | 원자료 신선도·버전 | snapshot 09:41:02Z · v1.47 | v1.47 · 16:41:01 | 일치 | — |
| 2 | 진행 중 수 | 0 (claims 변화 없음 · R0-1208-A 리포트 착지 · claim 만 started) | ●진행 0 | 일치 | — |
| 3 | 허브 m0~m3 | 전부 쉼 · m0 마지막 = M0-1208-A blocked | m0 M0-1130-AA 11375분 · m1 M1-1130-AC 11362분 · m2 M2-1130-U 11557분 · m3 M3-1201-D 10245분 (빨강) | **불일치(오전과 같음)** | `scripts/tower.mjs` `loadStartedClaimsPerHub()` 유령 started 폴백 · state.json `hubClaimFallback.*.isStale=false` |
| 4 | M0-1208-A 막힘 | blocked 02:36Z · blocked_by=oke · 6시간째 미해소 | 화면에 없음 | **불일치(누락)** | #3 과 같은 곳 |
| 5 | 허브 r0 | R0-1208-A 리포트 착지 · claim started | "리포트 착지 · claim 미정리" | 일치 | — |
| 6 | 오늘 완료 수 | 6 (오전 뒤 추가 0) | ✔완료 2 | **불일치** | `scripts/watch/collect-view.mjs` `scanClaimsDirGitFast()` MMDD 필터 |
| 7 | 오늘 CI 잡 수 | all.json today 10(04:19Z 기준 · 그 뒤 러너가 못 셈) | CI잡 1 · "오늘 처리(잡) 1건·18s" | **불일치** | 헤더가 relay ci jsonl(02:27Z 이후 멈춤)을 셈 · `todayStats` 는 10 을 들고 있는데 헤더·기계 칸은 jsonl 기반 `summaryJobs` 사용 |
| 8 | "오늘 CI잡" 목록 | fork 마지막 CI = **어제** 12-07 10:51Z Lint | "fork 17:51 WIB (1369분 전)" 이 '오늘 CI잡' 칸에 날짜 없이 뜸 | **불일치(표기)** | `ci-watch-render.mjs` 마지막 CI 줄 — 오늘이 아닌 런도 '오늘' 섹션에 시각만 찍음 · 날짜 표기 또는 "어제" 라벨 필요 |
| 9 | CI 기계 상태 | iMac listener 4 · worker 0 · health ok(09:39Z) · all.json ci_runners 8 online(5시간 전 값) | 전 풀 MBP·iMAC **OFF** + 미분류 러너 2줄 | **불일치(오전과 같음)** | 러너 ci-health `ci_runners[].name` 회귀 → `ci-watch-render.mjs` 분류 실패 |
| 10 | 러너 응답 나이 | all.json 04:22:53Z → 318분 | heartbeat 318분전 | 일치(숫자) | — |
| 11 | 러너 경보 원인 | **Mac 은 깨어 있음**(ci-watch-web 09:41Z push) · 러너만 318분째 침묵 · 마지막 기록 = push 2분마다 실패 + cannot lock ref + blocked(ci-watch-v2.mjs) | "러너 응답 없음(Mac 잠자기?) · 318분" 1개 | **불일치(원인 오표시 · 경보 누락)** | `scripts/watch/runner-alerts.mjs` `computeRunnerAlerts()` — err_tail·last_error·behind 를 안 봄 · 같은 Mac 의 ci-watch-web 이 살아 있으면 "잠자기" 가 아니라 "러너 멈춤/ push 막힘" 으로 표시해야 함 |
| 12 | 아이맥 heartbeat | imac.json 09:39:13Z · 커밋 09:39:34Z · ok → ~2분 | 경보 없음 | 일치 | — |
| 13 | CI 큐 | 대기 0 · 실행 0 (iMac worker 0) | SH/SL/FH/FL 0 | 일치 | — |
| 14 | 마지막 CI(리포별) | storeport 03:03Z runner-watch ✓ · fork 12-07 10:51Z Lint ✓ · relay 09:39:52Z sim-charter-check ✓(09:39:34Z heartbeat 커밋 직후) | 같은 값 | 일치 | — |
| 15 | PR별 CI | 오전 뒤 변화 없음(#222 ✓ · #224 ✓ · #223 check 0개) | 섹션 없음(설계) | 표시 안 함 | — |

일치 8 (#1 #2 #5 #10 #12 #13 #14 + 버전) / 불일치 7 (#3 #4 #6 #7 #8 #9 #11) · 표시 안 함 1 (#15)

### 말이 안 되는 조합
- **Mac 은 깨어 있는데 "Mac 잠자기?"**: 같은 Mac 의 ci-watch-web 은 60초마다 snapshot 을 올리는데(09:41:02Z) 러너 all.json 만 5시간 18분 멈춤 → 잠자기가 아니라 **러너 자체가 멈췄거나 push 가 계속 막힌 것**. 오전에 이미 push 2분마다 실패 상태였고 그대로 이어진 것으로 보임.
- **오늘 완료 2 인데 todayStats 는 잡 10**: 같은 state.json 안에서 `todayStats`(10잡) 와 헤더 `summaryJobs`(1) 가 다름.
- **유령 started claim 이 계속 커짐**: m0~m3 숫자가 오전보다 정확히 300분씩 늘어남(실제 일한 시간 아님).
- **M0-1208-A 6시간 막힘**: blocked_by=oke 인데 tower 어디에도 안 보여 아무도 모름.

### 기본 브랜치 CI·실서버 e2e
- storeport main: 마지막 커밋 #546(02:26Z) · 그 뒤 main 커밋 없음 · 오늘 mac-heavy 3잡 100%(all.json 04:19Z 기준) → ✓ (직접 런 조회 권한 없음)
- fork master: 마지막 커밋 #350(12-07 10:49Z) · 그 뒤 CI ✓ → ✓
- 실서버 e2e(e2e-cd-pos): 마지막 성공 12-07 10:35Z · 그 뒤 실패 기록 없음 → 🔴 아님. 단 **실행 자체가 23시간째 없음**(러너 push 멈춰 기록 확인도 불가) — 저녁까지 런이 없으면 "24시간 공백" 으로 올릴 것 ⚠

### 고칠 것 (발부는 메인 오케 창에서)
1. 🔴 **러너 복구(사람/오케 손 · 최우선)** — 러너가 5시간 넘게 relay 에 아무것도 못 올림. Mac 러너 폴더 `scripts/ci-watch-v2.mjs` 정리 · `cannot lock ref` 정리 · behind 20 해소 · 러너 프로세스(pid 79085) 살아 있는지 확인 후 재시작. 이 상태면 큐에 프롬프트를 넣어도 안 집힘.
2. `scripts/watch/runner-alerts.mjs` — ci-watch-web 은 살아 있고 러너만 멈추면 "러너 멈춤(push 막힘)" 으로 · err_tail push 실패 반복·last_error blocked·behind>0 을 경보로 (오전 2번 그대로).
3. `scripts/tower.mjs` `loadStartedClaimsPerHub()` 유령 폴백 + blocked 우선 (오전 3번 그대로) · M0-1208-A blocked 는 오케가 직접 해소.
4. `scripts/watch/collect-view.mjs` 오늘 완료 집계 MMDD 필터 (오전 4번 그대로).
5. 러너 ci-health `ci_runners[].name` 회귀 (오전 5번 그대로).
6. 헤더 CI잡 — `todayStats` 폴백 (오전 6번 그대로).
7. `scripts/watch/ci-watch-render.mjs` '오늘 CI잡' 목록 — 오늘이 아닌 마지막 런에 날짜/"어제" 표기 (신규).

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

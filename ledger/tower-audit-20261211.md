# tower 데이터 직접 검증 — 2026-12-11

## 오전 (11:45 WIB · 04:45Z)

원자료: relay `ci-watch-state` state.json `_fetchedAt` 04:41:36Z (약 3분 전 · 신선 ✓) · tower v1.47 = main `scripts/tower.mjs` CI_WATCH_VERSION 1.47 ✓ · 화면값 = state.json `tuiFrames`
1차 출처: relay main claims(최신 커밋 12-10 15:59Z orphan-recover · 12-11 WIB 0건) · pipeline(12-08 이후 0건) · ci-box/imac.json(ts 04:41:52Z · health ok) + heartbeat 커밋(04:36:49Z 등 5분 간격) · runner-status all.json(04:41:05Z · v8.11.5) · events/runner-selfupdate-blocked-* · GitHub PR 검색(오늘 머지 1 = relay #225 · 오늘 갱신 열린 PR 0) · storeport main / fork master 커밋
참고: 이 세션은 `gh` CLI 로 Actions 런 조회 불가(리포 접근 미허용) → GitHub 커넥터·러너 ci 스캔·lastCiByRepo 로 간접 확인.

### 대조표
| # | 항목 | 1차 출처 값 | tower 값 | 판정 | 원인 추정 |
|---|---|---|---|---|---|
| 1 | 진행 중 프롬프트 | 0 (오늘 claim 0 · all.json hubs.current 전부 null) | ●진행 0 | 일치 | — |
| 2 | 허브별 상태 | m0~m3·r0 전부 쉼 · 옛 started claim 5건(M0-1130-X·M1-1130-AB·M2-1130-S·M3-1130-W·R0-1208-A) 리포트 있음 | 5줄 모두 "리포트 착지 · claim 미정리"(노랑) | 일치 | 어제 유령 4줄(M0-1130-AA 등)은 12-10 22:5x WIB 러너 orphan-recover 로 blocked 처리돼 사라짐. 남은 5건은 claim 정리만 안 된 것(표시 규칙대로) |
| 3 | 막힘 | blocked 6건 — M0-1208-A(12-08 · blocked_by oke) + 12-10 15:5xZ orphan-recover 5건(M0-1130-AA·M1-1130-AC·M2-1130-U·M3-1130-Y·M3-1201-D) | ■주의 0 · 화면 없음 · allPromptEntries [] | **불일치(3일째 · 늘어남)** | `scripts/tower.mjs` allPromptEntries 수집이 blocked claim 을 빼먹음 + 렌더가 blocked 를 ■주의에 안 셈 |
| 4 | 오늘 완료 | done claim 0 | ✔완료 0 | 일치 | — |
| 5 | 오늘 CI잡 | 러너 ci.today 전부 0 · status/ci/2026-12-11.jsonl 없음 · cloud_today 0 | 헤더 CI잡 0 · 요약 잡 0 | 일치 | (참고) storeport runner-watch 19:55Z = 02:55 WIB 오늘 런이 있으나 클라우드 예약 잡·UTC 날짜 경계로 집계 밖 추정 |
| 6 | CI 러너 상태 | ci_runners 8대 online(이름 "mac-heavy"×6 · "mac-light"×2) · iMac listener 4 · worker 0 | 4풀 MBP·iMAC 전부 **OFF**(빨강) + "⚠ 미분류 러너: mac-heavy / mac-light" | **불일치(어제 오후부터 계속)** | 러너 `ci_runners[].name` 이 기계 이름 대신 풀 이름으로 보고 → `scripts/watch/ci-watch-render.mjs` 기계 매핑 실패 |
| 7 | 아이맥 heartbeat | imac.json 04:41:52Z · health=ok → 약 3분 | 경보 없음 | 일치 | — |
| 8 | 러너 응답 나이 | all.json at 04:41:05Z | heartbeat 1분전(04:41:36 기준) | 일치 | — |
| 9 | 러너 경보 | **러너 self-update 막힘 6회 연속**(02:49Z~04:33Z · 약 10분 간격 · selftest `--selftest-m1206c-untracked-quarantine` status=1) → #225(M1-1210-A) 수정이 러너에 아직 안 들어감 · last_error null · git ahead 0 behind 0 | runnerAlerts [] · 경보 없음 | **불일치(경보 누락 · 신규)** | `scripts/watch/runner-alerts.mjs` `computeRunnerAlerts()` 가 err_tail 의 self-update blocked 반복을 안 봄 |
| 10 | 마지막 CI(리포별) | storeport 12-10 19:55Z runner-watch ✓ · fork 12-07 10:51Z Lint ✓ · relay 04:37Z sim-charter-check ✓ | 같은 값 · fork "17:51 WIB (5390분 전)" 날짜 없음 | 일치(값) · 표기 문제 그대로 | `ci-watch-render.mjs` 오늘 아닌 런 날짜 미표기 |
| 11 | PR CI | 오늘 머지 relay #225 (charter ✓ · dup-gate ✓) · storeport/fork 오늘 PR 0 | PR 0 (storeport/fork 집계) | 일치 | — |
| 12 | 원자료 신선도·버전 | 04:41:36Z · 1.47 | 1.47 | 일치 | — |

일치 9 (#1 #2 #4 #5 #7 #8 #10 #11 #12) / 불일치 3 (#3 #6 #9)

### 어제보다 나아진 것
- 러너 git: behind 645 → **0**, last_error(scripts/ci-watch-v2.mjs blocked) → **null** — Air 이전으로 해소.
- 허브 유령 "작업 중" 4줄(1만 4천 분째) 사라짐.

### 말이 안 되는 조합
- CI 러너 8대 online 인데 화면은 4풀 전부 OFF(빨강).
- 러너가 10분마다 self-update 시도 → 같은 셀프테스트에서 막힘 → relay 에 events 커밋만 쌓임(오늘 6건). 어제 머지한 #225 수정(state-file 리셋·push 실패 경보)이 실제로는 안 돌고 있는데 tower 는 조용함.
- blocked 6건이 1차 출처엔 있는데 원자료·화면 모두 없음.

### 기본 브랜치 CI·실서버 e2e
- storeport main: 마지막 커밋 12-08 02:26Z(#546) · 마지막 CI 12-10 19:55Z runner-watch ✓ · 실패 기록 없음.
- fork master: 마지막 커밋 12-07 10:49Z(#350) · 마지막 CI 12-07 10:51Z Lint ✓ · 그 뒤 런 없음.
- 🔴 **fork 실서버 e2e 공백 약 90시간** (마지막 성공 12-07 10:35Z) — 실패 아님 · 실행 없음(`e2e-cd-pos.yml` schedule 없음).

### 고칠 것 (발부는 메인 오케 창에서)
1. 🔴 러너 self-update 막힘 — `--selftest-m1206c-untracked-quarantine` 이 Air 에서 status=1(출력 없음). 셀프테스트가 Air 환경(경로·untracked 파일)에 맞지 않거나 실제 회귀. 원인 확인 후 수정 또는 수동 교체(원장 ⑯ 절차). 이것이 풀려야 #225 가 적용됨.
2. 🔴 fork 실서버 e2e 수동 1회(약 90시간 공백) — iMac 의 `curiocity-mac-fork` 라벨 러너로 집히는지 함께 확인(handoff 열린 일 4번과 같은 일).
3. `scripts/watch/runner-alerts.mjs` `computeRunnerAlerts()` — err_tail 의 self-update blocked 반복 경보 추가.
4. 러너 `ci_runners[].name` 보고 형식 — 기계 이름으로 고정하거나 `ci-watch-render.mjs` 가 풀 이름+기기 라벨로 매핑(OFF 오판 해소).
5. `scripts/tower.mjs` allPromptEntries — blocked claim 수집 누락 + ■주의에 blocked 포함. 그리고 blocked 6건·옛 started 5건 claim 정리(오케).
6. `ci-watch-render.mjs` 오늘 아닌 마지막 런 날짜 표기.

## 오후 (16:45 WIB · 09:45Z)

원자료: `ci-watch-state` state.json `_fetchedAt` 09:41:42Z (약 3분 전 · 신선 ✓) · tower v1.48 = main CI_WATCH_VERSION 1.48 ✓ · 화면값 = `tuiFrames.desktop`
1차 출처: relay main claims(오늘 WIB 11건 = started 2 · done 4 · blocked 5) · status/ci/2026-12-11.jsonl(1잡) · ci-box/imac.json(ts 09:40:35Z · health ok · heartbeat 커밋 5분 간격 최신 09:40:39Z) · runner-status all.json(09:40:45Z · **v8.11.7**) · events(self-update blocked 마지막 05:04Z) · GitHub PR(오늘 머지 relay #222 #223 #225 #226 #227 · 옛 relay PR 8건 05:40Z 일괄 close · storeport/fork 오늘 PR 0) · storeport main / fork master 커밋
참고: 이 세션도 Actions 런 직접 조회 불가(리포 접근 미허용 · 오전과 동일).

### 대조표
| # | 항목 | 1차 출처 값 | tower 값 | 판정 | 원인 추정 |
|---|---|---|---|---|---|
| 1 | 진행 중 프롬프트 | 2 — M1-1211-E(09:38Z) · M2-1211-D(09:37Z) · all.json hubs.current 동일 | ●진행 2 (같은 2건 · 3분/4분) | 일치 | — |
| 2 | 허브별 상태 | m1·m2 작업 중 · m0/m3/r0 쉼(옛 started claim 남음: M0-1130-X 외 · M3-1130-W 외 · R0-1208-A 외) | m1·m2 "작업 중" · m0/m3/r0 "리포트 착지 · claim 미정리"(노랑) | 일치 | 표시 규칙대로. 러너 v8.11.7 48h stale 자동 정리가 m1·m2 만 돌고 m0/m3/r0 은 아직(그 허브가 일을 집어야 도는 구조 추정) |
| 3 | 막힘 | 오늘 blocked 5 — M1-1211-C(kyu) · M2-1211-A(kyu) · M2-1211-B(kyu) · M2-1211-C(oke) · R0-1211-A(kyu) | ■주의 0 · 화면에 막힘 줄 없음 · allPromptEntries 에는 5건 **들어옴** | **불일치(4일째 · 절반 고침)** | 수집은 고쳐짐. `scripts/watch/ci-watch-render.mjs` 818행 allAlerts = runnerAlerts+ciAlerts 만 → blocked claim 을 ■주의·화면에 안 씀 |
| 4 | 오늘 완료 | done 4 — M0-1211-A · M1-1211-D · M3-1211-A · R0-1211-B | ✔완료 3 | 일치(규칙) | `collect-view.mjs` 가 r0(리뷰)를 따로 셈 → 프롬프트 허브 3 = 맞음 |
| 5 | 오늘 CI잡 | status/ci/2026-12-11.jsonl 1건(storeport runner-watch 19:55Z = 02:55 WIB · mac-light ✓) · cloud 0 | CI잡 1 · MBP 1건·18s | 일치 | 오전 0 → 이제 1. WIB 날짜 집계 정상 |
| 6 | CI 러너 상태 | ci_runners 8대 online · 이름이 기기 이름으로 돌아옴(ci-box-*-imac ×4 · MBP ·curiocity-mac-*) · iMac listener 4 | 4풀 MBP·iMAC 전부 "쉼" · 미분류 경고 없음 | **일치(오전 불일치 해소)** | 러너 v8.11.7 투입으로 이름 보고 정상화 |
| 7 | 아이맥 heartbeat | imac.json 09:40:35Z → 약 1분 · health ok | 경보 없음 | 일치 | — |
| 8 | 러너 응답 나이 | all.json at 09:40:45Z | heartbeat 1분전 · runner v8.11.7 | 일치 | — |
| 9 | 러너 경보 | last_error null · git ahead 0 behind 0 · gh/claim_push 경보 null · self-update blocked 마지막 05:04Z(이후 없음 · v8.11.5→v8.11.7 적용됨) | runnerAlerts [] | 일치(지금 경보 거리 없음) | 오전 경보 누락 문제는 원인이 풀려 현재 무해 · 코드 쪽 감지 공백은 그대로 |
| 10 | 마지막 CI(리포별) | storeport 12-10 19:55Z ✓ · fork 12-07 10:51Z Lint ✓ · relay 09:40Z sim-charter-check cancelled | 같은 값 · fork "17:51 WIB (5690분 전)" 날짜 없음 | 일치(값) · 표기 문제 그대로 | `ci-watch-render.mjs` 오늘 아닌 런 날짜 미표기 · 그리고 이 구역 제목이 "오늘 CI잡" 인데 옛 런이 섞임 |
| 11 | PR CI | 오늘 머지 relay #226(charter ✓ dup-gate ✓) · #227(charter ✓ dup-gate ✓) · storeport/fork 오늘 PR 0 | PR 0 (storeport/fork 집계) | 일치 | — |
| 12 | 원자료 신선도·버전 | 09:41:42Z · 1.48 | 1.48 | 일치 | — |

일치 11 (#1 #2 #4~#12) / 불일치 1 (#3)

### 오전보다 나아진 것
- 러너 self-update 막힘 해소: #226(M1-1211-B) 머지 뒤 05:04Z 를 끝으로 blocked 이벤트 끊김 → 현재 v8.11.7(#227 까지 적용).
- CI 러너 4풀 OFF 오판 해소(이름 보고 정상화).
- blocked claim 이 allPromptEntries 에 들어오기 시작(수집 쪽 반쯤 고침).
- 48h 넘은 started claim 자동 정리(m1·m2 분 약 25건 stale-auto blocked) + orphan-recover 로 옛 done/blocked 정리.

### 말이 안 되는 조합
- blocked 5건(그중 Kyu 몫 4건)이 원자료에는 있는데 ■주의 0 · 화면 어디에도 없음 → Kyu 가 막힌 일을 tower 로 알 수 없음.
- "오늘 CI잡 1" 구역 안에 fork 12-07 런이 날짜 없이 "5690분 전"으로 섞여 보임.
- 옛 started claim 이 m0(10여 건)·m3·r0 에는 여전히 남음 — 같은 정리 규칙이 허브마다 다르게 적용됨.

### 기본 브랜치 CI·실서버 e2e
- storeport main: 마지막 커밋 12-08 02:26Z(#546) · 마지막 CI 12-10 19:55Z runner-watch ✓ · 실패 기록 없음.
- fork master: 마지막 커밋 12-07 10:49Z(#350) · 마지막 CI 12-07 10:51Z Lint ✓ · 그 뒤 런 없음.
- 🔴 **fork 실서버 e2e 공백 약 95시간** (마지막 성공 12-07 10:35Z) — 실패 아님 · 실행 없음. 진행 중 M2-1211-D(iMac 단독 CI 준비 진단 · POS fork e2e 통과 확인 포함)가 이 일과 겹침.

### 고칠 것 (발부는 메인 오케 창에서)
1. 🔴 fork 실서버 e2e 1회 실행(약 95시간 공백) — M2-1211-D 진단 결과로 iMac 이 집는지 확인되면 바로 수동 1회 + `e2e-cd-pos.yml` 정기 실행(schedule) 추가 검토.
2. `scripts/watch/ci-watch-render.mjs` 818행 — allAlerts 에 오늘 blocked claim(특히 blocked_by=kyu) 포함 → ■주의 숫자·주의 구역 표시.
3. 러너 48h stale started 자동 정리를 허브 구분 없이(m0·m3·r0 포함) 돌게 — 지금은 일을 집은 허브만 정리되는 것으로 보임(hub-runner 의 stale-auto 호출 위치).
4. `scripts/watch/runner-alerts.mjs` `computeRunnerAlerts()` — self-update blocked 반복 감지(오늘 오전처럼 2시간 막혀도 조용했던 공백 · 지금은 원인 해소).
5. `ci-watch-render.mjs` 오늘 아닌 마지막 런 날짜 표기(또는 "오늘 CI잡" 구역과 분리).

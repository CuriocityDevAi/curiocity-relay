# tower 검증 2026-12-24

## 오전 (11:41 WIB · 예약 작업)

### 1차 출처 요약 (04:41~04:45Z 기준)
- claims(오늘 WIB = 12-23T17Z~): done 8(프롬프트 5: M2-1219-DE·DF·DG · M1-1219-DA · M0-1219-DE / 리뷰 3: R0-1219-ER·ES·ET) · 지금 started 0 · 48시간 안 blocked 0(마지막 M1-1219-CW 12-21T22:15Z = 54시간 전) · 안 집힌 큐 0(이 실행 발부 전)
- 다섯 허브 모두 쉼(runner-status hubs.current 전부 null · 마지막 활동 r0 03:13Z · m3 12-21)
- Air: runner-status all.json at 04:41:51Z(1분 이내) · v8.11.14+6cdab37 · last_error null · selfupdate-blocked 새 파일 없음(마지막 12-12)
- iMac: ci-box heartbeat 04:38:51Z · health=ok · listener 4 · github reachable · postgres alive
- 열린 alert 이슈 0
- 오늘(WIB) 머지: storeport #756(03:00Z) · #757(03:22Z) · #754(이 실행 자동 머지) · relay #412 · #413 · fork 0
- ✅ storeport main 초록 회복: heavy-mac-cd 03:17Z · 03:42Z success(ci-box-storeport-heavy-imac). 어제의 빨강(584ba69 · 맥북) 해소
- 실서버 e2e: 마지막 실행 12-23 02:26Z success(26시간 전). 12-24 02:38Z nightly-decide 는 success · e2e 는 skipped(설계대로 "바뀐 것이 있을 때만" · #370). 공백 아님으로 판정
- CI 러너(GitHub 기준): iMac 4 online · **맥북 storeport-heavy(MacBook-Pro-M1) · storeport-light(curiocity-mac-light) offline** · fork 맥북 2 = off_expected · 줄 대기 0
- 오늘 CI 잡 기록 73줄(success 52 · skipped 13 · cancelled 8) · tower 집계 규칙(isCountableJob) 적용 27

### 원자료
- state.json 04:40:57Z(신선 · 4분) · tower v1.64 = main v1.64 · claimsDoneToday 5 · claimStartedCount 0 · summaryJobs 27 · summaryPR 2 · runnerAlerts 1(mbp_runner_offline) · ciAlerts 0 · cloud 0/8

### 대조표
| # | 항목 | 1차 값 | tower 값 | 판정 | 원인 추정 |
|---|---|---|---|---|---|
| 1 | 진행 중 프롬프트 | 0 | 0 | 일치 | — |
| 2 | 허브별 상태 | 5 허브 쉼 | hubPending 전부 빈칸 | 일치 | — |
| 3 | 오늘 완료 | 프롬프트 5 + 리뷰 3 | 5 | 일치 | `collect-view.mjs` `countDoneOn` 이 리뷰를 따로 셈(설계) |
| 4 | 막힘(48시간) | 0 | 경보 없음 | 일치 | — |
| 5 | 클라우드 한도 | 0/8 | 0/8 | 일치 | — |
| 6 | 오늘 CI 잡 | 27(같은 규칙 재계산) | 27 | 일치 | — |
| 7 | 무거운 CI 줄 | 대기 0 · 진행 0 | 0 | 일치 | — |
| 8 | iMac heartbeat | 6분 · ok | online · 3분 · listener 4 | 일치 | — |
| 9 | Air 러너 응답 · 버전 | 1분 · v8.11.14+6cdab37 | 같음 | 일치 | — |
| 10 | 러너 오류 | null | 경보 없음 | 일치 | — |
| 11 | 오늘 타임라인 | m0 1 · m1 1 · m2 3 · r0 3 | 같음 | 일치 | — |
| 12 | CI 러너 기계별 | iMac 4 online · 맥북 storeport 2 offline | 같음 · 🔴 "맥북 CI 러너 2개 꺼짐" | 일치 | Air all.json 은 heavy 3 · light 1 로 나눔(라벨 분류 차이 · 합계 4 같음) |
| 13 | 실서버 e2e | 26시간 전 초록 · 오늘 결정=건너뜀 | 경보 없음 | 일치 | — |
| 14 | storeport main CI | 초록(03:42Z) | success 03:42Z · 경보 없음 | 일치(어제 빨강 해소) | — |
| 15 | 다시 돌린 CI 잡 기록 | 어제 04:51Z 재실행 실패 여전히 jsonl 에 없음 | 없음 | **불일치(어제와 같음)** | 수정 PR relay #411(M1-1223-A) 열림 · R0 리뷰 없음 → **R0-1224-A 발부** |
| 16 | PR별 CI | #754 ci-summary 전부 초록 | summaryPR 2 | 일치 | — |
| 17 | tower 버전 | main v1.64 | v1.64 | 일치 | — |

일치 16 / 불일치 1 (#15)

### 말이 안 되는 조합
- 없음. (맥북 러너 경보: storeport 맥북만 빨강 · fork 맥북은 off_expected — #406 설계대로지만 맥북이 개인 노트북이라 꺼져 있을 때마다 빨강이 뜸)

### 자동 수리
- 한 줄: tower 검증 일치 16 / 불일치 1 · 자동 발부 1건 · 자동 머지 1건 · 보고만 3건 · e2e ✓ · Air ✓ · iMac ✓
- 자동 머지 1건
  - **storeport #754**(M0-1223-A) squash 머지 → ba7a512. R0-1223-A `판정: APPROVE`(blocker 0) · ci-summary 전부 초록 · 바뀐 파일 `.github/actions/heavy-steps/action.yml` 하나(제품 코드 0). CI 에서 careagent-brain 시험 기본 시간 제한 5초 → 30초. 맥북 러너에서의 초록은 맥북이 다시 켜진 뒤 main run 으로 확인 필요
- 자동 발부 1건
  - **R0-1224-A**(sonnet) — relay #411 리뷰(CI 재실행 기록 누락 수리). ci-health.mjs 는 Air 러너가 불러 쓰는 코드라 preflight 로그 · API 예산 · 러너 안전까지 확인. APPROVE 면 다음 실행에서 자동 머지 → 머지 뒤 Air 버전·selfupdate-blocked 확인
- 보고만
  1. 🟡 맥북(개인 노트북) storeport CI 러너 2개 꺼짐 → tower 빨강 경보. 지금 줄 대기 0 이라 일은 iMac 이 다 받는 중. 노트북을 켜면 풀림 · 꺼져 있어도 되는 기기라면 storeport 맥북도 fork 처럼 off_expected 로 볼지 Kyu 판단
  2. 🟡 `light-cloud-fallback` 의 `route-heavy.sh --main-watch` 옛 커밋 문제(어제 M0-1223-A 가 찾음) — 원인 미검증이라 이번에도 발부 안 함
  3. 🟡 오래 열린 제품 PR: storeport #751(docs plan · 12-22) · relay #407(wing 사진 · 12-21) — 제품 범위라 판단은 메인 오케/Kyu

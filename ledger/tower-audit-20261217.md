# tower 검증 2026-12-17

## 오전 (11:41 WIB · 예약 작업)

### 1차 출처 요약 (04:41~04:50Z 기준)
- claims(오늘 WIB = 12-16 17:00Z~): done 92(만드는 허브 66 · 리뷰 26) · started 5(M0-1217-J · M1-1217-S · M2-1217-AC · M3-1217-L · R0-1217-AF) · blocked 4(M3-1217-B · M1-1217-K · M1-1217-P · M3-1217-I · 모두 60분 상한) · cancelled 6(오케가 R0 일감을 다른 허브로 옮김)
- runner-status all.json: at 04:44:24Z(신선) · **v8.11.14+6cdab37** · pid 72838 · last_error null · draining false · mem 8.52/16GB normal
- 러너 갱신 확인: #320 · #311 · #271 머지 뒤 v8.11.13 → v8.11.14 로 올라감 · events/runner-selfupdate-blocked-* 오늘 0(마지막 12-12)
- 열린 alert 이슈 0
- iMac ci-box: 04:41:46Z health=ok · 어제 오후 검증 뒤 최대 간격 5.9분 · listener 4 · 디스크 78GB · postgres alive · tailscale up
- 오늘 머지: storeport 15 · fork 2(#364 · #365) · relay 19
- 열린 PR(오늘 것): storeport #606 · #608 · fork #366 · relay #326 · #316 · #315 · #308
- storeport main(131dd71) 큰 시험: 마지막 완주 초록 01:59Z(#599). 그 뒤 머지 4번이 잇달아 앞 실행을 취소 → 지금 도는 중. 각 PR 은 머지 전에 초록이었음
- 🔴 실서버 e2e(`e2e-cd-pos`): 마지막 초록 = 12-16 21:46Z 무렵(fork #364 ci-summary). 그 뒤 기록으로 확인되는 2번 **연속 빨강**
  - 03:10Z · storeport #602 head `28c8605`(손님 화면 1)
  - 04:45Z · 가지 M0-1217-J(fork #366 · 손님 화면 2) — 결론은 tower 의 GitHub 조회값
  - Actions 로그 · 체크 API 403 → 어느 시험이 왜 빨강인지 미검증

### 원자료
- state.json 04:48:08Z(신선) · tower v1.56(main 과 같음) · claimsDoneToday 66 · runnerAlerts 4 · ciAlerts 0 · 클라우드 3/8 · ciLogLeak **false**(어제 오후 불일치가 relay #271 머지로 해소)

### 대조표
| # | 항목 | 1차 값 | tower 값 | 판정 | 원인 추정 |
|---|---|---|---|---|---|
| 1 | 진행 중 프롬프트 | 5 | 5 | 일치 | — |
| 2 | 허브별 상태 | M0-J · M1-S · M2-AC · M3-L · R0-AE→AF | 같음 | 일치 | — |
| 3 | 오늘 완료 | 만드는 허브 66(+리뷰 26) | 66 | 일치 | tower 는 리뷰를 따로 셈(`collect-view.mjs`) |
| 4 | 막힘 | 4 | 4 | 일치 | 후속 일감은 메인 오케가 이미 냄 |
| 5 | 오늘 CI 잡 | 50(건너뜀 · 취소 · 표시용 잡 · 요약 글쓰기 26 을 뺀 수) | 76 | **불일치** | `ci-watch-render.mjs` isMarkerJob 이 잡 이름만 봄. 워크플로 `ci-summary` 의 잡 이름은 `post` 라 걸러지지 않음. 같은 까닭으로 "storeport 마지막 CI" 가 `ci-summary` ✓ 로 나오기도 함 |
| 6 | 클라우드 한도 | 끝난 것 3 + 도는 것 1(#606) | 3/8 | 일치 | 끝난 것만 셈 |
| 7 | iMac heartbeat | 04:41Z ok | online · listener 4 | 일치 | — |
| 8 | Air 러너 응답 · 버전 | 04:44Z · v8.11.14+6cdab37 | ok · 같은 버전 | 일치 | — |
| 9 | 러너 경보 | last_error null · 막힌 claim 4 | 4 | 일치 | — |
| 10 | PR별 CI | #606 · #608 도는 중 · **fork #366 실서버 e2e 빨강** | CI 경보 0 | **불일치** | 마지막 CI 줄에는 ✗ 가 있으나 `ciAlerts` 에 e2e 빨강이 없음(`tower.mjs` computeCiAlerts · computeCiSummaryAlerts). storeport PR 쪽 ci-summary 도 "트리거 ✅" 만 보임 |
| 11 | CI 러너 기계별 | iMac 4대 | iMac 4 · MBP 꺼짐(정상) | 일치 | — |
| 12 | 원자료 신선도 | 1~2분 | — | 일치 | — |
| 13 | 기본 브랜치 마지막 CI | storeport main 완주 초록 01:59Z · 실패 없음 | 경보 없음 | 일치 | — |

일치 11 / 불일치 2

### 말이 안 되는 조합
- storeport #602 는 ci-summary "✅ all green" 인데 같은 head 의 실서버 e2e 는 03:10Z 빨강 → 03:49Z 머지. 손님 화면 흐름 PR 은 이 시험이 초록이어야 머지한다는 규칙(`scripts/oke/merge-gate.mjs` · decision-rehearsal-gate-20261127)이 지켜지지 않음. 리뷰 · 고침 리포트 둘 다 이 시험을 pending/미검증으로만 적음

### 자동 수리
- 자동 발부 0건 · 자동 머지 0건
- 발부 안 함(까닭 = 5허브 모두 started · 한 허브 = 1개 규칙). 허브가 비면 낼 것:
  1. tower(m1): ① CI 잡 수 · 마지막 CI 에서 워크플로 `ci-summary` 빼기 ② 실서버 e2e 빨강을 주의 칸에 올리기
  2. storeport CI(m0): 흐름 PR 의 ci-summary 에 "트리거 ✅" 대신 실서버 e2e 실제 결과 보이기
- 머지 안 함: relay #326(R0 APPROVE · 리뷰 실측 CI 3/3)은 설계심 코드라 자동 대상 목록 밖 → 메인 오케
- 보고만:
  1. 🔴 실서버 e2e 2연속 빨강 — 원인 미확인. 마지막 초록 뒤 storeport main 에 #588 · #596 · #600 · #602 등이 들어감. 제품 회귀인지 시험이 새 화면 규칙을 못 따라간 것인지 로그 확인 필요. 그때까지 fork #366 머지 보류 권고
  2. storeport #602 가 실서버 e2e 빨강인 채 머지됨(개발 서버 배포됨 · Kyu 실기 목록에 있음)
  3. relay #316 은 Kyu (가)/(나) 답 대기(기존 항목)
- 이 파일은 GitHub 커넥터로 커밋

## 오후 (16:41 WIB · 예약 작업)

### 1차 출처 요약 (09:41~09:44Z 기준)
- claims(오늘 WIB = 12-16 17:00Z~): done 152(만드는 허브 110 · R0 42) · started 2(M3-1217-RA · R0-1217-ASA) · blocked 5(오전 4 + M2-1217-AE · 모두 60분 상한) · cancelled 6
- runner-status all.json: at 09:43:55Z(신선) · **v8.11.14+6cdab37** · pid 72838 · last_error null · draining false · mem 11.37/16GB normal · m0 · m1 · m2 쉼
- events/runner-selfupdate-blocked-* 오늘 0 · 열린 alert 이슈 0
- iMac ci-box: 09:41:44Z health=ok · 오전 검증 뒤 간격 5~6분 · listener 4 · 디스크 71GB · postgres alive · tailscale up
- 오늘 머지 51: storeport 18 · fork 3(#364 · #365 · #367) · relay 30
- 열린 PR(오늘 것): storeport #612 · #609 · fork #369 · #368 · #366 · relay #342 · #341 · #340 · #339 · #338 · #337 · #335 · #315 · #308
- storeport main(ce99b19): 무거운 시험 초록(근거 = M0-1217-QA · M1-1217-AA 의 `--main-watch` DRY_RUN `reason=green` · 이 작업이 직접 조회한 것은 아님)
- 🔴 fork master(5cebd5b): CI `assertions` 빨강 07:23Z~ (#367 이 명세 목록 등록을 빠뜨림) → 고침 fork #369(ci-summary 초록 · 리뷰 없음)
- 🔴 실서버 e2e: fork master 로 돈 것은 03:10 · 04:45(#366) · 05:43Z 빨강. 원인 = 낡은 시험 helper(M2-1217-AJ 진단 · 제품 고장 아님). 고침 fork #368 가지에서는 07:42 · 07:54 · 08:15Z 3번 잇달아 초록 → #369 → #368 머지 뒤에야 master 가 낫는다. 오전 "원인 미확인" 항목은 이것으로 풀림
- 체크 API 403 · `gh` 는 이 세션에서 리포 접근이 꺼져 있음 → PR 은 GitHub 커넥터와 ci-summary 코멘트로, CI 잡은 `status/ci/2026-12-17.jsonl` 로 봄

### 원자료
- state.json 09:43:54Z(신선) · tower v1.56(main 과 같음) · claimsDoneToday 110 · runnerAlerts 6 · ciAlerts 0 · 클라우드 4/8 · ciLogLeak false

### 대조표
| # | 항목 | 1차 값 | tower 값 | 판정 | 원인 추정 |
|---|---|---|---|---|---|
| 1 | 진행 중 프롬프트 | 2 | 2 | 일치 | — |
| 2 | 허브별 상태 | M3-RA · R0-ASA · 나머지 쉼 | 같음 | 일치 | — |
| 3 | 오늘 완료 | 만드는 허브 110(+R0 42) | 110 | 일치 | — |
| 4 | 막힘 | 5 | 5 | 일치 | — |
| 5 | 오늘 CI 잡 | 128(tower 마커 · 건너뜀 · 취소 · neutral · 요약 글쓰기 뺀 수) | 191 | **불일치** | 191 = 128 + `ci-summary`/`post` 61 + neutral 2. `ci-watch-render.mjs` isMarkerJob 이 잡 이름만 봄 · "storeport 마지막 CI" 도 ci-summary 로 나옴. 오전 #5 와 같음 → M1-1217-AB 진행 중 |
| 6 | 클라우드 한도 | heavy-cloud 4 | 4/8 | 일치 | — |
| 7 | iMac heartbeat | 09:41Z ok | online · listener 4 | 일치 | — |
| 8 | Air 러너 응답 · 버전 | 09:43Z · v8.11.14+6cdab37 | ok · 같은 버전 | 일치 | — |
| 9 | 러너 경보 | 막힌 claim 5 + fork master CI 빨강 1 | 6 | 일치 | — |
| 10 | PR별 CI · 실서버 e2e | 초록 #612 · #369 · #609(단 e2e 행은 "트리거"만) / 빨강 #368(assertions) | 경보 0 | **불일치** | e2e 빨강을 올리는 규칙이 없음(`tower.mjs` computeCiSummaryAlerts). 지금 최근 1건은 초록이라 당장 틀린 표시는 아님 · 오전 #10 과 같은 구멍 → M1-1217-AB |
| 11 | CI 러너 기계별 | iMac 4대 | iMac 4 · MBP 꺼짐(정상) | 일치 | — |
| 12 | 원자료 신선도 | 1분 안 | — | 일치 | — |
| 13 | 기본 브랜치 CI | fork master 빨강 · storeport main 초록 | fork main CI 실패 경보 · storeport 경보 없음 | 일치 | — |

일치 11 / 불일치 2

### 말이 안 되는 조합
- storeport #609 는 ci-summary "all green" 이지만 실서버 e2e 는 05:43Z 빨강 → 07:54Z(#368 가지로 다시 돌림) 초록이었다. ci-summary 만 보면 그 사이 빨강을 알 수 없다(오전 #602 와 같은 구멍)

### 자동 수리
- 자동 발부 1건: **M1-1217-AB**(sonnet · 09:44:33Z started 확인) — tower 오늘 CI 잡 수에서 요약 글쓰기 · neutral 빼기 + 실서버 e2e 빨강을 주의 칸에
- 자동 머지 0건
  - storeport #612(CI 배차 · 제품 코드 0 · CI 초록 · clean · head 266bc2f): APPROVE 는 있으나 리뷰한 허브가 R0 이 아니라 M1(M1-1217-AA). 이 예약 작업의 조건은 "R0 APPROVE" 라 머지하지 않음 → 메인 오케가 판단
  - fork #369: CI 초록 · 리뷰 없음 / fork #368: M0 이 APPROVE · assertions 빨강이라 #369 가 먼저 / relay #338: R0 판정은 CHANGES 이고 고친 head 5073f65 는 아직 재리뷰 없음
- 리뷰 발부 안 함: R0 이 R0-1217-ASA 진행 중(한 허브 = 1개 규칙). R0 이 비면 낼 것 = ① fork #369(손님 화면 2 까지 막고 있음) ② relay #338 재리뷰
- 보고만:
  1. storeport ci-summary 의 e2e 행에 실제 결과를 보이게 하려면 fork 를 읽는 비밀 토큰 쓰임을 넓혀야 할 수 있음(설정 비밀값 = 보고만) → 발부하지 않음
  2. 러너 설정이 없어 sim-replay 가 fork #367 · #369 에서 재생하지 않음(중립 · PR 은 안 막음)
  3. relay #339~#342 · #337 은 설계심, #335 는 Kyu 답 대기 → 메인 오케 몫
- 이 파일과 큐 파일은 GitHub 커넥터로 커밋

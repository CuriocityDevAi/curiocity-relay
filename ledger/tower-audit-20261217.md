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

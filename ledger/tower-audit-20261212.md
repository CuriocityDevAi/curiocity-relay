# tower 검증 2026-12-12

## 오전 (11:41 WIB · 예약 작업)

### 1차 출처 요약
- claims: 오늘(WIB) done 33 · started 0 · 오늘 blocked 남은 것 0 (어제 blocked 6건 M1-1211-C·M2-1211-A/B/C·M3-1212-A·R0-1211-A 는 03:10Z 일괄 done 정리)
- runner-status all.json: 04:41:54Z · v8.11.10 · pid 13914 · last_error null · hubs.current 전부 null · mem 15.39/16GB pressure normal 스왑 0
- self-update blocked 오늘 6건(01:27~02:58Z · v8.11.7 · selftest m1211c-paste-send 실패) → #253(M1-1212-G) 03:04Z 머지 뒤 v8.11.10 적용 · 이후 새 blocked 없음
- iMac ci-box heartbeat 04:39:13Z · health ok · listener 4 · worker 0 · tailscale up
- CI: 오늘 잡 1 (storeport runner-watch 03:30Z · ci-box-storeport-light-imac ✓) · cloud 0
- PR: relay #255(M1-1212-H) open · charter ✓ dup-gate ✓ · R0 리뷰 없음 / 오늘 머지 relay #246~#254 / storeport·fork 오늘 PR 0
- 기본 브랜치: storeport main 마지막 머지 #550(12-11 09:59Z) · 실패 기록 없음 · fork e2e-cd-pos 12-11 13:51Z ✓(약 15시간 · tower 경유 값, gh 토큰 무효로 Actions 직접 조회는 미검증)

### 대조표
| # | 항목 | 1차 값 | tower 값 | 판정 | 원인 추정 |
|---|---|---|---|---|---|
| 1 | 진행 중 프롬프트 | 0 | 0 | 일치 | — |
| 2 | 허브별 상태 | 5허브 쉼 · queue 대기 0 | hubPending 전부 빈 | 일치 | — |
| 3 | 오늘 완료 | 33 | 23 | **불일치** | 원자료 03:05Z 에 멈춤 — `gh-truth.mjs` refreshGhTruth 기동 fetch 실패 후 재시도 없음(DEFAULT_FETCH_SEC=0) |
| 4 | 막힘 | 0 (전부 done) | runnerAlerts blocked 6 | **불일치** | 같은 원인(옛 claims 사본) |
| 5 | 오늘 CI잡 | 1 (iMac light ✓) | 1 · imac 1 | 일치 | — |
| 6 | iMac heartbeat | 04:39Z (약 2분) · ok | imacJudge unknown · 96분 | **불일치** | 같은 원인 |
| 7 | Air 러너 응답·버전 | 04:41Z (0분) · v8.11.10 | "러너 확인 불가(시도 10:06)" · v8.11.7 · 95분 · 러너 재시작 경고 | **불일치** | 같은 원인 · pickGhAllJson 이 옛 사본만 가짐 |
| 8 | 러너 경보 | last_error null · self-update 막힘 해소 | selfupdate 경보 없음 | 일치 | — |
| 9 | CI 러너 기계별 | iMac listener 4 · heavy 3 / light 1 online | iMac 판정 unknown(원래 값 유지) | **불일치** | #6 과 같음 |
| 10 | PR별 CI | #255 ✓✓ · storeport/fork 0 | PR 0 | 일치 | — |
| 11 | 원자료 신선도·버전 | state.json 04:40:59Z · 1.51(main 1.51) | 1.51 | 일치 | — |
| 12 | 기본 브랜치 CI·e2e | 실패 없음 · fork e2e 15시간 전 ✓ | 같은 값 | 일치 | — |

일치 7 / 불일치 5

### 말이 안 되는 조합
- state.json 은 1분 전에 올라왔는데(_fetchedAt 04:40Z) 안의 Air·iMac·claims 값은 95분 전(03:05Z) — 서버는 살아 있고 GitHub 사본만 얼어 있음
- "러너 확인 불가 · v8.11.7" 표시 아래 Air 러너는 이미 v8.11.10 으로 2분마다 보고 중
- 이미 done 처리된 claim 6건이 ■주의 막힘으로 남음

### 자동 수리
- 자동 발부 M1-1212-I (opus): ci-watch-web/gh-truth GitHub fetch 재시도 + 서버 기본 60초 — 대조표 #3 #4 #6 #7 #9 · #255 와 파일 겹침 → #255 먼저 머지 시 rebase
- 자동 발부 R0-1212-J (sonnet): PR #255 리뷰(hubs-tmux 포함 → self-update preflight 로그 요구) — 자동 머지는 다음 실행
- 자동 머지 0건 (조건 충족 PR 없음)
- 보고만 0건
- 참고: 이 실행 환경은 relay git push 권한이 없어 GitHub 커넥터로 커밋함

## 오후 (16:42 WIB · 예약 작업)

### 1차 출처 요약
- claims: 오늘(WIB) done 36 (프롬프트 허브 m* 24 · 리뷰 r0 12) · started 0 · blocked 0 · queue 미투입 0
- runner-status all.json: 09:41:36Z · v8.11.10 · pid 13914 · last_error null · hubs.current 전부 null · mem 15.92/16GB pressure normal 스왑 0
- self-update blocked 오늘 6건 그대로(마지막 02:58Z) · #255·#256 머지 뒤 새 blocked 없음 · 버전 v8.11.10 유지
- iMac ci-box heartbeat 09:38:33Z · listener 4 · worker 0 · 메모리 여유 45% · 디스크 100GB · github 127ms
- CI: 오늘 잡 1 (storeport runner-watch 03:30Z ✓) · cloud 0 · 대기 0
- PR: 오늘 머지 relay #238~#256 (19건) · relay 열린 PR 0 · storeport·fork 오늘 PR 0 · 열린 alert 이슈 0
- 기본 브랜치: storeport main 마지막 #550(12-11 09:59Z) · fork master 12-11 이후 커밋 0 → e2e-cd-pos 마지막 12-11 13:51Z ✓(약 20시간 · 새 커밋이 없어 공백 정상) · Actions 직접 조회는 gh 토큰 무효로 미검증

### 대조표
| # | 항목 | 1차 값 | tower 값 | 판정 | 원인 추정 |
|---|---|---|---|---|---|
| 1 | 진행 중 프롬프트 | 0 | claimStartedCount 0 · 진행 0 | 일치 | — |
| 2 | 허브별 상태 | 5허브 쉼 · queue 대기 0 | hubPending 전부 빈 | 일치 | — |
| 3 | 오늘 완료 | m* 24 (+ r0 12) | claimsDoneToday 24 | 일치 | tower 는 프롬프트 허브만 셈(collect-view.mjs isPromptHub) · 오전 "33 vs 23" 중 일부는 정의 차이였음 |
| 4 | 막힘 | 0 | runnerAlerts 0 | 일치 | #256 재시도로 해소 |
| 5 | 오늘 CI잡 | 1 | summaryJobs 1 · mac-light 1 | 일치 | — |
| 6 | iMac heartbeat | 09:38Z (약 3분) | imacJudge online · 3분 · listener 4 | 일치 | #256 로 해소 |
| 7 | Air 러너 응답·버전 | 09:41Z · v8.11.10 | airJudge ok · v8.11.10 · 1분 | 일치 | #256 로 해소 |
| 8 | 러너 경보 | last_error null | 경보 없음 | 일치 | — |
| 9 | CI 러너 기계별 | heavy 3 / light 1 online · iMac listener 4 | 같은 값 | 일치 | — |
| 10 | PR별 CI | 열린 PR 0 (relay·오늘분) | PR 0 | 일치 | — |
| 11 | 원자료 신선도·버전 | state.json 09:41:05Z(1분) · ghFetch ok · 1.52 | 1.52 · "GitHub 2초 전" | 일치 | — |
| 12 | 기본 브랜치 CI·e2e | 실패 없음 · fork e2e 20시간 전 ✓ | lastCiByRepo 같은 값 | 일치 | — |

일치 12 / 불일치 0

### 말이 안 되는 조합
- 없음

### 자동 수리
- 자동 발부 0건 (고칠 것 없음)
- 자동 머지 0건 (#255·#256 은 메인 오케가 이미 머지 · 열린 개발 환경 PR 중 R0 APPROVE+CI 초록 없음)
- 보고만 1건: fork #336 (M1-1203-G ci route · MBP 넘김) 12-03부터 열린 채 — storeport #550 이 MBP 넘김 기본 off 로 같은 방향을 정리해 낡았을 가능성 · 닫기는 삭제성 판단이라 Kyu/메인 오케 몫
- 참고: Air 메모리 15.92/16GB 이지만 pressure normal · 스왑 0 → 경보 아님

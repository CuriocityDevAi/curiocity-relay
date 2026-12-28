# tower 검증 2026-12-28

## 오전 (11:41 WIB · 예약 작업)

### 1차 출처 요약 (04:41~04:50Z 기준)
- relay main claims(오늘 = 12-27 17:00Z 이후): done 프롬프트 73(m0 · m1 · m2 · m3) + 리뷰 27(r0) · 04:41Z 에 started 5(M0-1219-HI · M1-1219-HU · M2-1219-HN · M3-1219-CV · R0-1219-KC) — 04:42Z M0-1219-HI · 04:43Z M1-1219-HU done · 오늘 blocked 2(M1-1219-HE · M2-1219-GU · 둘 다 timeout 60m) · 48시간 blocked 4 · 안 집힌 큐 0
- iMac `status/ci-box/imac.json` 04:39:23Z · heartbeat 커밋 04:39:55Z(2분) · health ok · listener 4 · worker 1(storeport main heavy-mac-pos-shard 1) · **디스크 74GB**(12-27 오후 59 → 회복) · 스로틀 없음 · tailscale up · **swap 18.4GB 사용 · 남은 swap 1.1GB**
- runner-status `all.json` 04:41:13Z(신선) · pid 37978 · runner v8.11.16+ed64695 · last_error null · mem 13.6/16GB · **swap 32.7GB · pressure warn**(12-27 오후 8.0GB)
- events/runner-selfupdate-blocked-* 오늘 0건(마지막 12-12)
- 실서버 e2e: fork `e2e-cd-pos` case 1(실서버) 02:15Z success(storeport c0da7f66 · fork fecc9570)
- storeport main: #920 묶음(c0da7f6 · 23:20Z) 에 main `ci` 실행이 **두 번**(23:20:58Z · 23:21:34Z 생성) — 첫 번째 전부 초록(00:41Z heavy-mac-pos) · 두 번째 heavy-mac-cd 01:24Z 실패 → 나머지 취소 · heavy-mac-pos 01:26Z 빨강. #937 묶음(d5038a7 · 04:28Z) main CI 도는 중. 24시간 연속 빨강 아님
- 오늘 CI 잡(`isCountableJob`, 스냅샷 시점 파일 = 11:39 커밋) 52 · 실패 7(PR #906 · #920 ×3 · #937 · main ×2)
- 열린 PR(개발 환경): relay #432(M1-1227-A · R0-1227-A APPROVE · CI 3/3) · relay #441(M2-1219-HM worktree-sweep · CI 3/3 · **R0 리뷰 없음**) · fork #336(12-03 방치 그대로)
- 오늘 머지 PR: storeport #909 · #920 · #937(제품 묶음)

### 원자료
- state.json 04:41:32Z 커밋(신선 · 0분) · tower v1.66 = main · claimsDoneToday 73 · claimStartedCount 5 · summaryJobs 52 · runnerAlerts 5(mbp_runner_offline 1 + claim_blocked 4) · ciAlerts 0 · cloud quota 0/8(실제 light-cloud-fallback 2) · hubPending 전부 빈 칸 · airJudge ok 0분 · imacJudge online 2분

### 대조표
| # | 항목 | 1차 값 | tower 값 | 판정 | 원인 추정 |
|---|---|---|---|---|---|
| 1 | 진행 중 프롬프트 | 5 | ●진행 5 | 일치 | — |
| 2 | 허브별 상태 | 5개 모두 일하는 중(ID 같음) | 같음 | 일치 | — |
| 3 | 허브 카드 색·이유 | 29분 일감 4개 · 상한 60분(budget_s 3600 · queueLimits 60) · 예상 45분 → 정상 | 노랑 "허브작업 29분 (상한 초과)" ×3 · M1 46분 빨강 "상한 초과" | **불일치** | `scripts/watch/thresholds.mjs` hub 28/40 고정(옛 "상한 40분" 기준) · `pipeline-view.mjs` 가 `thresholdOverride` 를 안 채움 · `defaultReason` hub 문구가 늘 "상한 초과" |
| 4 | 오늘 완료 | 프롬프트 73 + 리뷰 27 | 73 | 일치 | 리뷰 따로 셈(설계) |
| 5 | 막힘(48시간) | 4(GH · GN · HE · GU) | 4 | 일치 | — |
| 6 | 안 집힌 큐 | 0 | 0 | 일치 | — |
| 7 | 클라우드 | heavy-cloud 실행 0 · light-cloud 2 | 0/8 · 잡 2 | 일치 | — |
| 8 | 오늘 CI 잡 | 52 | 52 | 일치 | — |
| 9 | 무거운 CI 줄 | main 1 대기 · 1 실행 | queued 1 · heavy_busy 1 | 일치 | — |
| 10 | iMac heartbeat | 2분 · listener 4 | online 2분 · listeners 4 | 일치 | — |
| 11 | Air 러너 응답 · 버전 | 0분 · v8.11.16+ed64695 | 같음 | 일치 | — |
| 12 | 러너 오류 | null | 경보 없음 | 일치 | — |
| 13 | CI 러너 기계별 | iMac 4 online · 맥북 offline | 같음 + mbp_runner_offline | 일치 | 맥북은 개인 노트북 |
| 14 | 실서버 e2e | 02:15Z 초록 | lastCi fork 02:15Z success | 일치 | — |
| 15 | storeport main CI | c0da7f6 첫 실행 초록 · 두 번째 실행 빨강 | 경보 없음 | 일치 | 24시간 규칙 안 · 아래 보고만 2 |
| 16 | tower 버전 | main v1.66 | v1.66 | 일치 | — |
| 17 | 원자료 신선도 | state.json 0분 | — | 일치 | — |

일치 16 / 불일치 1

### 말이 안 되는 조합
1. 29분 된 정상 일감에 "상한 초과" — 상한은 60분(대조표 3). tower 맨 윗줄 "■주의 5" 와 겹쳐 지금은 모든 일감이 늦은 것처럼 보인다.
2. 같은 main 커밋(c0da7f6) 에 `ci` 실행 두 벌 — 하나 초록 · 하나 빨강. iMac 무거운 칸을 두 시간 가까이 더 씀.

### 자동 수리
- 한 줄: tower 검증 일치 16 / 불일치 1 · 자동 발부 1건 · 자동 머지 1건 · 보고만 3건 · e2e ✓ · Air ✓ · iMac ✓
- 자동 머지 1건
  - **relay #432**(M1-1227-A) → 16f368e85(04:44Z squash) — 사용 한도 시험이 날짜에 기대지 않게(`scripts/lib/usage-limit.mjs` 선택 인자 · 동작 같음). R0-1227-A APPROVE(head cb59462 그대로) · CI charter · dup-gate · sim-unit 초록 · PR 본문 preflight 38항목 status=0 · 현 main 과 합친 사본에서 시험 11/11 · `node --check hub-runner-v8.11.mjs` 통과 · 제품 코드 0
  - 다음 실행 확인: runner-status `all.json` runner 꼬리 hash 가 바뀌었는지 · events/runner-selfupdate-blocked 새 파일 0
- 자동 발부 1건
  - **M1-1228-A**(opus) — 허브작업 카드 색·"상한 초과" 글을 일감마다 적힌 예상·상한으로 판정 · tower v1.67(대조표 3). M1-1219-HU done(04:43Z) 확인 뒤 냄. R0 리뷰 + CI 초록이면 다음 실행에서 자동 머지(R0 없으면 R0 발부 먼저)
- 발부 못 함: relay #441(M2-1219-HM worktree-sweep) R0 리뷰 — r0 가 R0-1219-KC 진행 중(한 허브 = 1개). 다음 실행에서 r0 비면 발부
- 보고만
  1. 🟡 Air swap 32.7GB(어제 8GB) · 메모리 압박 warn · iMac 남은 swap 1.1GB — 허브 5개 + CI 가 꽉 찬 상태. 계속 오르면 m1 진단 일감
  2. 🟡 storeport main 같은 커밋에 `ci` 두 벌(위 조합 2) — 왜 두 번 생기는지 원인 불명이라 보고만. 메인 오케: #937 main 실행도 두 벌인지 볼 것
  3. 🟡 오늘 timeout 60m 막힘 2건(M1-1219-HE · M2-1219-GU) — 메인 오케가 다시 냈는지 확인 필요

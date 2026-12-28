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

## 오후 (16:41 WIB · 예약 작업)

### 1차 출처 요약 (09:41~09:50Z 기준)
- relay main claims(오늘 = 12-27 17:00Z 이후): done 프롬프트 86 + 리뷰 31 · **started 0**(마지막 done = M3-1219-CX 08:54Z → 허브 5개가 약 45분째 쉼) · 오늘 blocked 2(M1-1219-HE · M2-1219-GU · timeout 60m · 오전과 같음) · 48시간 blocked 4 · 안 집힌 큐 0
- iMac `status/ci-box/imac.json` 09:37:08Z · heartbeat 커밋 09:37:43Z(4분) · health ok · listener 4 · worker 0 · 디스크 71GB · 스로틀 없음 · **swap 21.8GB · 남은 swap 0.8GB**(오전 1.1GB)
- runner-status `all.json` 09:41:30Z(신선) · pid 40908 · runner **v8.11.16+16f368e**(오전 ed64695 → #432 머지 반영 ✓) · last_error null · git ahead/behind 0 · mem 13.5/16GB · swap 24.1GB(오전 32.7) · pressure warn · **disk-low.json 09:09Z 여유 15GB(low)**
- events/runner-selfupdate-blocked-* 오늘 0건(마지막 12-12) → #432 self-update 막힘 없음 ✓
- 열린 PR(개발 환경): relay #441(M2-1219-HM · R0-1219-KF APPROVE head 9f98aa6 · CI 3/3) · relay #442(M1-1228-A · CI 3/3 · R0 없음) · fork #336(12-03 방치 그대로)
- 오늘 머지 PR: storeport 49(제품 · 묶음 S #950 열림 · ci-summary 전부 초록) · relay #432 · #441
- 🔴 **storeport · fork 의 Actions 실행 · check-runs 를 이 세션이 못 읽음**(gh: "GitHub access to this repository is not enabled for this session" 403 · MCP check-runs 403) → main CI · 실서버 e2e · 오늘 CI 잡 1차 대조는 미검증

### 원자료
- state.json 09:41:13Z 커밋(신선 · 0분) · tower v1.66 = main · claimsDoneToday 86 · claimStartedCount 0 · summaryJobs 66 · summaryPR 6 · runnerAlerts 5(mbp_runner_offline 1 + claim_blocked 4) · ciAlerts 0 · cloud 0/8(light-cloud-fallback 3) · hubPending 전부 빈 칸 · airJudge ok 0분 · imacJudge online 4분

### 대조표
| # | 항목 | 1차 값 | tower 값 | 판정 | 원인 추정 |
|---|---|---|---|---|---|
| 1 | 진행 중 프롬프트 | 0 | ●진행 0 | 일치 | — |
| 2 | 허브별 상태 | 5개 모두 쉼(current null) | 허브 큐 5개 "—" | 일치 | — |
| 3 | 허브 카드 색·이유 | 도는 일감 0 | 카드 없음 | 일치(해당 없음) | 고침 = 진행 중 #442 |
| 4 | 오늘 완료 | 프롬프트 86 + 리뷰 31 | 86 | 일치 | 리뷰 따로 셈(설계) |
| 5 | 막힘(48시간) | 4(GH · GN · HE · GU) | 4 | 일치 | — |
| 6 | 안 집힌 큐 | 0 | 0 | 일치 | — |
| 7 | 클라우드 | heavy-cloud 0 · light-cloud 3 | 0/8 · 잡 3 | 일치 | — |
| 8 | 오늘 CI 잡 | 미검증(Actions 403) | 66 | 미검증 | 세션 저장소 권한 |
| 9 | 무거운 CI 줄 | Air ci.data heavy 대기 0 · 실행 0 | 대기 — · 쉼 | 일치 | — |
| 10 | iMac heartbeat | 4분 · listener 4 | online 4분 · listeners 4 | 일치 | — |
| 11 | Air 러너 응답 · 버전 | 0분 · v8.11.16+16f368e | 같음 | 일치 | — |
| 12 | 러너 오류 | null | 경보 없음 | 일치 | — |
| 13 | CI 러너 기계별 | iMac 4 online · storeport 맥북 2 offline · fork 맥북 2 off_expected | 같음 + mbp_runner_offline | 일치 | always_on 설정대로(12-24 보고) |
| 14 | 실서버 e2e | 미검증(fork Actions 403) | lastCi fork 02:15Z success | 미검증 | 오전 1차 = 02:15Z 초록 |
| 15 | storeport main CI | 미검증(Actions 403) | 경보 없음 | 미검증 | — |
| 16 | tower 버전 | main v1.66 | v1.66 | 일치 | #442 머지 뒤 1.67 |
| 17 | 원자료 신선도 | state.json 0분 | — | 일치 | — |

일치 14 / 불일치 0 / 미검증 3

### 말이 안 되는 조합
1. Air 디스크 여유 15GB(low) 인데 허브 5개가 45분째 놀고 큐도 0 — 디스크 · swap 은 허브가 아니라 남은 폴더 · 상주 프로세스가 잡고 있음. #441(끝난 폴더 2시간) 은 방금 머지됐지만 자동 청소는 Air 04:40 에 돌아서 오늘은 안 줄어든다.
2. iMac 남은 swap 0.8GB 인데 CI 줄은 비었음 — 일 없이 swap 이 안 풀림(상주 Postgres · 러너 메모리 의심 · 원인 불명).

### 자동 수리
- 한 줄: tower 검증 일치 14 / 불일치 0(미검증 3) · 자동 발부 1건 · 자동 머지 1건 · 보고만 4건 · e2e 미검증(오전 ✓) · Air ✓ · iMac ✓
- 자동 머지 1건
  - **relay #441**(M2-1219-HM) → f9324092(09:4xZ squash) — 끝난 일감 폴더(claims done + PR 머지 또는 열린 묶음에 들어감)는 이틀 대신 두 시간만 기다리고 치운다. R0-1219-KF APPROVE(head 9f98aa6 그대로 · 앞 리뷰 KD blocker 2 고쳐짐) · CI charter · dup-gate · sim-unit 초록 · 파일 = `scripts/worktree-sweep.mjs` · 시험 · 문서 3개 · 제품 코드 0 · 러너 본체 아님. Kyu 12-28 12:23 "작업끝난 폴더 치우는 일감은 너가 자동으로 처리해줘" 범위
  - 오전 머지 #432 확인: runner 꼬리 ed64695 → 16f368e ✓ · selfupdate-blocked 새 파일 0 ✓
- 자동 발부 1건
  - **R0-1228-A**(opus) — relay #442(M1-1228-A · tower 허브 카드 색) 첫 리뷰. APPROVE + CI 초록이면 다음 실행에서 자동 머지
- 보고만
  1. 🔴 이 예약 작업 세션에 storeport · agilo-medusa-pos-fork 저장소 권한이 없다 → main CI · 실서버 e2e 1차 확인 불가. Kyu 가 claude.ai 새 채팅에서 저장소 3개(curiocity-relay · storeport · agilo-medusa-pos-fork)를 추가하고 이 예약 작업을 그 채팅에서 다시 만들어야 풀림
  2. 🟡 허브 5개 45분째 유휴 · 큐 0 — 메인 오케가 다음 일감을 낼 차례(제품 판단이라 자동 발부 안 함)
  3. 🟡 Air 디스크 15GB(low) · swap 24GB · iMac 남은 swap 0.8GB — 오늘 밤 04:40 청소가 새 2시간 규칙으로 돈 뒤 다음 오전 실행에서 다시 잼
  4. 🟡 맥북 storeport CI 러너 2개 꺼짐 경보 상시(■주의) — always_on 설정 판단(12-24 보고 그대로)

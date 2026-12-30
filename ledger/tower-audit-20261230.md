# tower 검증 2026-12-30

## 오전 (11:41 WIB · 예약 작업)

### 1차 출처 요약 (04:41~04:50Z 기준)
- relay main claims(오늘 = 12-29 17:00Z 이후): done 29 = 프롬프트 21 + 리뷰 8 · started 2(M1-1219-IV · M2-1219-IQ · 둘 다 04:22Z · opus · 예상 45분) · 오늘 blocked 0 · 48시간 blocked 0(어제 남던 GH · GN · HE · GU 4건은 창 밖으로 빠짐) · 안 집힌 큐 0
- 허브 쉼: m0 02:04Z 부터(약 2시간 40분) · m3 04:00Z · r0 04:00Z · m1 · m2 일함
- iMac `status/ci-box/imac.json` 04:36:06Z · heartbeat 커밋 04:42:24Z(신선) · health ok · listener 4 · worker 1(storeport main push heavy-mac-pos-shard 1 · 04:17Z 시작) · 디스크 88GB · 스로틀 없음 · tailscale up · swap 2.7GB(남은 1.4GB)
- runner-status `all.json` 04:41:38Z(신선) · pid 763 · runner v8.11.16+f932409(어제와 같음) · last_error null · mem 11.4/16GB · 오늘 최고 13.8GB · swap 1.05GB · pressure normal
- CI 대기: heavy queued 1 = storeport #1020(묶음 AB · 04:21:34Z 생성) · all.json 13분(04:38Z) / GitHub 대기열 18분(04:43Z) · 실행 = storeport main heavy-mac-pos-shard(1) 22~26분
- events/runner-selfupdate-blocked-* 오늘 0건(마지막 12-12) · 열린 alert 이슈 0
- 실서버 e2e: fork `e2e-cd-pos` case 1(실서버) **02:48:01Z success** — relay `status/ci/2026-12-30.jsonl`
- storeport main CI(jsonl): 마지막 끝난 heavy 실행 12-29 10:02Z 전부 초록(heavy-mac-cd · shard 1·2 · heavy-mac-pos) · 오늘 03:26Z 머지 뒤 실행 진행 중 · 오늘 실패 0
- 오늘 CI 잡(`isCountableJob`, jsonl 11:29 커밋) 17 · 실패 0
- 열린 PR(개발 환경): relay #445(M1-1229-A · R0-1229-A APPROVE head 45604d8 · CI 3/3) → 이번에 머지 · fork #336(12-03 방치 그대로)
- 오늘 머지 PR: storeport 12(제품 · 메일 · Wing · 묶음 AA #1017) · relay 3(#446 · #447 · #445)

### 원자료
- state.json 04:43:15Z(`_fetchedAt` · 신선 0분) · tower v1.67 = main(머지 전) · claimsDoneToday 21 · claimStartedCount 2 · summaryJobs 17 · runnerAlerts 1(mbp_runner_offline) · ciAlerts 2(long_running "잡 26분 경과 (-)" · queue_wait "heavy 대기 18분 (storeport#1020)") · cloud 0/8 · hubPending 빈 칸 · hubClaimFallback m1 IV · m2 IQ · airJudge ok 0분 · imacJudge online 1분 · lastCiByRepo fork e2e-cd-pos 02:48Z ✔ · storeport 04:23Z ✔ · relay 04:22Z ✔

### 대조표
| # | 항목 | 1차 값 | tower 값 | 판정 | 원인 추정 |
|---|---|---|---|---|---|
| 1 | 진행 중 프롬프트 | 2(M1-1219-IV · M2-1219-IQ) | ●진행 2 | 일치 | — |
| 2 | 허브별 상태 | m1 · m2 일함 · 3개 쉼 | hubClaimFallback m1 · m2 | 일치 | — |
| 3 | 허브 카드 색 | 20분 · 예상 45 · 상한 60 → 정상 | 초록(isStale false) | 일치 | — |
| 4 | 오늘 완료 | 프롬프트 21 + 리뷰 8 | 21 | 일치 | 리뷰 따로 셈(설계) |
| 5 | 막힘(48시간) | 0 | claim_blocked 경보 0 | 일치 | — |
| 6 | 안 집힌 큐 | 0 | 0 | 일치 | — |
| 7 | 클라우드 | heavy-cloud 실행 0 | 0/8 | 일치 | — |
| 8 | 오늘 CI 잡 | 17(실패 0) | 17 | 일치 | — |
| 9 | CI 경보 글 | 진행 잡 = storeport:main push | "잡 26분 경과 **(-)**" | **불일치(이번에 고침 #445)** | 어제 대조표 9 그대로 · `scripts/tower.mjs` `imacCurrentJobs.map` → #445 머지(v1.68) 로 `imacJobDisplay` |
| 10 | iMac heartbeat | 신선 · listener 4 | online 1분 · listeners 4 | 일치 | — |
| 11 | Air 러너 응답 · 버전 | 0분 · v8.11.16+f932409 | ok 0분 · 같음 | 일치 | — |
| 12 | 러너 오류 | null | 경보 없음 | 일치 | — |
| 13 | CI 러너 기계별 | iMac 4 online(storeport heavy busy) · 맥북 offline | 같음 + mbp_runner_offline | 일치 | 맥북은 개인 노트북 |
| 14 | 실서버 e2e | 02:48:01Z 초록 | lastCi fork 02:48Z ✔ | 일치 | — |
| 15 | storeport main CI | 마지막 끝난 실행 초록 · 진행 중 1 | 경보 없음 | 일치 | — |
| 16 | tower 버전 | main v1.67(머지 전) | v1.67 | 일치 | #445 머지 → 1.68 |
| 17 | 원자료 신선도 | state.json 0분 | — | 일치 | — |

일치 16 / 불일치 1(이번 실행에 #445 머지로 고침 · 다음 실행에서 확인)

### 말이 안 되는 조합
1. 대조표 9 — 어제부터 같은 원인. #445 머지 뒤 ci-watch-web 이 v1.68 을 다시 읽어야 "(storeport:main)" 으로 바뀜.
2. all.json `ci.data.today.mac-heavy.success_rate` 75%(8잡) · cloud 50%(4잡) 인데 jsonl 오늘 실패 0 — 러너 쪽 성공률이 skipped(heavy-cloud 건너뜀)를 실패처럼 셈으로 보임. tower 화면 영향은 작음(관찰만).
3. 대기 숫자: all.json 13분(04:38Z) vs GitHub 대기열 18분(04:43Z) — 5분 차는 조회 시각 차이라 정상. #445 뒤엔 경보 두 줄이 GitHub 대기열 숫자 하나로 맞춰짐.

### 자동 수리
- 한 줄: tower 검증 일치 16 / 불일치 1 · 자동 발부 0건 · 자동 머지 1건 · 보고만 2건 · e2e ✓ · Air ✓ · iMac ✓
- 자동 머지 1건
  - **relay #445**(M1-1229-A) → 88e469b8(04:44Z squash) — tower CI 경보에서 main push 잡 이름 "(-)" → "storeport:main" · 같은 대기 잡 숫자 하나(GitHub 대기열 우선) · tower v1.68. R0-1229-A APPROVE(head 45604d8 그대로) · CI dup-gate · charter · sim-unit 초록 · 현 main(#446 · #447 뒤)과 합친 사본: 충돌 없음 · `node --check` 통과 · 새 시험 4/4 · tower/ci-watch 시험 실패 수 main 과 같음(새 실패 0) · 파일 = `scripts/tower.mjs` + 시험 1 · 러너 본체 · 제품 코드 0
  - 다음 실행 확인: state.json `version` 1.68 · ciAlerts long_running 글에 "(storeport:main)"
- 자동 발부 0건 — 다음 후보(main 에 이미 빨간 tower · ci-watch 시험 진단: `ci-watch-v2` 14 · `ci-watch-m2-1129-k` 1 · `tower-m2-1203-e` 1 · 이 세션 기준)는 m1 몫인데 m1 이 M1-1219-IV 진행 중이라 미룸(한 허브 = 진행 중 1개)
- 보고만
  1. 🟡 main 에 원래 빨간 tower · ci-watch 시험(위 3파일 16건) — 어제 리포트는 9건이었는데 이 세션은 16건(환경 차이 가능). m1 이 비면 진단 일감 후보
  2. 🟡 fork #336(ci route · 12-03) 4주 방치 — 닫을지 살릴지 메인 오케 판단

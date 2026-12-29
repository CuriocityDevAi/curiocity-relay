# tower 검증 2026-12-29

## 오전 (11:41 WIB · 예약 작업)

### 1차 출처 요약 (04:41~04:50Z 기준)
- relay main claims(오늘 = 12-28 17:00Z 이후): done 프롬프트 51 + 리뷰 18 · started 1(M2-1219-IK · 04:31Z · opus · 예상 45분) · M0-1219-IF 04:40Z done · 오늘 blocked 0 · 48시간 blocked 4(M0-1219-GH · M2-1219-GN · M1-1219-HE · M2-1219-GU · 모두 timeout 60m · 어제와 같음) · 안 집힌 큐 0
- 허브 쉼: m1 01:39Z 부터(약 3시간) · m3 03:51Z · r0 04:26Z · m0 04:40Z
- iMac `status/ci-box/imac.json` 04:36:00Z · heartbeat 커밋 04:36:43Z(5분) · health ok · listener 4 · worker 1(storeport main heavy-mac-pos-shard 1) · 디스크 87GB(어제 71) · 스로틀 없음 · tailscale up · swap 2.8GB · 남은 swap 1.3GB
- runner-status `all.json` 04:41:40Z(신선) · **pid 763**(어제 40908 → 러너가 새로 뜸) · runner v8.11.16+f932409(어제 16f368e → #441 머지 반영 ✓) · last_error null · git ahead/behind 0 · mem 6.4/16GB · swap 0.96GB(어제 24GB) · pressure normal · disk-low 12-28 13:30Z "여유 돌아옴 68GB" · worktree-sweep 21:40Z 55개 지움 → 76GB ✓(#441 효과)
- CI 대기: heavy queued 1 = storeport #1002(묶음 Y · run 03:07Z 생성 · all.json 82분) · 실행 1 = storeport main heavy-mac-pos-shard(1) 34분
- events/runner-selfupdate-blocked-* 오늘 0건(마지막 12-12) · 열린 alert 이슈 0
- 실서버 e2e: fork `e2e-cd-pos` case 1(실서버) **04:23:40Z success**(storeport c1a23fd · fork fecc957) — 출처 relay `status/ci/2026-12-29.jsonl`(이 세션은 storeport · fork Actions API 403 이라 러너가 옮긴 기록으로 대조)
- storeport main CI(같은 jsonl): 마지막 실행 03:09~04:38Z 전부 초록(heavy-mac-cd · pos-shard 1·2 · heavy-mac-pos). 단 **main heavy-mac-cd 가 오늘 4번 중 3번 빨강**(19:49Z · 21:18Z · 00:41Z 실패 → 03:25Z 성공) · 어제 13:48Z 도 실패. 24시간 연속 빨강 아님
- 오늘 CI 잡(`isCountableJob`, jsonl 11:28 커밋) 48 · 실패 6(storeport main 3 · #980 ×2 · #983)
- 열린 PR(개발 환경): relay #442(M1-1228-A · R0-1228-A APPROVE head 787ad2a · CI 3/3) → 이번에 머지 · fork #336(12-03 방치 그대로)
- 오늘 머지 PR: storeport 28(제품 · 묶음 W #983 · X #999 등) · relay #443 · #444 · #442

### 원자료
- state.json 04:41:56Z 커밋(신선 · 0분) · tower v1.66 = main(머지 전) · claimsDoneToday 51 · claimStartedCount 1 · summaryJobs 48 · runnerAlerts 5(mbp_runner_offline 1 + claim_blocked 4) · ciAlerts 3(long_running "잡 39분 경과 (-)" · queue_wait "heavy 대기 91분 (storeport#1002)" · ci_stall_queue "가장 오래 기다린 것 82분" 노랑) · cloud 0/8 · hubPending 전부 빈 칸 · airJudge ok 1분 · imacJudge online 6분 · lastCi fork e2e-cd-pos 04:23:41Z success

### 대조표
| # | 항목 | 1차 값 | tower 값 | 판정 | 원인 추정 |
|---|---|---|---|---|---|
| 1 | 진행 중 프롬프트 | 1(M2-1219-IK) | ●진행 1 | 일치 | — |
| 2 | 허브별 상태 | m2 일함 · 4개 쉼 | 같음(hubClaimFallback m2) | 일치 | — |
| 3 | 허브 카드 색·이유 | IK 10분 · 예상 45 · 상한 60 → 정상 | 초록 | 일치 | 29분 문제 고침 = #442 머지(v1.67) |
| 4 | 오늘 완료 | 프롬프트 51 + 리뷰 18 | 51 | 일치 | 리뷰 따로 셈(설계) |
| 5 | 막힘(48시간) | 4(GH · GN · HE · GU) | 4 | 일치 | — |
| 6 | 안 집힌 큐 | 0 | 0 | 일치 | — |
| 7 | 클라우드 | heavy-cloud 실행 0 | 0/8 | 일치 | — |
| 8 | 오늘 CI 잡 | 48 | 48 | 일치 | — |
| 9 | CI 경보 글 | 진행 잡 = storeport:main · 대기 #1002 한 잡 | "잡 39분 경과 **(-)**" · 같은 잡 대기 **91분 / 82분** 두 숫자 | **불일치** | `scripts/tower.mjs` iMac 진행 잡 변환 `prStr = j.pr ? … : (j.head_ref \|\| '-')` 가 push(가지 빈칸)를 `-` 로 · `computeCiAlerts`(runState) 와 `ci_stall_queue`(all.json `oldest_queued_min`) 가 다른 출처 |
| 10 | iMac heartbeat | 5분 · listener 4 | online 6분 · listeners 4 | 일치 | — |
| 11 | Air 러너 응답 · 버전 | 0분 · v8.11.16+f932409 | ok 1분 · 같음 | 일치 | — |
| 12 | 러너 오류 | null | 경보 없음 | 일치 | — |
| 13 | CI 러너 기계별 | iMac heavy 3 + light 1 online · 맥북 offline | 같음 + mbp_runner_offline | 일치 | 맥북은 개인 노트북 |
| 14 | 실서버 e2e | 04:23:40Z 초록(jsonl) | lastCi fork 04:23:41Z success | 일치 | Actions API 직접은 403 |
| 15 | storeport main CI | 마지막 실행 초록 · heavy-mac-cd 오늘 3/4 빨강 | 경보 없음 | 일치 | 24시간 규칙 안 · 보고만 1 |
| 16 | tower 버전 | main v1.66(머지 전) | v1.66 | 일치 | #442 머지 → 1.67 |
| 17 | 원자료 신선도 | state.json 0분 | — | 일치 | — |

일치 16 / 불일치 1

### 말이 안 되는 조합
1. 같은 heavy 대기 잡(#1002)이 경보 두 줄에 91분 · 82분으로 다르게 뜨고, 진행 잡은 "(-)" — 어느 저장소 어느 가지인지 화면만으로 모름(대조표 9).
2. 허브 4개가 쉬는데(m1 3시간) heavy 줄엔 묶음 Y(#1002) 가 90분째 대기 — 일이 허브가 아니라 iMac heavy 칸(main 실행이 먼저 차지)에 막혀 있음.

### 자동 수리
- 한 줄: tower 검증 일치 16 / 불일치 1 · 자동 발부 1건 · 자동 머지 1건 · 보고만 4건 · e2e ✓ · Air ✓ · iMac ✓
- 자동 머지 1건
  - **relay #442**(M1-1228-A) → 87a7561d(04:43Z squash) — 허브 카드 색 · "상한 초과" 글을 일감마다 적힌 예상 · 상한으로(tower v1.67). R0-1228-A APPROVE(head 787ad2a 그대로) · CI charter · dup-gate · sim-unit 초록 · 현 main 과 합친 사본에서 새 시험 8/8 · tower 관련 시험 48개 중 실패 1 = main 에도 있던 `tower-m2-1203-e.test.mjs`(새 실패 0) · `node --check scripts/tower.mjs` 통과 · 파일 = tower 표시 4개 · 러너 본체 · 제품 코드 0
  - 다음 실행 확인: state.json `version` 1.67 로 올라왔는지(ci-watch-web 이 새 코드를 다시 읽는지)
- 자동 발부 1건
  - **M1-1229-A**(sonnet) — tower CI 경보에서 main push 잡 이름 "(-)" → "storeport:main" · 같은 대기 잡 숫자 하나로(대조표 9 · tower v1.68). m1 은 01:39Z 부터 비어 있음. R0 리뷰 + CI 초록이면 다음 실행에서 자동 머지(R0 없으면 R0 발부 먼저)
- 보고만
  1. 🟡 storeport main `heavy-mac-cd` 오늘 4번 중 3번 빨강(재실행 뒤 초록) — 제품 시험 흔들림인지 CI 문제인지 원인 불명이라 보고만. 메인 오케가 실패 로그 확인 일감을 낼지 판단
  2. 🟡 묶음 Y(storeport #1002) heavy 대기 90분+ — main 실행이 heavy 칸을 먼저 씀. 묶음 머지가 늦어짐
  3. 🟡 허브 4개 쉼(m1 3시간 · m3 · r0 · m0) · 큐 0 — 메인 오케가 다음 일감을 낼 차례(제품 판단이라 자동 발부 안 함 · M1-1229-A 1건만 넣음)
  4. 🟡 이 예약 작업 세션은 여전히 storeport · fork Actions API 403 — e2e · main CI 는 relay jsonl(러너가 옮긴 기록)로 대조. 완전한 1차 확인은 Kyu 가 저장소 권한 있는 채팅에서 예약 작업을 다시 만들어야 풀림(어제 보고 그대로)
- 좋아진 것: Air 디스크 76GB(어제 15GB low) · Air swap 0.96GB · 압박 normal(러너 새로 뜸) · iMac 디스크 87GB

## 오후 (16:41 WIB · 예약 작업)

### 1차 출처 요약 (09:41~09:45Z 기준)
- relay main claims(오늘 = 12-28 17:00Z 이후): done 74 = 프롬프트 55 + 리뷰 19 · started 0 · 오늘 blocked 0 · 48시간 blocked 4(GH · GN · HE · GU · 오전과 같음 · 12-27 15:56Z~20:14Z 라 오늘 밤 창 밖으로 빠짐) · 마지막 = M0-1219-IG done 09:37Z(storeport #1007 계획서)
- 오전 자동 발부 **M1-1229-A** → done 04:54Z · relay **#445** 열림(head 45604d8 · CI dup-gate · charter · sim-unit 3/3 초록) · R0 리뷰 없음
- 허브 쉼: m1 04:54Z · m2 05:04Z · m3 05:07Z · r0 05:40Z · m0 09:37Z 부터 · 큐 안 집힌 것 0
- iMac `status/ci-box/imac.json` 09:35:20Z · heartbeat 커밋 09:36:06Z(6분) · health ok · listener 4 · worker 1(storeport main push heavy-mac-pos-shard 1 · 09:12:57Z 시작) · 디스크 84GB · 스로틀 없음 · tailscale up · swap 2.7GB(남은 1.3GB)
- runner-status `all.json` 09:40:51Z(신선) · pid 763 · runner v8.11.16+f932409 · last_error null · mem 6.3/16GB · 오늘 최고 13.8GB · swap 0.91GB · pressure normal
- CI 대기: heavy queued 1 = storeport main run 52483136740(08:36:53Z 생성 · #1005 묶음 Z 머지 뒤) · all.json 57분 / GitHub 대기열 62분 · 실행 = 같은 run 의 pos-shard(1) 28분. storeport heavy 는 iMac 1대뿐(맥북 off)이라 main 한 번이 heavy 칸을 1시간+ 차지
- events/runner-selfupdate-blocked-* 오늘 0건(마지막 12-12) · 열린 alert 이슈 0
- 실서버 e2e: fork `e2e-cd-pos` case 1(실서버) 04:23:40Z success(오전 뒤 새 실행 없음 · 17시간 안)
- storeport main CI(jsonl 15:41 커밋): 05:55~07:18Z 실행 전부 초록(heavy-mac-cd · shard 1·2 · heavy-mac-pos) · 08:36Z 실행 진행 중. 오늘 heavy-mac-cd 빨강 3 은 오전 이후 늘지 않음
- 오늘 CI 잡(`isCountableJob`) 69 · 실패 6(오전과 같음 · 새 실패 0)
- 오늘 머지 PR: storeport 31(제품 · 묶음 Y #1002 · Z #1005 포함) · relay 3(#442 · #443 · #444) · 열린 개발 환경 PR: relay #445 · fork #336(12-03 방치 그대로)

### 원자료
- state.json 09:41:14Z 커밋(신선 · 0분) · **tower v1.67**(오전 #442 머지가 ci-watch-web 에 반영 ✓) · claimsDoneToday 55 · claimStartedCount 0 · summaryJobs 69 · runnerAlerts 5(mbp_runner_offline 1 + claim_blocked 4) · ciAlerts 3(long_running "잡 28분 경과 (-)" · queue_wait "heavy 대기 62분 (storeportmain)" · ci_stall_queue "가장 오래 기다린 것 57분" 노랑) · cloud 0/8 · hubPending 빈 칸 · airJudge ok 0분 · imacJudge online 6분 · lastCi storeport ci-mirror-main 08:37Z ✔ · fork e2e-cd-pos 04:23Z ✔

### 대조표
| # | 항목 | 1차 값 | tower 값 | 판정 | 원인 추정 |
|---|---|---|---|---|---|
| 1 | 진행 중 프롬프트 | 0 | ●진행 0 | 일치 | — |
| 2 | 허브별 상태 | 5개 쉼 | 허브 큐 전부 — | 일치 | — |
| 3 | 허브 카드 색 | 진행 없음 | 없음 | 일치 | — |
| 4 | 오늘 완료 | 프롬프트 55 + 리뷰 19 | 55 | 일치 | 리뷰 따로 셈(설계) |
| 5 | 막힘(48시간) | 4 | 4 | 일치 | — |
| 6 | 안 집힌 큐 | 0 | 0 | 일치 | — |
| 7 | 클라우드 | heavy-cloud 실행 0 | 0/8 | 일치 | — |
| 8 | 오늘 CI 잡 | 69(실패 6) | 69 | 일치 | — |
| 9 | CI 경보 글 | 진행 잡 = storeport:main push · 대기 같은 run 한 잡 | "잡 28분 경과 **(-)**" · 같은 대기 **62분 / 57분** | **불일치(진행 중 #445)** | 오전 대조표 9 그대로 · `scripts/tower.mjs` `imacCurrentJobs.map` · `computeCiSummaryAlerts` — 고침 = relay #445(R0 리뷰 대기) |
| 10 | iMac heartbeat | 6분 · listener 4 | online 6분 · listeners 4 | 일치 | — |
| 11 | Air 러너 응답 · 버전 | 0분 · v8.11.16+f932409 | ok 0분 · 같음 | 일치 | — |
| 12 | 러너 오류 | null | 경보 없음 | 일치 | — |
| 13 | CI 러너 기계별 | iMac 4 online(storeport heavy busy) · 맥북 offline | 같음 + mbp_runner_offline | 일치 | 맥북은 개인 노트북 |
| 14 | 실서버 e2e | 04:23:40Z 초록 | lastCi fork 04:23:41Z ✔ | 일치 | — |
| 15 | storeport main CI | 마지막 끝난 실행 초록 · 진행 중 1 | 08:37Z ✔ · 경보 없음 | 일치 | — |
| 16 | tower 버전 | main v1.67(#442 머지) | v1.67 | 일치 | — |
| 17 | 원자료 신선도 | state.json 0분 | — | 일치 | — |

일치 16 / 불일치 1(진행 중 #445)

### 말이 안 되는 조합
1. 대조표 9 그대로(오전과 같은 원인 · #445 머지 전).
2. runner all.json `ci.data.runners.heavy_online` = 3 인데 GitHub 기준 online heavy 는 iMac 2(storeport · fork) — 러너 쪽 셈이 맥북 또는 다른 라벨을 셀 수 있음. tower 화면엔 안 나와 영향 작음(관찰만).
3. tower iMac 칸 "⠋?·heavy-mac…" — 앞의 "?" 는 prompt_id 없음(push 잡) 표시로 보임. #445 리뷰 5항에서 같이 봄.

### 자동 수리
- 한 줄: tower 검증 일치 16 / 불일치 1 · 자동 발부 1건 · 자동 머지 0건 · 보고만 3건 · e2e ✓ · Air ✓ · iMac ✓
- 자동 머지 0건 — relay #445 는 CI 3/3 초록이지만 R0 리뷰가 없어 미룸
- 자동 발부 1건
  - **R0-1229-A**(sonnet) — relay #445(M1-1229-A) 첫 리뷰. r0 는 05:40Z 부터 비어 있음. APPROVE + head 그대로면 다음 실행에서 squash 머지
- 보고만
  1. 🟡 storeport heavy 줄 밀림 — main 머지 한 번(heavy-mac-cd + shard 2개)이 iMac heavy 1대를 1시간+ 차지 · 오늘 heavy 평균 대기 29.8분. 맥북 러너가 꺼져 있어 생기는 용량 문제(기기 · 배차 판단은 메인 오케/Kyu)
  2. 🟡 main 에 이미 빨간 tower · ci-watch 시험 9개(`ci-watch-v2` 6 · `ci-watch-m2-1129-k` 1 · `tower-v4` 1 · `tower-m2-1203-e` 1 — M1-1229-A 리포트) — 원인 불명이라 자동 발부 안 함. #445 머지 뒤 m1 진단 일감 후보
  3. 🟡 허브 5개 모두 쉼 · 큐 0(m1~r0 4~5시간) — 메인 오케가 다음 제품 일감을 낼 차례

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

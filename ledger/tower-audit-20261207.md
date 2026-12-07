# tower 직접 검증 — 2026-12-07

> 검증 대상 = tower 터미널 화면(`ci-watch-state` state.json 의 tuiFrames + collectData 결과). 1차 출처 = relay main(claims·ci-box·ci jsonl·커밋) · runner-status · GitHub PR/리뷰/ci-summary 코멘트.
> 오전 검증은 옛 이름 파일 `ledger/ci-watch-audit-20261207.md` 에 있음.

## 오후 (16:41~16:50 WIB · 예약 실행)

### 원자료 신선도
- state.json snapshot 09:44:13Z(16:44 WIB) — 신선 ✓ · tower 화면 시각 16:41:13 WIB
- tower 버전: 화면 v1.46 · main 은 #214(09:35Z 머지)로 v1.46 — 일치(검색 인덱스는 09:27Z 기준 1.45 라 최신 main 직접 대조는 못 함)
- 러너: all.json `runner v8.8.3` · main 은 v8.11.2(#213) 머지됨 → self-update "보류 busy=1" 상태 · git behind=17

### 대조표

| # | 항목 | 1차 출처 값 | tower 값 | 판정 | 불일치 원인 추정 |
|---|------|------------|---------|------|----------------|
| 1 | 진행 중 수·목록 | started claim 2 = M0-1207-Q(실제 작업 중) · R0-1207-W(08:43Z 시작 뒤 done 없음 = 유령) | 진행 2 = M0-1207-Q(작업) · M3-1207-H(리뷰) | 숫자만 일치 · 내용 불일치 | W 유령 claim 은 화면에서 빠지고(경보 없음), H 는 예측 카드로 들어옴 |
| 2 | 허브별 상태 | m0 작업(Q) · m1 m2 m3 r0 쉼(r0 Z done 09:33Z) | m0 작업 · 나머지 — | 일치 | — |
| 3 | M3-1207-H 단계 | PR #215 open · R0-1207-Y **REQUEST_CHANGES**(09:22Z, CI ✗) · 후속 발부 없음 | 초록 ● "리뷰 18분" (●●●●●●●◐○) | **불일치** | 리뷰 리포트 첫 줄에 REQUEST_CHANGES 가 있는데 카드가 '리뷰 중'으로 계속 표시 — `buildExtendedView` 예측 리뷰 칸(predicted) 판정이 리뷰 결과를 안 읽음 |
| 4 | 오늘 완료 수 | claims done **66** (WIB 12-07 · M 허브 41 + R0 25) | ✔완료 **40** | **불일치(오전과 같은 버그 미수정)** | `scripts/tower.mjs` `claimsDoneToday = extView.doneToday` — pipeline JSONL+claims 혼합 집계 |
| 5 | 오늘 CI 잡 수 | status/ci/2026-12-07.jsonl 80줄(마지막 07:57Z) · 그 뒤 fork #350 재실행(08:17Z)·#543 머지 후 main·relay CI 기록 없음 | CI잡 56 | **불일치(숫자 멈춤)** | 러너 ci-health 가 GH API rate-limit(988/5000)으로 계속 skip → jsonl_added 0 · 14:57 WIB 이후 집계 정지 |
| 6 | 러너 응답 나이 | all.json at 09:40:37Z → 화면 시각 기준 0.6분 | heartbeat 1분전 | 일치 | — |
| 7 | 아이맥 heartbeat | ci-box/imac.json 09:37:31Z(health ok · 커밋 5분 간격 정상) → 3.7분 | 경보 없음(문턱 12분) | 일치 | — |
| 8 | 러너 경보 | err_tail: gh-watchdog 4개 풀 전부 "rate-limit throttled · skip" 연속 · self-update 보류 | runnerAlerts 0 · ciAlerts 0 · 흐린 한 줄만 | **불일치(경보 누락)** | `scripts/watch/runner-alerts.mjs` 에 'GH API 감시 정지 N분' 경보 없음 — CI 상태가 1시간 넘게 모르는데 주의 0 |
| 9 | 러너 모델 표시 | queue/m0/M0-1207-Q.md `모델: sonnet` · claim `model=sonnet` | all.json hubs.m0.model=**opus** · 카드 extra.model=opus | 불일치(원자료) | 러너 v8.8.3 all.json 의 hub.model 이 직전 프롬프트(M0-1207-P opus) 값을 그대로 씀 |
| 10 | CI 큐·러너 | 8개 러너 online · busy 0 · 대기 0 | SH 0 · SL 0 · FH 0 · FL 0 · 전부 쉼 | 일치 | — |
| 11 | PR별 CI | relay #216 charter 34→35 REGRESSION(report) · relay #215 ci-summary 없음(R0-Y: CI ✗) · storeport #545 ci-summary **없음** · fork #350 assertions ❌ + e2e ⏳(08:17Z 이후 갱신 없음) · storeport #543(머지) 요약 all green | 진행 카드 2장만 · #545/#350 화면에 없음 | 불일치(누락) | R0-1207-W claim 이 done 이 안 돼 #545·#350 의 '승인됨·머지 대기·CI 빨강' 이 tower 어디에도 안 뜸 |

일치 6 (#2 #6 #7 #10 · 버전 · 신선도) / 불일치 5 (#3 #4 #5 #8 #11) · 원자료 불일치 1 (#9, 화면 영향 없음) · 내용 불일치 1 (#1)

### 말이 안 되는 조합
- **R0-1207-W 유령**: claim 은 08:43Z started 로 58분째 그대로인데 같은 r0 허브가 그 뒤 X·Y·Z 를 실행·완료. 리뷰 코멘트는 09:01Z 에 #545·#350 둘 다 APPROVE 로 실제 올라감 → 일은 끝났는데 리포트 수거·done 이 빠짐.
- **storeport #543 요약 all green vs 실서버 e2e 실패**: #543 이 띄운 fork e2e-cd-pos(storeport/1dc7b97) 가 07:38Z **failure**(1.1분) — storeport ci-summary 에는 '트리거 13s ✅' 만 보여 초록으로 머지됨(08:29Z). 지금 storeport main 에 이 커밋이 들어가 있음.
- **GH API 막힘인데 경보 0**: gh-watchdog 가 storeport·fork 모두 skip 중 · CI jsonl 추가 0 — 화면 CI 숫자·마지막 CI 시각이 1시간 넘게 멈춰 있는데 주의 0.
- fork #350: R0 가 APPROVE 했지만 CI assertions ❌ — 머지 규칙(CI 초록)상 막혀 있고, 막힘을 알려주는 곳이 없음.

### 기본 브랜치 CI·실서버 e2e
- Actions API 는 커넥터 권한 403 → relay ci jsonl(07:57Z 까지) + ci-summary 로 판단
- fork master: 03:06·03:49 WIB 머지 뒤 CI·Lint·playwright 전부 ✓ (master 푸시엔 e2e-cd-pos 없음)
- 실서버 e2e: 마지막 성공 07:22Z(fork #350 PR) → 07:38Z 실패(storeport #543 리허설, 1dc7b97) → 이후 기록 없음(throttle). 24시간 연속 실패 아님 → 🔴 아님 · ⚠️ 1회 실패 미확인
- storeport main: tower 마지막 ci-mirror-main 15:30 WIB ✔ (jsonl 에는 없음 — GH 직접 조회 값)

### 고칠 것 (발부는 메인 오케 창에서)
1. `scripts/tower.mjs` collectData — 완료 수를 claims `state=done`(WIB 날짜) 하나로만 세기 (오전부터 미수정 · 40 vs 66)
2. `scripts/watch/runner-alerts.mjs` (+ ci-watch-render) — GH API rate-limit 으로 감시가 N분(예: 15분) 이상 skip 되면 주의 경보 · CI잡 숫자 옆에 "집계 멈춤 HH:MM 이후" 표시
3. `scripts/watch/` buildExtendedView 예측 리뷰 칸 — 리뷰 리포트 첫 줄 REQUEST_CHANGES 면 '수정 요청(주의)' 로 표시, APPROVE 면 '머지 대기'
4. 러너(v8.8.3 → 업데이트 대기 중인 v8.11 쪽) — R0-1207-W 처럼 리포트 수거 없이 다음 프롬프트로 넘어가면 이전 claim 을 done/blocked 로 닫기 · all.json hub.model 을 현재 프롬프트 값으로 갱신
5. storeport `rehearsal-dispatch` + ci-summary — 트리거한 fork e2e 결과를 기다려 요약에 반영(지금은 트리거 성공만 보고 초록) · 1dc7b97 실서버 e2e 실패 원인 확인
6. (운영) storeport #545 CI 미실행/요약 누락 확인 · fork #350 assertions ❌ 수정 필요 — R088 QRIS 수정이 머지 못 하고 서 있음

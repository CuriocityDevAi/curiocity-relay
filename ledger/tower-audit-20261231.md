# tower 검증 2026-12-31

## 오전 (04:42Z · 11:42 WIB)

### 1차 출처
- claims(WIB 오늘): started 0 · done 0 · blocked 0 · 안 집힌 큐 0 — 마지막 활동 12-30 11:29Z(M2-1219-IV done). 어제 감사 발부 M1-1230-A 는 09:59Z done → relay PR #450
- iMac `status/ci-box/imac.json` 04:37:08Z · 커밋 04:37:32Z(5분 · 신선) · health ok · listener 4 · worker 0 · 디스크 90GB · 스로틀 없음 · swap 2.7GB · postgres alive
- runner-status `all.json` 04:41:41Z(0분) · pid 763 · runner v8.11.16+f932409(어제와 같음) · last_error null · git_state 깨끗 · mem 10.7/16GB · err_tail = "runner-owned 상태 origin 기준 복귀 · append-only 보존"(status/ci/2026-12-31.jsonl · 정상 복구 로그)
- all.json `ci.data`(04:40Z): heavy queued 0 · light 0 · in_progress 0 · heavy_online 3 · light_online 1 · alerts 0 · today mac-heavy 4잡 **success_rate 50** · mac-light 2잡 100 · cloud 2잡 100
- 오늘 CI jsonl 8줄: storeport runner-watch 2 · light-cloud-fallback 2 · fork e2e-cd-pos 4(success 2 · skipped 2 · 실패 0)
- 실서버 e2e: fork `e2e · case 1 (실서버)` 02:42Z 시작 · 6.3분 success(오늘 1회 · 연속 실패 0)
- storeport main: 마지막 heavy 실행 12-30 13:00Z(묶음 AD #1035 · #1034 머지분) 전부 초록 · 14:32Z 끝. 그 뒤 머지 없음 → 공백 아님
- events/runner-selfupdate-blocked 오늘 0(마지막 12-12) · 열린 alert 이슈 0
- 열린 PR(개발 환경): relay #450(M1-1230-A · CI 3개 초록 · **R0 리뷰 없음**) · fork #336(12-03 방치)
- 12-30 10:00Z 이후 머지: storeport #1031 · #1032 · #1033 · #1034 · #1035 · relay #449

### 원자료
- state.json `_fetchedAt` 04:41:36Z(신선 0분) · tower v1.68(#450 미머지라 맞음) · claimsDoneToday 0 · claimStartedCount 0 · hubPending 전부 빈칸 · runnerAlerts 1(mbp_runner_offline) · ciAlerts 0 · airJudge ok 0분 v8.11.16+f932409 · imacJudge online 4분 · listener 4 · lastCiByRepo fork e2e 02:48Z ✔ · storeport runner-watch 02:29Z ✔ · todayStats = all.json 그대로(mac-heavy 성공 50%)

### 대조표
| # | 항목 | 1차 값 | tower 값 | 판정 | 원인 추정 |
|---|---|---|---|---|---|
| 1 | 진행 중 프롬프트 | 0 | 0 | 일치 | — |
| 2 | 허브별 상태 | 5개 전부 쉼 | hubClaimFallback {} | 일치 | — |
| 3 | 오늘 완료 | 0 | 0 | 일치 | — |
| 4 | 막힘 | 0 | 0 | 일치 | — |
| 5 | 안 집힌 큐 | 0 | hubPending 빈칸 | 일치 | — |
| 6 | 오늘 CI 잡 | 8 | todayStats 4+2+2 | 일치 | — |
| 7 | iMac heartbeat | 5분 · listener 4 | online 4분 · 4 | 일치 | — |
| 8 | Air 러너 응답 · 버전 | 0분 · v8.11.16+f932409 | ok 0분 · 같음 | 일치 | — |
| 9 | 러너 경보 · CI 진행/대기 | 0 · 0/0 | ciAlerts 0 · runnerAlerts mbp 1 | 일치 | 맥북은 개인 노트북(꺼짐 정상) · #450 은 리뷰 대기 |
| 10 | CI 러너 기계별 | iMac 4 online · 맥북 2 offline | 같음 | 일치 | — |
| 11 | 실서버 e2e | 02:42Z 초록 | ✔ 02:48Z | 일치 | — |
| 12 | mac-heavy 오늘 성공률 | 실패 0(success 2 · skipped 2) | **성공 50% 빨강** | **불일치** | `scripts/lib/ci-history.mjs` `successRate` 분모에 skipped 포함(12-21 #14 와 같은 뿌리 · 미발부) |
| 13 | storeport main CI | 12-30 14:32Z 초록 · 그 뒤 머지 없음 | 경보 없음 | 일치 | — |
| 14 | tower 버전 | main v1.68 | v1.68 | 일치 | — |

일치 13 / 불일치 1

### 말이 안 되는 조합
- 없음(12 는 "실패 0 인데 성공 50%" 한 가지)

### 자동 수리
- 한 줄: tower 검증 일치 13 / 불일치 1 · 자동 발부 2건 · 자동 머지 0건 · 보고만 1건 · e2e ✓ · Air ✓ · iMac ✓
- 자동 발부 2건
  1. **R0-1231-A**(r0 · opus) — relay #450 리뷰(CI 초록 · R0 리뷰 없어 머지 못 함 · 러너 import 파일이라 preflight 직접 재실행 요구). 다음 실행에서 APPROVE 면 squash 머지 → runner-status 버전 · selfupdate-blocked 확인
  2. **M1-1231-A**(m1 · opus) — 대조표 12 · `ci-history.mjs` `successRate` 에서 skipped 를 분모에서 뺌 · 새 시험 1 · preflight 로그 요구(#450 과 파일 안 겹침)
- 자동 머지 0건 — #450 은 R0 리뷰 없음
- 보고만
  1. 🟡 fork #336(ci route · 12-03) 4주 방치 — 닫을지 살릴지 메인 오케 판단

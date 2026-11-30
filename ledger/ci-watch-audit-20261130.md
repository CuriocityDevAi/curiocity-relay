# ci-watch 직접 검증 · 2026-11-30

## 오전 · 기준 시각 2026-11-30T04:42Z (11:42 WIB)

ci-watch 값 = `ci-watch-state` 브랜치 `state.json` (_fetchedAt 04:42:06Z · v1.29(최신 v1.30 미적용) · 내부 allJson.at 04:41:28Z · ci.data.at 04:40:09Z).
1차 출처 = relay main 커밋 로그(03:43Z~04:41Z) · `status/claims/*-1130-*.json`(진행·막힘·누락 의심 건 개별 확인) · `status/pipeline/*-1130-*.jsonl` 목록 · `status/ci-box/imac.json`(ts 04:40:06Z) + heartbeat 커밋 · GitHub PR(storeport · agilo-medusa-pos-fork · curiocity-relay) + ci-summary 코멘트.
참고: runner-status 브랜치는 이번 브랜치 목록 조회 범위에서 찾지 못해 all.json 은 ci-watch 스냅샷 안의 allJson 사본(04:41:28Z, 러너 claim 커밋과 시각 정합)으로 대신 확인.

어제(11-29 오후) 고칠 것 대비: 머지된 PR 카드 잔류 → **해소**(리뷰 칸 카드 없음) · lastCiByRepo 가 실제 CI 대신 ci-summary 잡 결론 표시 → **여전함** · blocked 를 끝 없는 막대로 표시 → **여전함** · 러너 last_error(blocked) 경보 미반영 → **여전함**(04:04Z) · 리뷰 전 열린 PR 카드 없음 → **여전함**.

### 대조표

| 항목 | 1차 출처 값 | ci-watch 값 | 판정 | 불일치 원인 추정 |
|---|---|---|---|---|
| 진행 중 프롬프트 수·목록 | 실제로 도는 것 3: M1-1130-P(04:34Z) · R0-1130-S(04:34Z) · M2-1130-P(04:40Z). 단 claims 에 state=started 로 남은 파일은 **7** — 위 3 + M0-1130-L(02:00Z) · M0-1130-M(02:23Z) · M2-1130-M(02:39Z) · M3-1130-N(02:00Z) | 진행 3(같은 3건) · claimStartedCount 7 | ✅ 일치(표시) / ⚠ claims 원본 불일치 | 4건은 러너가 done/blocked 를 안 써서 started 로 굳은 좀비 claim. 해당 허브 current 는 null(m0·m3) 또는 다른 ID(m2=P). ci-watch 는 러너 current 를 따라 3으로 맞게 보여주지만 내부 claimStartedCount 7 은 좀비 포함 |
| 허브별 상태 | 러너 current: m0 쉼 · m1 M1-P · m2 M2-P · m3 쉼 · r0 R0-S | 같은 값 · 허브 큐 전부 0 | ✅ 일치 | — |
| 오늘 완료 수 | claims 기준 오늘 ID 84 = done 약 68 · blocked 9(M0-H · M0-O · M1-C · M2-A · M2-D · M2-E · M3-L · R0-F · R0-J) · 좀비 started 4 · 진행 3 | 헤더 "✔오늘 51" · todayTimeline 막대 79(끝난 63) | ❌ 불일치 | ① "오늘 51"은 프롬프트가 아니라 **CI 잡 수**(mac-heavy 49 + mac-light 2) — 진행 3 옆에 붙어 있어 프롬프트 완료로 읽힘 ② done 5건이 타임라인에서 빠짐: M0-1130-N · M2-1130-I · M2-1130-L · R0-1130-M · M3-1130-S(started 기록이 타임라인 소스에 없는 건으로 추정) ③ blocked 9건과 좀비 4건이 모두 "끝 없는 막대" |
| 아이맥 heartbeat 나이 | imac.json ts 04:40:06Z · heartbeat 커밋 04:41:09Z(약 6분 간격 정상) · health ok · listener 4 · **worker 0 · current []** | 경고 없음 | ✅ 일치 | — |
| 러너 응답 나이·버전 | 최근 claim 커밋 04:40:54Z · runner-v8.3.10 | allJson.at 04:41:28Z(헤더 "heartbeat 1분전") · v8.3.10 | ✅ 일치 | — |
| 러너 오류 | allJson last_error 04:04:52Z "blocked: 러너 폴더에 정리 안 된 파일 exp/EXP-0001/G-S1-A-author.md" · git behind=1 · 그 뒤 claim push 는 정상 | runnerAlerts [] | ❌ 불일치(이월) | 경보 규칙에 last_error 미반영(11-29 이월). 이번 침범 파일은 EXP-0001 실험 산출물 |
| CI 진행/대기 | imac.json worker 0 · ci.data heavy/light in_progress [] · ci_runners 8대 전부 busy=false · **fork#312 는 11-29 23:18Z 에 이미 머지(닫힘)** | runState: fork#312 e2e·unit-tests 가 iMac 에서 **884분째 실행 중** · 주의 "잡 884분 경과 (#312)" | ❌ 불일치 | runState(진행 표)가 ci.data 와 다른 오래된 소스(JSONL/이전 스냅샷)를 계속 들고 있음 — 유령 잡 + 거짓 경보. 같은 스냅샷 안에서 ci.data 는 진행 0 |
| 레포별 마지막 CI | fork 마지막 = #322(M2-1130-G) ci-summary 01:59Z **❌ 1 failed (e2e-cd-pos case 1)** · storeport 오늘 PR CI 변동 없음(마지막 머지 #512 23:56Z) | fork 01:59:20Z ci-summary **success** ✔ · storeport 00:33Z runner-watch success | ❌ 불일치(이월) | ci-summary 워크플로가 코멘트를 잘 썼는지(=성공)를 CI 결과로 보여줌. 실제는 빨강 |
| 열린 PR·리뷰 카드 | 열린 PR: fork#322(M2-1130-G · CI ❌1) · fork#321(M3-1130-D) · fork#314(M1-1129-K) · relay#96(token-meter 수정 · M2-1130-P 리뷰 중) | pipelinePrompts 3장 전부 "허브작업" 칸 · 착지/CI/리뷰 칸 카드 0 | ❌ 불일치(이월) | 리뷰 리포트가 있어야 카드가 생기는 구조로 추정 → CI 빨강인 fork#322 가 안 보임 |
| 오늘 머신별 통계 | (1차 집계 불가 — 참고) | 오늘 처리 51건 · 그런데 "MBP M1 / iMAC M1 / 전체 오늘 PR 0 · PT 0 · 잡 0" · todayMachineStats null | ❌ 불일치(내부 모순) | 머신별 집계 소스(todayMachineStats)가 비어 0 으로 표시. 51건 줄은 MBP 칸 아래에 찍혀 iMac 처리분이 MBP 로 보임 |

### 말이 안 되는 조합

1. 닫힌(머지된) fork#312 의 CI 잡이 884분째 "실행 중" — 같은 파일 ci.data 진행 0, imac worker 0, 러너 8대 전부 쉼.
2. claims 에 started 7건인데 진행 3 — 좀비 4건(M0-L · M0-M · M2-M · M3-N). M0-L 이 끝나지 않은 채 02:23Z 에 같은 허브 M0-M 이 started — 한 허브에 started 2개.
3. 모델 표기 엇갈림: M0-1130-L/M · M0-1130-P started claim 은 model=sonnet, M0-P done claim 과 todayTimeline 은 opus.
4. 헤더 "✔오늘 51"(CI 잡)이 프롬프트 진행 수 옆에 있어 "오늘 완료 프롬프트 51"로 읽힘 — 실제 완료 프롬프트는 약 68.
5. 마지막 CI ✔ 인데 해당 PR ci-summary 는 ❌(어제부터 이월).

### 고칠 것 (발부는 메인 오케 창에서)

- `ci-watch-web` runState: 진행 표를 ci.data(in_progress) 와 같은 소스로 계산하거나, PR 이 닫혔거나 imac worker 0 이면 제거 — fork#312 884분 유령·거짓 경보 해소.
- `hub-runner` 좀비 started claim: 허브 current 가 다른 ID 로 바뀌거나 pane 종료 시 이전 started 를 blocked/done 으로 닫기(M0-1130-L · M0-1130-M · M2-1130-M · M3-1130-N). relay#96(token-meter 소급 처리)과 같은 뿌리 — 러너 쪽에서 원천 차단 필요.
- `hub-runner` claim model 표기: started 시점에 실제 모델(opus/sonnet)을 기록 — M0 started 가 sonnet 으로 찍힘.
- `ci-watch-web` 헤더 "✔오늘 N": CI 잡 수면 "CI 잡 N" 으로 라벨 변경, 프롬프트 완료 수는 별도 표기.
- `ci-watch-web` todayTimeline: done 인데 started 기록이 없는 건(M0-N · M2-I · M2-L · R0-M · M3-S)도 막대 생성 · blocked/좀비는 막힘 색(이월).
- `ci-watch-web` lastCiByRepo: ci-summary 본문 "CI: ✅/❌" 기준으로 표시(이월).
- `ci-watch-web` 머신별 오늘 통계(todayMachineStats null) 복구 · 51건 줄 칸 정렬.
- `ci-watch-web` 경보: last_error(blocked) 반영(이월) · 지금 침범 파일 exp/EXP-0001/G-S1-A-author.md 확인(10:04 WIB 기록, 이후 수거 커밋 있었는지 오케 확인).
- `ci-watch` 터미널 v1.29 → v1.30 재시작(Kyu 화면).
- fork#322(M2-1130-G) CI ❌ e2e-cd-pos case 1 — 오케 판단 필요.

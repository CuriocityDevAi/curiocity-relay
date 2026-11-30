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

## 오후 · 기준 시각 2026-11-30T09:42Z (16:42 WIB)

ci-watch 값 = `ci-watch-state` 브랜치 `state.json` (_fetchedAt 09:41:45Z · **v1.30**(오전 지적 해소) · allJson.at 09:41:18Z · runner v8.4.0 · ci.data.at 09:39:59Z).
1차 출처 = relay main 커밋 로그(05:50Z~09:41Z) · `status/claims/` 개별 확인(M0-1130-S·T·U · M1-1130-T·W·X · M2-1130-U · M3-1130-V · R0-1130-V) · `status/pipeline` 변경 커밋 · `status/ci-box/imac.json`(ts 09:40:11Z) + heartbeat 커밋 09:41:13Z · GitHub PR(fork #325·#322·#321·#314 · storeport · relay #96~#99) + #325 ci-summary·R0 코멘트.

오전 고칠 것 대비: fork#312 884분 유령 잡 → **해소**(runState 비어 있음) · todayMachineStats null → **복구**(다만 합계가 헤더와 안 맞음, 아래) · ci-watch v1.30 → **적용** · lastCiByRepo ✔ 오표시 → **여전함** · last_error 경보 미반영 → **여전함** · 열린 PR 카드 없음 → **여전함**.

### 핵심 발견 — 러너 v8.4.0 이 done claim 을 전혀 안 씀 (06:16Z 이후)

- relay#97(러너 v8.4) 머지 06:16Z 이전 v8.3.10 은 "REPORT_PATH 수거" 커밋 직후 "claim … done" 커밋을 남김(예: M2-1130-R 06:03:35 → 06:04:20).
- v8.4.0 은 "REPORT_PATH 수거" 커밋만 있고 done 커밋이 **0건**. 이후 리포트가 수거된 건: M1-1130-S(06:59) · M2-1130-S(07:03 report) · M1-1130-T(08:01) · M0-1130-S(08:36) · M1-1130-V(09:12) · M1-1130-W(09:24) · R0-1130-V(09:37) — claim 파일은 전부 state=started 그대로(M1-S 는 리포트 수거 뒤 07:53 에 timeout blocked 로 덮임).
- 원인 증거: allJson.err_tail 09:37 — R0-1130-V 리포트 수거 직후 `hub-runner-v8.4.mjs:4176 tryAppendKnowledgeMemo({ … cwd … })` 에서 **ReferenceError: cwd is not defined** 로 러너 프로세스 사망 → 09:37:17 재시작. 즉 리포트 수거 다음 단계(발견메모)에서 매번 죽어 done 을 못 쓰고, 재시작 때 허브 current 가 전부 null 로 초기화됨.
- 그 결과 ci-watch 진행·허브 상태·완료 수·타임라인이 모두 틀어짐(아래 표).

### 대조표

| 항목 | 1차 출처 값 | ci-watch 값 | 판정 | 불일치 원인 추정 |
|---|---|---|---|---|
| 진행 중 프롬프트 수·목록 | 실제로 도는 것으로 보이는 것: M0-1130-U(09:32 started) · M1-1130-X(09:32) · M3-1130-V(06:30 started · 러너 로그 "pane claude 작업 중 190분" — 60분 상한 넘김) · 불명 2: M2-1130-U(코드 커밋 09:14·09:17, 리포트 수거 없음) · M0-1130-T(코드 커밋 09:21, 리포트 수거 없음). claims started 파일은 15 | 진행 **0** · claimStartedCount 15 | ❌ 불일치 | 러너 09:37 사망·재시작으로 current 전부 null. ci-watch 는 current 만 보고 진행을 셈 |
| 허브별 상태 | m0 작업 중(M0-U) · m1 작업 중(M1-X) · m2 불명(M2-U) · m3 작업 중(M3-V, 190분) · r0 쉼(R0-V 리뷰 코멘트 09:36 · 리포트 수거 09:37) | 5허브 전부 쉼(—) | ❌ 불일치 | 위와 같음 |
| 오늘 완료 수 | 오전 집계 done 약 68 + 04:42~06:16 사이 done 추가(v8.3.10). 06:16Z 이후 실제 끝난 것(리포트 수거) 최소 7건이나 done claim 0 | 헤더 "✔오늘 51" · 하단 "오늘 완료 51" · 타임라인에서 위 7건 끝 시각 null(끝 없는 막대) | ❌ 불일치 | ① 51 은 CI 잡 수(이월) ② v8.4 done 누락으로 타임라인이 끝난 일을 진행으로 그림 |
| 아이맥 heartbeat 나이 | imac.json ts 09:40:11Z · 커밋 09:41:13Z(약 6분 간격) · health ok · worker 0 | 경고 없음 | ✅ 일치 | — |
| 러너 응답 나이·버전 | allJson.at 09:41:18Z · v8.4.0 · 단 09:37 에 한 번 죽었다 살아남 | "heartbeat 0분전" · v8.4.0 | ✅ 일치(나이) | 단 사망·재시작 사실은 경보 없음(아래) |
| 러너 오류 경보 | err_tail ReferenceError(09:37 프로세스 사망) · last_error 09:37 "러너 폴더에 정리 안 된 파일 exp/EXP-0001/G-S1-A-author.md·G-S2-A-author.md·m0/m1/r0 evidence" · claim_push_alert R0-1130-T blocked(05:29 충돌) · M3-V 60분 상한 초과 190분 | runnerAlerts [] · ciAlerts [] · 주의 0 (화면 하단에 스택트레이스 2줄만 흐리게 노출) | ❌ 불일치 | 경보 규칙에 last_error · claim_push_alert · 러너 사망(err_tail 의 ReferenceError) · 상한 초과 미반영 |
| CI 진행/대기 | ci.data heavy/light in_progress [] · queued 0 · imac worker 0 · ci_runners 8대 busy=false | runState 비어 있음 · CI 큐 전부 0 | ✅ 일치 | (오전 유령 잡 해소) |
| 레포별 마지막 CI | fork 최신 = #325(M1-1130-W) ci-summary 09:32Z **❌ 1 failed (e2e · case 1 실서버)** · #322 도 ❌ 그대로 · storeport 오늘 PR CI 없음 | fork 09:32:51Z ci-summary **✔** · storeport 09:00Z runner-watch ✔ | ❌ 불일치(이월) | ci-summary 잡이 코멘트를 썼다는 성공을 CI 결과로 표시 |
| 열린 PR·리뷰 카드 | 열린 PR: fork#325(R0 APPROVE 09:36 · CI ❌) · #322(CI ❌) · #321 · #314 | pipelinePrompts [] — 카드 0 | ❌ 불일치(이월) | 리뷰 받은 #325 조차 카드 없음 — PR→카드 연결이 끊김 |
| 오늘 머신별 통계 | (참고) todayStats mac-heavy 49 + mac-light 2 = 51 | 헤더 51 · 머신별 MBP 20 + iMac 17 = **37** · "PR 12 (고유 PR 7)" | ❌ 불일치(내부 모순) | 헤더(ci.data.today)와 머신별(JSONL 집계)이 다른 소스 — 14잡 차이 |

### 말이 안 되는 조합

1. 리포트가 수거되고 R0 리뷰 코멘트까지 달린 R0-1130-V 의 claim 이 started — 동시에 ci-watch 는 r0 를 쉼으로 표시(끝났다는 건 맞지만 done 기록은 없음).
2. M3-1130-V 가 started 190분(상한 60분) · 러너가 "pane 작업 중 · 미개입"을 1분마다 찍는데 ci-watch 는 진행 0 · 주의 0.
3. 러너가 09:37 ReferenceError 로 죽고 재시작했는데 헤더는 "heartbeat 0분전 · 주의 0" — 사망 흔적은 화면 맨 아래 스택트레이스 2줄뿐.
4. 헤더 "오늘 51" vs 같은 화면 "전체 오늘 잡 37".
5. 마지막 CI ✔ 인데 최신 PR #325 ci-summary 는 ❌(오전과 같은 패턴).

### 고칠 것 (발부는 메인 오케 창에서)

- **[최우선] `scripts/hub-runner-v8.4.mjs:4176`** — `tryAppendKnowledgeMemo` 호출부에서 정의 안 된 `cwd` 사용 → 리포트 수거 뒤 러너 사망·done 미기록. 호출부 변수 정의 또는 try/catch 로 감싸 실패해도 done 은 쓰게. relay#97(M3-1130-T/U) 셀프테스트가 이 경로를 안 탐.
- `status/claims` 소급 정리: v8.4 이후 리포트 수거됐는데 started 인 M1-1130-T · M0-1130-S · M1-1130-V · M1-1130-W · R0-1130-V · M2-1130-S → done(근거 = 리포트 수거 커밋). M2-1130-U · M0-1130-T 는 리포트 유무 먼저 확인.
- M3-1130-V 190분 — 러너가 "pane 작업 중"으로 미개입 중. 실제 작업 중인지 오케 확인(60분 상한 규칙과 충돌).
- 러너 폴더 침범 파일 exp/EXP-0001/G-S1-A-author.md · G-S2-A-author.md · m0/m1/r0 evidence — 오전에도 지적, 여전함. 수거 또는 .gitignore.
- `ci-watch-web` 경보: last_error · claim_push_alert · err_tail 의 러너 사망(ReferenceError/재시작) · started 상한 초과를 주의로 올리기(이월 + 신규).
- `ci-watch-web` 진행 계산: current 만이 아니라 "started 이고 리포트 수거 없음 · 상한 이내" claim 도 진행으로(러너 재시작 시 current 초기화 대비).
- `ci-watch-web` lastCiByRepo: ci-summary 본문 "CI: ✅/❌" 기준(이월).
- `ci-watch-web` 헤더 "오늘 N"(CI 잡) vs 머신별 합계 37 — 같은 소스로 맞추고 라벨 "CI 잡"(이월 + 신규 모순).
- `ci-watch-web` PR 카드: 열린 PR(#325 리뷰 완료·CI ❌ 포함)이 카드로 안 뜸(이월).
- fork#325 · #322 의 e2e case 1 실서버 실패 — R0 는 "기존 실패"로 판단. 기존 빨강을 고칠 담당 결정 필요(오케 판단).

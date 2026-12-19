# tower 검증 2026-12-19

## 오전 (11:41 WIB · 예약 작업)

### 1차 출처 요약 (04:41~04:45Z 기준)
- claims(오늘 WIB = 12-18 17:00Z~): done 16(만드는 허브 12 · R0 4) · started 0 · 새 blocked 0(48시간 안 blocked 2 = M2-1217-AE · M3-1217-T · 60분 상한)
- 마지막 착지 = M0-1219-B 06:43 WIB. 그 뒤 5허브 모두 쉼 · 안 집힌 큐 0(메인 오케 자동 틱이 06:2x WIB 에 멈춤 · handoff-20261217 기록대로)
- runner-status all.json: at 04:41:21Z(신선) · v8.11.14+6cdab37 · pid 72838 · last_error null · draining false · mem normal
- events/runner-selfupdate-blocked-* 오늘 0(마지막 12-12) · relay 열린 alert 이슈 0(storeport · fork 의 이슈는 이번에 안 봄)
- iMac ci-box: 04:40:55Z health=ok · 어제 오후 검증 뒤 최대 간격 9.9분 · listener 4 · 디스크 81GB · postgres alive · tailscale up
- 오늘(WIB) 머지(이 작업 전) relay 6: #358 · #360 · #357 · #356 · #362 · #363 · storeport 0 · fork 0
- 열린 PR(최근): relay #355 · #361 · #364 · #365 · #366 · #367. storeport · fork 는 최근 갱신 목록(15개 · 10개) 안에 열린 것 없음
- storeport main(89901d9): 어제 빨강은 풀림. M1-1218-F 가 실패한 잡만 다시 돌려 12-18 15:07:43Z 초록(리포트 + 15:07:46Z ci-summary 실행 기록). 원인 = iMac 청소가 도는 시험의 캐시 폴더를 지움 → #361
- fork master(b3ad5a9): 12-17 11:20Z 뒤 새 커밋 없음. CI 는 어제 확인값(12-17 11:32Z 초록)을 그대로 씀
- 🔴 실서버 e2e: 마지막 실행 12-17 12:12:18Z 초록 → **40.5시간 실행 공백**(24시간 기준 넘음 · 연속 실패 0)
  - 까닭: fork `e2e-cd-pos.yml` 은 PR · 손 실행 · storeport PR 신호로만 돌고 정해진 시각에 도는 설정이 없음. 12-17 저녁 뒤 두 리포에 새 머지가 없어 안 돎
  - 마지막 초록이 본 코드: storeport 5df9224(#613 머지 직전 head · 어제 확인으로 main 89901d9 와 같은 코드). 그 뒤 두 기본 브랜치의 제품 코드 변화는 없음
- 이 세션의 `gh` 는 세 리포 모두 접근이 꺼져 있음 → PR 은 GitHub 커넥터 · CI 잡은 `status/ci/*.jsonl` 로 봄

### 원자료
- state.json 04:41:02Z(신선) · **tower v1.57(main 은 v1.58)** · claimsDoneToday 12 · runnerAlerts 2 · ciAlerts 0 · 클라우드 0/8 · **ciLogLeak true**

### 대조표
| # | 항목 | 1차 값 | tower 값 | 판정 | 원인 추정 |
|---|---|---|---|---|---|
| 1 | 진행 중 프롬프트 | 0 | 0 | 일치 | — |
| 2 | 허브별 상태 | 5허브 쉼 | 같음 | 일치 | — |
| 3 | 오늘 완료 | 만드는 허브 12(+R0 4) | 12 | 일치 | — |
| 4 | 막힘 | 48시간 안 2 | 2 | 일치 | — |
| 5 | 오늘 CI 기록 | 5잡 · 빠짐 없음(storeport 마지막 01:41:11Z = GitHub 01:41:12Z) | 5잡이지만 "오늘 CI 기록이 빠짐" 경고 · 숫자 숨김 | **불일치** | 고침 #359(v1.58)는 머지됐지만 iMac 서버가 아직 v1.57 → #12 |
| 6 | 클라우드 한도 | 0 | 0/8 | 일치 | — |
| 7 | iMac heartbeat 나이 | 5분 안 · ok | online · 5분 · listener 4 | 일치 | — |
| 8 | Air 러너 응답 · 버전 | 1분 안 · v8.11.14+6cdab37 | ok · 1분 · 같은 버전 | 일치 | — |
| 9 | 러너 경보 | 막힌 claim 2 | 2 | 일치 | — |
| 10 | PR별 CI · 멈춤 의심 | 도는 CI 0 | 0 | 일치 | — |
| 11 | CI 러너 기계별 | iMac 4대 online · 쉼 | iMac 쉼 · MBP 꺼짐(정상) | 일치 | — |
| 12 | tower 버전 | main v1.58(12-18 14:16Z 머지) | iMac 서버 v1.57 · "재시작 필요" | **불일치** | `scripts/ci-watch-web/server.mjs` `SERVER_FILES` 에 `scripts/tower.mjs` · `scripts/lib/` 가 없음. #343 은 `scripts/watch/` 를 바꿔 다시 켜졌고 #359 는 안 켜짐 |
| 13 | 기본 브랜치 CI | storeport main 초록(다시 돌림) | 경보 없음 | 일치 | — |
| 14 | 다시 돌린 CI 잡 기록(12-18) | storeport `heavy-mac-pos` 2차 41.5분(14:26~15:07Z) 초록 | 기록 파일에 없음 → 12-18 큰 시험 0건으로 셈 | **불일치** | `scripts/lib/ci-health.mjs` `collectCompletedJobs`: 본 실행을 run id 로만 기억(`seenCompletedRunIds` · 시도 번호 없음) + `created>=커서` 조회라 옛 실행의 다시 돌림을 못 봄(코드 읽기 · 재현 안 함) |

일치 11 / 불일치 3

### 말이 안 되는 조합
- tower 가 스스로 "최신 v1.58 있음 · 재시작 필요"라고 적으면서 14시간 넘게 옛 판으로 돎 → 거짓 경고 고침이 화면에 안 나옴

### 자동 수리
- 자동 머지 1건: **relay #361** → b83d08b95(04:42Z) — CI 가 도는 동안 iMac 임시 파일 청소를 안 함. R0-1219-D APPROVE(head 2dce6b7de) · CI 3/3 초록 · 충돌 0 · 제품 코드 0
  - **아직 iMac 에 반영 안 됨**: `health.sh` 설치 폴더는 손으로 pull 해야 함(R0 · M3 리포트)
- 자동 발부 2건(한도 2)
  - **M1-1219-E**(opus · 04:44:15Z started 확인) — tower 코드가 머지되면 iMac 서버가 스스로 다시 켜지게(#5 · #12)
  - **R0-1219-E**(sonnet · 04:44:18Z started 확인) — tower PR #367(v1.59 · iMac 이상 경보) 첫 리뷰. CI 3/3 초록이지만 리뷰 0 이라 머지는 다음 실행
- 보고만:
  1. iMac pull(기기 작업 · Kyu): PR #361 본문의 경로 기준 `git -C ~/projects/curiocity-relay-heartbeat pull --ff-only`. 실제 설치 경로는 미검증이라 plist 부터 확인. 그 전에는 매일 21:20 WIB 쯤 큰 시험이 돌면 헛빨강이 또 날 수 있음
  2. 실서버 e2e 40시간 공백: 바뀐 코드가 없어 급하지 않음. 변화가 없을 때도 하루 한 번 돌릴지는 메인 오케 판단(iMac 한 번에 45분 상한)
  3. #14 다시 돌린 CI 잡 기록 누락: 개발 환경 문제지만 이번 한도 2건과 m1 진행 중 1개 규칙으로 미룸 → 다음 실행의 m1 후보
  4. 설계심 PR 은 메인 오케 몫: #364 · #365 APPROVE(시험 개수 파일이 겹쳐 늦는 쪽이 숫자 고침) · #366 CHANGES(blocker 3) · #355 는 Kyu 답 K-1219-03 대기
- 이 파일과 큐 파일은 GitHub 커넥터로 커밋

## 오후 (16:41 WIB · 예약 작업)

### 1차 출처 요약 (09:41~09:45Z 기준)
- claims(오늘 WIB): done 18(만드는 허브 13 · R0 5) · started 0(발부 전) · 새 blocked 0(48시간 안 1 = M3-1217-T · 60분 상한)
- 오전 검증 뒤 움직인 일감은 오전에 낸 둘뿐: R0-1219-E(04:49Z) · M1-1219-E(04:50Z). 그 뒤 약 5시간 5허브 모두 쉼 · 안 집힌 큐 0 · 메인 오케 커밋 없음
- runner-status all.json: at 09:40:56Z(신선) · v8.11.14+6cdab37 · pid 72838 · last_error null · draining false · mem normal
- events/runner-selfupdate-blocked-* 오늘 0(마지막 12-12) · 열린 alert 이슈 0(relay · storeport · fork 모두 확인)
- iMac ci-box: 09:41:58Z health=ok · 오전 뒤 최대 간격 5.6분 · listener 4 · 디스크 81GB · postgres alive · tailscale up
- 오늘(WIB) 머지: relay 8(오전까지 7 · 이 작업이 #367) · storeport 0 · fork 0
- 열린 PR(최근 2주 안 갱신): relay #290 · #308 · #315 · #355 · #364 · #365 · #366 · #368. storeport · fork 의 열린 PR 은 모두 12-03 이전 것
- storeport main(89901d9): 초록(12-18 15:07:43Z · 2차 시도). 그 뒤 새 커밋 없음
- fork master(b3ad5a9): 새 커밋 없음. CI 는 전 확인값(12-17 11:32Z 초록)을 그대로 씀
- 🔴 실서버 e2e: 마지막 실행 12-17 12:12:18Z 초록 → **45.5시간 실행 공백**(연속 실패 0). 두 기본 브랜치에 그 뒤 새 커밋이 없어 안 돎(정해진 시각 실행 없음)
- 이 세션의 `gh` 는 세 리포 접근이 꺼져 있음 → PR 은 GitHub 커넥터 · CI 잡은 `status/ci/*.jsonl` 로 봄

### 원자료
- state.json 09:41:02Z(신선) · **tower v1.57**(main 은 v1.58 → 09:42Z 부터 v1.59) · claimsDoneToday 13 · runnerAlerts 2 · ciAlerts 0 · 클라우드 0/8 · ciLogLeak true

### 대조표
| # | 항목 | 1차 값 | tower 값 | 판정 | 원인 추정 |
|---|---|---|---|---|---|
| 1 | 진행 중 프롬프트 | 0 | 0 | 일치 | — |
| 2 | 허브별 상태 | 5허브 쉼 | 같음 | 일치 | — |
| 3 | 오늘 완료 | 만드는 허브 13(+R0 5) | 13 | 일치 | — |
| 4 | 막힘 | 48시간 안 1 | 1 | 일치 | — |
| 5 | 오늘 CI 기록 | 8잡 · 빠짐 없음(storeport 마지막 07:42:12Z = GitHub 07:42:13Z) | 8잡이지만 ciLogLeak true | **불일치** | 고침 #359 가 iMac 에 안 켜짐 → #12 와 같은 뿌리 |
| 6 | 클라우드 한도 | 0 | 0/8 | 일치 | — |
| 7 | iMac heartbeat 나이 | 5분 안 · ok | online · 4분 · listener 4 | 일치 | — |
| 8 | Air 러너 응답 · 버전 | 1분 안 · v8.11.14+6cdab37 | ok · 0분 · 같은 버전 | 일치 | — |
| 9 | 러너 경보 | 막힌 claim 1 | 2(하나는 거짓 = #13) | **불일치** | #13 |
| 10 | PR별 CI · 멈춤 의심 | 도는 CI 0 | 0 | 일치 | — |
| 11 | CI 러너 기계별 | iMac 4대 online · 쉼 | iMac 쉼 · MBP 꺼짐(정상) | 일치 | — |
| 12 | tower 버전 | main v1.58 | iMac 서버 v1.57 · "재시작 필요" | **불일치** | 서버 다시 켜기 목록에 `tower.mjs` · `lib/` 빠짐. **진행 중 #368** |
| 13 | 기본 브랜치 CI | storeport main 초록 | "storeport main CI 실행 없음 · 2636분 전 — 다음 PR 머지 금지" | **불일치(새것)** | `scripts/tower.mjs` `fetchMainCiStatusForRepo`: 최근 실행 20개(`per_page=20`) 안에서만 그 커밋을 찾음. 예약 실행(runner-watch 9 · light-cloud-fallback 8 · 그 밖)이 쌓여 진짜 ci 실행이 밀려난 것으로 봄(코드 + 기록 파일 근거 · GitHub 목록을 직접 세지는 못함) |
| 14 | 다시 돌린 CI 잡 기록(12-18) | `heavy-mac-pos` 2차 초록 | 기록 파일에 없음 | **불일치** | 오전과 같음(`ci-health.mjs` `collectCompletedJobs` 가 run id 로만 기억) |

일치 9 / 불일치 5 (뿌리는 3개: #5·#12 · #9·#13 · #14)

### 말이 안 되는 조합
- main CI 가 초록인데 "실행 없음 · 머지 금지". 같은 구멍으로 **진짜 빨강도 이틀쯤 지나면 "실패"가 아니라 "실행 없음"으로 바뀐다**

### 자동 수리
- 자동 머지 1건: **relay #367** → c4c7b43a8(09:42Z) — iMac 이 스스로 "이상 있음"이라고 적으면 까닭을 tower 에 한 줄로 보여 줌(v1.59). R0-1219-E APPROVE(head 3ed605c66 그대로) · CI 3/3 초록 · 제품 코드 0
  - **아직 iMac 화면에는 안 나옴**: #368 이 머지돼 서버가 다시 켜져야 v1.59 가 보인다
- 자동 발부 2건(한도 2)
  - **M1-1219-F**(opus · 09:44:20Z started 확인) — "main CI 실행 없음" 거짓 경보 끄기(#9 · #13)
  - **R0-1219-F**(sonnet · 09:44:22Z started 확인) — tower 서버 스스로 다시 켜기 PR #368 첫 리뷰(#5 · #12). CI 3/3 초록 · 새 main 과 충돌 0 · 새 시험 10/10(이 세션에서 실행)이지만 리뷰 0 이라 머지는 다음 실행
- 보고만:
  1. iMac pull(기기 작업 · Kyu): 오전에 머지한 청소 고침 #361 이 iMac 에 들어갔는지 원격으로 확인할 수 없음. 들어가기 전에는 매일 21:20 WIB 쯤 큰 시험이 돌면 헛빨강 가능. 방법은 오전 절 참고
  2. 실서버 e2e 45.5시간 공백: 바뀐 코드가 없어 급하지 않음. 하루 한 번 정해진 시각에 돌릴지는 메인 오케 판단
  3. #14 는 이번에도 한도 · m1 진행 중 1개 규칙으로 미룸 → 다음 실행 m1 후보
  4. 설계심 PR(#355 · #364 · #365 · #366)은 메인 오케 몫. 상태는 오전과 같음
- 이 파일과 큐 파일은 GitHub 커넥터로 커밋

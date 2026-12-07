# ci-watch 직접 검증 — 2026-12-07

> 예약 작업 (Kyu 11-28 09:43 요구: ci-watch 맹신 금지 · 하루 2회 1차 출처로 대조). 읽기 전용 — 코드 수정·머지·발부 없음.

## 오전 (11:41 WIB · 04:41Z)

**결과: 일치 12 / 불일치 3 · 기본 브랜치 e2e ✓**

### 조사한 1차 출처
- relay main 커밋 이력 (04:06Z~04:41Z 40건) · `status/claims/*1207*` 41건 (search 인덱스 04:29Z 기준) + 그 뒤 claim 커밋(M2-1207-E done 04:38Z · M2-1207-F started 04:41:32Z)
- `status/ci-box/imac.json` (ts 04:38:37Z · health ok · listener 4 · worker 0) + ci-box heartbeat 커밋 5분 간격 (최신 04:39:06Z)
- runner-status 브랜치 `all.json` (at 04:41:25Z · v8.8.3 · ahead 0 / behind 0 · alert 없음)
- `status/ci/2026-12-07.jsonl` (57줄) · `status/ci/2026-12-06.jsonl` (fork 실서버 e2e 이력)
- GitHub PR: 오늘(WIB) 머지 13건 — relay #197~#207 (11) · fork #348 #349 (2) · storeport 0 / 열린 PR 3건 — relay #208 (runner v8.11) · #209 (tower 8칸) · #210 (R3 대본)
- storeport main 최신 커밋 7f8564e (12-04 04:23Z · #539) — 그 뒤 변경 없음
- ci-watch 값: `ci-watch-state` 브랜치 `state.json` (_fetchedAt 04:41:56Z · tower v1.40)
- 제한: 이번 세션은 GitHub Actions API(storeport·fork run 목록) 접근이 막혀 있어 CI 결과는 러너가 relay 에 남긴 jsonl 로 대신 확인

### 기본 브랜치 CI · 실서버 e2e
| 리포 | 마지막 성공 | 연속 실패 | 판정 |
|------|------------|----------|------|
| fork master (push CI · playwright 포함) | 12-06 21:00Z (#349 머지 뒤) | 0 | ✓ |
| fork 실서버 e2e (case 1) | 12-06 18:50Z (#348) · 18:38Z (#349) | 0 (12-06 00~04Z 실패 4회 → 05:38Z 부터 성공 연속) | ✓ (약 10시간 전) |
| storeport main | 12-04 04:23Z 머지(#539) 뒤 변경 없음 · 오늘 runner-watch 2회 성공 | — | ✓ (main-ci-green 규칙으로 머지됨 · Actions 직접 확인은 불가) |

참고: fork 실서버 e2e 는 PR 에서만 돌고 master push 에서는 안 돎 — master 자체의 실서버 e2e 기록은 없음.

### 대조표

| # | 항목 | 1차 출처 값 | ci-watch 값 | 판정 | 불일치 원인 추정 |
|---|------|------------|-------------|------|------------------|
| 1 | 진행 중 프롬프트 | 1건: M2-1207-F (claim started 04:41:32Z · 러너 current) | 진행 1 · M2-1207-F | 일치 | — |
| 2 | 허브별 상태 | m2 작업 · m0 m1 m3 r0 쉼 | 동일 | 일치 | — |
| 3 | 오늘 완료 수 | claims done 41 (M0 A~K 11 · M1 A~G 7 · M2 A~E 5 · M3 A~D 4 · R0 A~N 14) · blocked 0 | "✔완료 27" | **불일치** | `claimsDoneToday = extView.doneToday` 가 pipeline JSONL+claims 혼합 집계 (R0-1206-M 리뷰가 이미 지적: 어제 19 vs 31). 오늘은 반대로 14건 덜 셈. 같은 state 의 todayTimeline 은 끝난 막대 41개로 맞음 — 한 화면 안에서도 모순 |
| 4 | 타임라인 소요 | 예: M2-1207-E 04:29:11Z→04:38:23Z · M1-1207-G 04:17:42Z→04:35:47Z | 같은 시작·끝 | 일치 | — |
| 5 | 아이맥 heartbeat | 04:39:06Z 커밋 · 조회 시점 약 3분 · health ok | iMAC 러너 쉼 · 경고 없음 | 일치 | — |
| 6 | 러너 응답 나이 | all.json at 04:41:25Z | heartbeat 1분전 | 일치 | — |
| 7 | 러너 버전 | v8.8.3 | v8.8.3 | 일치 | (아래 "말이 안 되는 조합" 참고) |
| 8 | CI 큐·러너 | 대기 0 · 러너 8대 온라인 · busy 0 | SH 0 · SL 0 · FH 0 · FL 0 · 쉼 | 일치 | — |
| 9 | fork 최근 CI | master ci-summary 21:00:44Z success (CI·playwright 모두 success) | fork ✔ ci-summary 04:00 WIB | 일치 | — |
| 10 | storeport 최근 CI | runner-watch 02:53Z success | storeport ✔ runner-watch 09:53 WIB | 일치 | — |
| 11 | relay CI | sim-charter-check 04:39Z success | relay ✔ sim-charter-check 11:39 WIB | 일치 | — |
| 12 | 오늘 CI 잡 수 | jsonl 57줄 = 러너 ci.today mac-heavy 55 + mac-light 2 (정확히 일치) | 헤더 "CI잡 40" (MBP 22 + iMac 18) | **불일치** | ci-watch 는 풀×기계에 매핑되는 잡만 셈 — heavy-cloud skipped 4 · ci-summary 10 · cancel-on-close 2 등 17건 빠짐. 12-06 오후 #12 와 같은 뿌리 · 아직 미수리 |
| 13 | 러너 git·경보 | ahead 0 / behind 0 · needs_human false · err_tail 정상 | git ahead=0 behind=0 · 경보 0 | 일치 | 어제 오후 막힘(behind 6) 해소 확인 |
| 14 | claims started 수 | M2-1207-F started 1 (04:41:32Z push) | claimStartedCount 0 | **불일치** (경미) | ci-watch 가 claims 를 읽은 시점이 push 직후(24초)라 로컬 clone 미갱신 추정. 헤더는 러너 current 를 써서 화면엔 영향 없음 · 다음 틱 재확인 필요 |
| 15 | 허브 큐 대기 | queue/m0 M0-1207-L (04:41:18Z) · queue/r0 R0-1207-O (04:41:27Z) — 러너 미집음(폴 30초) | m0 [M0-1207-L 0분] · r0 [R0-1207-O 0분] | 일치 | — |

### 말이 안 되는 조합
- **완료 수 두 개**: 같은 state.json 안에서 todayTimeline 은 끝난 프롬프트 41개, 헤더 ✔완료 는 27 (#3)
- **러너 버전**: all.json·hubs 는 v8.8.3 인데 04:07:03Z 에 `events(runner-v8.11.0): main-guard events · 1건` · `runner-scope reapply · main-guard` 커밋이 relay main 에 올라옴. v8.11 은 아직 열린 PR #208. M1-1207-F 가 dry-run 검증 중 main 에 기록을 남긴 것으로 추정 — 실제로 v8.11 이 돌고 있다면 버전 표시가 틀린 것
- **설치 안 된 러너 수리**: #205(v8.10 rate-guard)는 "자동 전환"이라고 했지만 러너는 여전히 v8.8.3 (#208 본문: install.sh 가 v8.8 고정). 머지된 러너 수리가 실제로는 안 돌고 있는데 ci-watch 는 이를 경고하지 않음

### 고칠 것 (발부는 메인 오케 창에서)
1. `scripts/tower.mjs` (extView.doneToday → claimsDoneToday) — 오늘 완료 수를 claims `state=done` (WIB 날짜 기준) 하나로만 세기 · todayTimeline 과 같은 출처로 통일
2. `scripts/tower.mjs` summaryJobs — CI잡 수를 러너 ci.today 와 같은 범위로 맞추거나 라벨에 "매핑된 잡만" 명시 (skipped·ci-summary·cancel-on-close 포함 여부 결정)
3. `scripts/tower.mjs` claimStartedCount — claims 읽기 전에 relay pull(또는 GitHub API) 로 최신화 · 헤더 진행 수와 같은 틱 기준으로
4. ci-watch 러너 경보 — relay main 에 설치된 러너보다 새 버전의 수리가 머지돼 있으면(예: v8.10·v8.11) "설치 대기 러너 수리 있음" 표시
5. M1-1207-F(#208) 확인 — 04:07Z `runner-v8.11.0` events·runner-scope 커밋이 어디서 왜 main 에 올라왔는지 (허브 dry-run 이 main 에 쓰면 안 됨)

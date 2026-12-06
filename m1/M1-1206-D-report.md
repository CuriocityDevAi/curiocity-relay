ci-watch 수리 · PR #193 · 오늘 숫자 ✓ · 타임라인 ✓ · PR CI ✓ · relay 스캔 ✓ · 수동 done 보고만

## 수리 파일

| 파일 | 역할 |
|------|------|
| `scripts/tower.mjs` | REPOS 추가 · fetchLastCiGh 마커 제외 · doneAt 수정 · claimsDoneToday 반환 · v1.39 → v1.40 |
| `scripts/watch/ci-watch-render.mjs` | 헤더 ✔완료=claim done · CI잡=summaryJobs · 섹션 "오늘 CI잡 N" |
| `scripts/ci-watch-web/server.mjs` | 타임라인 done_at 우선 · blocked endMs 처리 |
| `scripts/test/ci-watch-w126.test.mjs` | F126-today-source 테스트 갱신 |

## [REQ] 대조표 — 수정 전/후 (2026-12-06 오전 감사 기준)

| # | 항목 | 감사 불일치 | 수정 전 | 수정 후 |
|---|------|------------|--------|--------|
| 1 | 헤더 오늘 숫자 | ✔오늘 59 = CI잡 (프롬프트 완료 아님) | 59 (todayStats 세 풀 합) | ✔완료 N (claimsDoneToday) + CI잡 N (JSONL summaryJobs) |
| 1 | 집계 범위 모순 | 59 (헤더) vs 42 (기계별 합) | todayStats vs JSONL 불일치 | 단일 JSONL 소스 (summaryJobs) |
| 2 | R0-1206-G 타임라인 | 시작=끝 87ms (32분 작업) | endMs = claim.at (시작 시각) | endMs = done_at(01:08Z) → ~32분 |
| 2 | M0-1206-A/R0-1206-A blocked | 열린 막대 | endMs = null | endMs = claim.at (차단 시각) |
| 3 | fork PR CI 결과 | ci-summary success = PR 성공 표시 | fetchLastCiGh limit 1 (ci-summary 포함) | 마커 워크플로(ci-summary 등) 건너뜀 · limit 10 |
| 4 | relay CI 스캔 | 표시 없음 | REPOS 2개 (storeport · fork) | REPOS 3개 (+curiocity-relay) · sim-charter-check |
| 5 | 수동 done 파이프라인 | done 이벤트 없음 (R0-1206-G) | 미수정 (러너 파일 주인 별도) | 보고만 — 아래 권장안 참조 |

## 오늘 실제 숫자 대조 (2026-12-06 현재)

- **claim done**: 28건 · blocked: 2건 → `✔완료 28` 표시 예정
- **JSONL summaryJobs**: 76건 → `CI잡 76` 표시 예정 (기존 59/42 모순 해소)
- **R0-1206-G**: at=00:36:19Z, done_at=01:08:00Z → 타임라인 32분 (수정 전 87ms)

## [REQ5] 수동 done 경로 — 보고만 (러너 파일 미수정)

- **현상**: 수동 done claim → `done_at` 는 직접 기록되나 pipeline JSONL `done` 이벤트 없음
- **파일**: `scripts/claim.mjs:82` — `at` 기록, `done_at` 미기록; `runClaim`을 거치지 않으면 `appendPipelineEvent` 호출 없음
- **권장안**:
  1. `claim.mjs` payload 에 `state === 'done'` 시 `done_at: at` 추가
  2. `claim.mjs` 에서 state done 시 `appendPipelineEvent(REPO_ROOT, id, hub, 'done')` 호출

## 테스트 결과

- ci-watch-w126.test.mjs: 5/5 pass (F126-today-source 갱신 포함)
- ci-watch-w125.test.mjs + ci-watch-w119.test.mjs: 17/17 pass
- syntax check: 수정 파일 전체 오류 없음
- REQ3(tower-m2-1203-f): 수정 전부터 기존 실패 (이번 PR 무관)

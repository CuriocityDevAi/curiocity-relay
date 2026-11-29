relay#92 APPROVE — ci_stall 오경보 수정 (JSONL stale + GH 항상 조회) · 테스트 10/10·31/31 통과 · JSONL 쓰기 멈춤 뿌리 미해결 (후속 필요)

## 잡별 CI 표

| 출처 | 결과 |
|------|------|
| `gh pr checks 92` | `no checks reported` — 브랜치 GitHub Actions CI 미실행 |
| ci-watch-stall.test.mjs (로컬) | 10/10 pass |
| ci-watch-w115+w113+w126 (로컬 regression) | 31/31 pass |

## REQ 1 — 뿌리 진단 · 수정

**뿌리 정확**: `getLastCiByRepo` (`ci-watch.mjs:931`) `if (r) return` 조기 반환 → JSONL stale 타임스탬프 고착. 오늘 사례: storeport `07:02:50Z` · fork `07:06:13Z` 이후 JSONL 갱신 없음 → ~500분 경과로 ci_stall 반복.

**수정 충족**: 항상 `fetchLastCiGh` 호출 → `max(JSONL, GH)` 선택 → GH 에 최근 run 있으면 stale JSONL 대신 사용. 경계값 30/31분 케이스도 테스트 확인.

**gh 호출 실패 시**: `fetchLastCiGh` catch block 에서 `null` 반환 (캐시 있으면 캐시 반환). 에러 로그 없이 조용히 삼킴. GH 실패 + JSONL stale → ci_stall 발생 (보수적으로 올바른 동작). 에러 무음은 기존 코드베이스 패턴과 일치 — 경미, 블로커 아님.

## REQ 2 — JSONL 쓰기 07:0xZ 멈춤

이 PR이 다루지 않음 → **후속 필요**. 허브 러너가 왜 `status/ci/2026-11-29.jsonl` append를 07시 이후 멈췄는지 별도 조사 필요 (이쪽이 진짜 뿌리 원인일 가능성).

## REQ 3 — heavy-mac 이름 대응

`collect-view.mjs:233` JOB_LABEL 에 `heavy-mac-pos` / `heavy-mac-cd` 추가 확인 ✓. 대소문자 무시 처리 (`HEAVY-MAC-POS` → `전체 검사 (POS)`) 테스트 통과 ✓.

## REQ 4 — 직접 실행 로그

### ci-watch-stall 단위 테스트 (10케이스)

```
$ cd /Users/kyu.lee/projects/curiocity-relay-wts/M2-1129-N
$ node --test scripts/test/ci-watch-stall.test.mjs
# tests 10 / pass 10 / fail 0 / duration_ms 780.4

ok 1  STALL-recent: 10분 전 완료 → ci_stall 없음
ok 2  STALL-stale: 60분 전 완료 → ci_stall 발생
ok 3  STALL-no-active: idle → ci_stall 없음
ok 4  STALL-no-completed: completed_at 없음 → ci_stall 없음
ok 5  STALL-boundary 30분 → ci_stall 없음
ok 6  STALL-boundary 31분 → ci_stall 발생
ok 7  HEAVY-MAC-label: heavy-mac → 전체 검사
ok 8  HEAVY-MAC-label: heavy-mac-pos → 전체 검사 (POS)
ok 9  HEAVY-MAC-label: heavy-mac-cd → 전체 검사 (CD)
ok 10 HEAVY-MAC-label: HEAVY-MAC-POS (대문자) → 전체 검사 (POS)
```

### regression 테스트

```
$ node --test scripts/test/ci-watch-w115.test.mjs scripts/test/ci-watch-w113.test.mjs scripts/test/ci-watch-w126.test.mjs
# tests 31 / pass 31 / fail 0 / duration_ms 349.2
```

### gh pr checks 92

```
$ cd /Users/kyu.lee/projects/curiocity-relay && gh pr checks 92
error: no checks reported on the 'feat/M2-1129-N-ci-watch-stall-fix' branch
```

## 판정 · 근거

**APPROVE** — 이 PR 탓 실패 없음.
- 뿌리 진단 정확, 수정 조건 충족
- 단위 테스트 10/10 · regression 31/31 통과 (직접 실행)
- gh pr checks: CI 미실행이나 로컬 테스트로 검증 완료
- GitHub Review 자가 승인 불가 (동일 계정) → 판정 코멘트로 대체 (PR#92 issuecomment-7259497793)

## 후속 필요

1. **JSONL 쓰기 허브 러너 프로세스 중단 원인 조사** — 11-29 07시 이후 append 멈춘 원인 미파악. 이쪽이 진짜 뿌리 원인.
2. `fetchLastCiGh` catch block 에러 로그 추가 (경미 — 현재 무음)

## 증거

- worktree: `curiocity-relay-wts/R0-1129-AC` (브랜치 `review/R0-1129-AC`)
- evidence: `r0/evidence/R0-1129-AC/` (커밋 `7bfadba77`, push 완료)
- PR 코멘트: https://github.com/CuriocityDevAi/curiocity-relay/pull/92#issuecomment-7259497793

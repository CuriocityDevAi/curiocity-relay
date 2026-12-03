#171 APPROVE · 원인 일치 ✓ · done 유실 없음 ✓ · preflight ✓

## 결론

PR #171 (`fix/runner-claim-done-missing`, v8.8.2) 승인. self-review 불가로 PR comment 대체.
PR comment: https://github.com/CuriocityDevAi/curiocity-relay/pull/171#issuecomment-7382020711

---

## 1. 원인 일치 ✓

relay git log 에서 두 건 모두 PR 기술 경로 재현 확인:

- **M0-1203-O**: `started(1f38e5b)` → `REPORT_PATH 수거(bd9ddcb)` → runner-done 없음 → `오케 수동 마감(50caf14)`
- **M0-1203-U**: `started(ba50f27)` → `REPORT_PATH 수거(e5ea08e)` → runner-done 없음 → `수동 마감(0c829f9)`

태스크 로그(`M0-1203-O.log`, `M0-1203-U.log`) 에서도 `[report-path] commit+push 완료` 이후 runner-done 커밋 없음 확인.

원인: `collectIsolatedReport()` 가 done claim 커밋 생성(로컬 HEAD 전진) → 같은 tick 의 `autoRecoverDivergence()` 가 `git reset --hard origin/main` 실행(origin 에는 아직 started) → done 커밋 소실 → `findStartedClaim` 로컬 started 반환 → 28~35분 묵살 후 오케 수동 마감.

---

## 2. done 유실 없음 ✓

**Fix 1** (`autoRecoverDivergence` TERMINAL_STATES 보존):
- 로컬 ahead terminal-state claim + origin non-terminal → `claimsToReapply` 추가 → `reset --hard` 후 재커밋
- 크로스-허브 덮어쓰기 방지: `!TERMINAL_STATES.has(originClaim.state)` guard 확인
- 허브별 경로(`status/claims/<hub>/<id>.json`) 격리로 타 허브 간섭 없음

**Fix 2** (`recoverStuckStartedClaims` 조기 착지):
- `hasReport` 조기 체크 → relay 리포트 존재 시 1-2분 내 done
- 5분 에스컬레이션 → pane=shell + 리포트 없음 → blocked 조기 전환
- Fix 1 이 놓치는 엣지케이스(push 지연 등) 안전망

---

## 3. preflight ✓

PR 브랜치 워크트리(`~/projects/curiocity-relay-wts/M0-1203-X`)에서 직접 실행:

```
--selftest-bug6-done-claim-recovery        OK
--selftest-bug7-relay-report-early-recover OK
--selftest-selfupdate-preflight            OK (9 selftests 전부 status=0)
```

RUNNER_VERSION v8.8.1 → v8.8.2 bump 확인.

노트: bug6/bug7 셀프테스트는 소스 문자열 grep 방식(behavioral 아님) — 기존 패턴과 일치, blocker 아님.

fork #347 RC · 3파일 ✓ · 오류 삼킴 위험 있음 · 서버 재사용 위험 있음 · CI playwright ✓ / case1 ✗ | relay #192 APPROVE · 삭제 없음 ✓ · 재현 ✓

## fork #347 — fix(e2e): url-proxy throw 제거 · playwright reuseExistingServer 고정

### A-1 범위 ✓
3개 파일만 변경: `e2e/cd-pos/helpers/cd-seed.ts` · `e2e/cd-pos/helpers/url-proxy.ts` · `playwright.config.ts`. 앱 코드·워크플로·spec 없음.

### A-2 오류 삼킴 — 위험 있음 (변경 권장)
- `catch` 블록이 `route.fetch` 의 **모든** 실패를 `warn + route.abort()` 로만 처리. Node 20 unhandled rejection(teardown 시 page disposed) 수정 의도는 옳음.
- 단, 테스트 실행 중 발생하는 5xx/서버 다운도 동일하게 silently abort. 실제 API 실패는 UI assertion 에서 최종 잡히므로 테스트는 실패하지만 route 레이어에서 흔적이 없어 디버그 가시성 저하.
- **권장**: `page.isClosed()` 체크로 teardown 시점만 삼키고, 테스트 중 오류는 `throw` 유지.
  ```ts
  } catch (err) {
    if (page.isClosed()) { await route.abort().catch(() => {}); return; }
    await route.abort();
    throw err;
  }
  ```
- PR 에 인라인 코멘트 첨부(url-proxy.ts:28, cd-seed.ts:57).

### A-3 서버 재사용 — **변경 필요**
- `reuseExistingServer: !process.env.CI` → `true` 고정으로 CI 에서도 재사용 허용.
- iMac 러너가 여러 PR 동시 처리 시 PR-A 의 `e2e-cd-pos` 잡 서버(다른 커밋 dist/)를 PR-B 의 `playwright` 잡이 재사용 가능 → 초록 CI 가 잘못된 보증 발행.
- 대안 1 (최소 변경): playwright 잡에 `PW_PORT: 4322` env 추가, `reuseExistingServer: !process.env.CI` 복원.
- 대안 2: ci.yml `concurrency` 그룹으로 e2e-cd-pos · playwright 잡 직렬화.
- PR 에 인라인 코멘트 첨부(playwright.config.ts:29).

### A-4 CI
| 잡 | 결과 |
|----|------|
| playwright | ✓ 7m15s |
| unit-tests | ✓ |
| flow-tests | ✓ |
| assertions | ✓ |
| lint | ✓ |
| e2e · case 1 | ✗ — `case1c-existing-customer.spec.ts:153` `earned-panel` timeout 1건 |

case1 실패는 이 PR 의 3개 변경 파일과 직접 연관 없음. #346(case1c 갱신)이 master 에 머지된 뒤 rebase 가 안 된 상태로 판단 → rebase 후 재실행 필요.

---

## relay #192 — fix(runner): untracked stash→pop 무한 루프 수정 · quarantine 이동으로 교체

### B-1 범위 ✓
`.gitignore` + `hub-runner-v8.8.mjs` 2개만. `queue/` · `ledger/` · `sim/` 없음.

### B-2 안전성 ✓

| 항목 | 결과 |
|------|------|
| quarantine 이동(`mv`) — 삭제 아님 | ✓ |
| 이동 실패 시 `log` 로만 기록 · 계속 진행 | ✓ |
| worktree 파일 오이동 없음 (REPO_ROOT 외부) | ✓ |
| 리포트 파일 오이동 없음 (`~/.hub-runner/reports/` 외부) | ✓ |
| claim 파일 보호 (`RUNNER_SCOPE_PREFIXES`) | ✓ |
| tracked dirty → `allUntracked=false` → quarantine 경로 건너뜀 | ✓ |
| 에스컬레이션 스팸 없음 (`lastBlockedEscalated` 플래그) | ✓ |
| 오래된 `claim_push_alert` 해제 (`clearClaimPushAlertIfResolved`) | ✓ |

### B-3 실행 ✓
PR 브랜치(`origin/fix/m1-1206-c-runner-untracked`)를 worktree(`~/projects/curiocity-relay-wts/R0-1206-J`)에서 실행:

```
[selftest-m1206c-untracked-quarantine] OK · untracked 2건 quarantine 이동 → pull 성공 · 파일 보존 확인
[selftest-bug5-untracked-pull] OK · untracked-only quarantine 이동 코드 확인 (M1-1206-C)
[selftest-bug6-done-claim-recovery] OK · done claim 복구 구현 확인
[selftest-bug7-relay-report-early-recover] OK · relay-report 조기 착지 구현 확인
```
신규 selftest 통과 · 기존 selftest 4건 회귀 없음.

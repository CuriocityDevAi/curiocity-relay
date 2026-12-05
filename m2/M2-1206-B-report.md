fork #344 · 3파일만 ✓ · #343 닫음 ✓ · M2-1203-A 커밋 위치 master(PR #334 · #340)

## 작업 요약

### 새 PR
- **PR #344**: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/344
- 브랜치: `fix/m2-1206-b-artifact-retention` ← `origin/master` (52f21c8)
- 변경 파일 3개만:

| 파일 | 변경 |
|------|------|
| `.github/workflows/e2e-cd-pos.yml` | `if: always()` → `if: failure()` / `retention-days: 7` → `3` |
| `.github/workflows/ci.yml` | playwright screenshots `retention-days: 7` → `3` |
| `e2e/cd-pos/playwright.config.ts` | `trace: "on"` → `"retain-on-failure"` / `screenshot: "on"` → `"only-on-failure"` |

### PR #343 처리
- 코멘트: "범위 섞임·충돌 → #344 로 대체" 추가
- 상태: closed (브랜치 삭제 안 함)

### M2-1203-A 커밋 위치

| SHA | 위치 | 경로 |
|-----|------|------|
| 2a1d532 | master | PR #334 (fix(receipt): M2-1203-A — ReceiptCard + ESC/POS 번호 2개만) |
| 2cf6600 | master | PR #340 (fix(test): M2-1203-I — m3-1105-d receipt-no → queue-num, M2-1203-A 반영) |
| 7ffcd52 | #343 브랜치만 | fix/m2-1205-d-artifact-retention (master 에 없는 별도 커밋) |

> M2-1203-A 핵심 변경(ReceiptCard + ESC/POS)은 PR #334 를 통해 master 에 이미 착지.
> #343 브랜치의 7ffcd52 는 같은 목적의 별도 커밋 — 처리 불필요(태스크 범위 외).

### CI 결과 (PR #344 · 작성 시점 진행 중)

```
actionlint   pass   27s
route        pass   31s
heavy-cloud  skipping
assertions   pending
flow-tests   pending
unit-tests   pending
e2e · case 1 pending
```

e2e-cd-pos 워크플로 · CI 워크플로 모두 self-hosted(iMac 러너) 대기 중.
성공 런 artifact 수: 아직 완료 런 없음 — 완료 후 GitHub API 로 확인 필요(미검증).

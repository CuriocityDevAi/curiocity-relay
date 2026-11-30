v8.7 Bug1~4 완료 · untracked 우회 완료 · selftest 5a/5b

## 완료 목록

| 항목 | 내용 | 결과 |
|------|------|------|
| Bug 1 | `cwd` → `cfg.cwd` (4276·4326·4374 → v8.7 행 기준 3곳) | 완료 |
| Bug 2 | recovery 루프 60min 미달이라도 `isIsolatedReportStable` 시 조기 수거 | 완료 |
| Bug 3 | dispatch 직전 `findStartedClaim(hub)` 조회 — relay started 있으면 보류 | 완료 |
| Bug 4 | shell-pane recovery 경로에서 relay 리포트 존재 시 blocked → done | 완료 |
| Bug 5 | untracked-only 파일 → `git stash -u` autostash → merge → pop (삭제 없음) | 완료 |
| selftest | Bug 1~5 각각 `--selftest-bug1-cwd-fix` ~ `--selftest-bug5-untracked-pull` 5건 OK | 완료 |
| install.sh | TARGET → v8.7, FALLBACK → v8.6 | 완료 |

## 변경 파일

- `scripts/hub-runner-v8.7.mjs` (신규, v8.6 기반 + 위 수정)
- `scripts/hub-runner-install.sh` (TARGET/FALLBACK 버전 업)

## selftest 결과

```
[selftest-bug1-cwd-fix] OK · tryAppendKnowledgeMemo 3건 모두 cfg.cwd 사용
[selftest-bug2-early-collect] OK · 60min 미달 조기 수거 코드 확인
[selftest-bug3-dispatch-guard] OK · relay started claim dispatch 보류 코드 확인
[selftest-bug4-shell-report-done] OK · shell-pane 리포트 존재 시 done 분기 확인
[selftest-bug5-untracked-pull] OK · untracked-only autostash pull 코드 확인
[selftest-pane-busy-stable] OK
[selftest-preamble-worktree-push] OK
[selftest-merge-fail3] OK
[selftest-report-path-off] OK
```

## push 커밋

relay main: `81e76dc93` feat(runner): v8.7 — 자기 업데이트 뒤 태스크 소실 방지 Bug 1~4 + untracked 우회 Bug 5 (M3-1130-AA)

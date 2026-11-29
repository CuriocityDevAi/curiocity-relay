# M2-1129-L 리포트 — relay#89 충돌 해소

PR #89 (`feat/M2-1129-H-claim-push-recover`) mergeable=**MERGEABLE** · mergeStateStatus=**CLEAN**

```json
{"mergeStateStatus":"CLEAN","mergeable":"MERGEABLE"}
```

---

## 충돌 파일 표

| 파일 | 충돌 종류 | 발생 커밋 | 해소 방법 | 이유 |
|------|---------|---------|---------|------|
| `status/ci/2026-11-29.jsonl` | content (양쪽 append) | da626d24f (claim m0) | `--theirs` (origin/main) | main이 branch의 16줄을 완전히 포함(superset). branch의 모든 job_id가 main에 이미 존재 |
| `status/claims/M2-1129-H.json` | add/add | 379c0f8d1 (claim m2) | `--theirs` (origin/main) | main은 `state=done`(완료), branch는 `state=started`. 최종 상태를 보존 |
| `status/pipeline/M2-1129-H.jsonl` | add/add | 379c0f8d1 (claim m2) | `--theirs` (origin/main) | main이 5줄(queued·started·report·artifact·done), branch는 2줄(queued·started). main이 superset |
| `status/claims/M3-1129-J.json` | add/add | a04485723 (claim m3) | `--theirs` (origin/main) | 위와 동일 — main `state=done` |
| `status/pipeline/M3-1129-J.jsonl` | add/add | a04485723 (claim m3) | `--theirs` (origin/main) | main이 superset (5줄 vs 2줄) |

**코드 파일 충돌 없음**: `scripts/claim.mjs`, `scripts/hub-runner-v8.3.mjs`, `scripts/test/claim-push-recover.test.mjs` — 세 파일 모두 fork 이후 origin/main 미변경 → 자동 rebase 완료.

---

## REQ 2 — 로직 변경 없음 확인

`scripts/claim.mjs` diff (origin/main..HEAD): `rebaseRecover` 함수 2곳 존재 확인 (정의 + 호출). 이하 코드 줄 변경 없음.

```bash
$ git diff origin/main..HEAD -- scripts/claim.mjs | grep "^+" | grep -c "rebaseRecover"
2
```

충돌 해소 중 로직 줄 변경 없음 — 모든 충돌 파일은 status/ 하위(claim 추적 파일)이며 scripts/는 자동 rebase.

---

## REQ 3 — 테스트 실행 로그

### 기존 7/7 테스트

```
TAP version 13
# === claim-push-recover.test 완료 ===
ok 1 - claim push 정상 경로 — ahead=0 · 직접 push 성공           duration_ms: 1014
ok 2 - claim push 복구 — ahead 1 · behind 3 · untracked 파일 보존 duration_ms: 3466
ok 3 - claim push 3회 실패 → claim-push-failed.json + events/ 경보 duration_ms: 5683
ok 4 - ahead-3 (서로 다른 ID) · behind 8 — 세 커밋 모두 origin 도달 duration_ms: 4554
ok 5 - staged status/ci/*.jsonl — rebase 복구 후 보존              duration_ms: 3313
ok 6 - ahead-3 hubs.json 충돌 자동 해소 — 세 커밋 모두 origin 도달 duration_ms: 4085
ok 7 - hubs.json 외 충돌 → abort + exit 1 + 경보 (아무것도 삭제 안 됨) duration_ms: 1071

1..7
# tests 7  # pass 7  # fail 0
# duration_ms 23336
```

### R0-1129-X 재현 시나리오 (ahead=3 커밋 보존)

테스트 4번 `ahead-3 (서로 다른 ID) · behind 8 — 세 커밋 모두 origin 도달` (**ok 4**) 가 R0-1129-X REQ 1의 재현 시나리오와 동일:
- ahead=3 (M0-9999-X · M1-9999-Y · R0-9999-Z 각 hubs.json 포함)
- behind=8 · hubs.json 충돌
- 결과: 세 ID 모두 origin 도달 · exit 0

---

## REQ 4 — PR mergeable 확인

```bash
$ gh pr view 89 --json mergeable,mergeStateStatus
{"mergeStateStatus":"CLEAN","mergeable":"MERGEABLE"}
```

force-push (rebase) 후 약 8초 뒤 GitHub가 재계산 → CLEAN/MERGEABLE 확인.

---

## 기술 선택지 · 채택 · 이유

| 항목 | 선택지 | 채택 | 이유 |
|------|-------|------|------|
| 충돌 해소 방식 | rebase vs merge commit | **rebase** | 선형 히스토리, PR diff 명확. claim 커밋 충돌이 3건이지만 모두 동일 패턴(--theirs) |
| status 파일 해소 방향 | ours(branch) vs theirs(main) | **theirs(main)** | main이 모든 경우 superset(ci), 또는 최종 상태(claims done). branch의 "started" 항목은 main pipeline JSONL에 이미 포함 |

---

## 작업 경로

worktree: `/Users/kyu.lee/projects/curiocity-relay-wts/M2-1129-H`
브랜치: `feat/M2-1129-H-claim-push-recover`
HEAD after push: `78a829228`

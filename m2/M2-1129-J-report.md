# M2-1129-J 리포트

판정: **DONE**

PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/89
커밋: `c56becf6f` (feat/M2-1129-H-claim-push-recover)

---

## R0 지적별 반영 표

| 항목 | R0 지적 | 반영 |
|------|---------|------|
| REQ 1 (blocking) | `--hard reset` 이 ahead 커밋 삭제 | `recoverAndRecommit` 제거 → `rebaseRecover` 교체. stash → rebase origin/main → stash pop. ahead 커밋 전부 보존. |
| REQ 2 (비blocking) | hubs.json 근본 원인 / PR 본문 권고 | claim commit 에서 hubs.json 제거 (hot-file 충돌 차단). PR 본문에 기술 선택 3줄 추가. |
| REQ 3 (OK · 미검증) | 경보 경로 ci-watch 화면 노출 미검증 | 코드 변경 없음(기존 경보 로직 유지). 미검증 명시. |
| REQ 4 (OK) | v8.3.8 보존 요소 | 변경 없음. |
| REQ 5 | merge=ours 임시 조치 권고 | PR 본문에 "머지 후 `.git/info/attributes` 의 `merge=ours` 삭제 권장" 한 줄 추가. 새 코드는 rebase 경로에서 코드로 해소하므로 merge driver 불필요. |

---

## 수정 내용

### `scripts/claim.mjs`

1. **hubs.json commit 제외**: `git add status/claims/${id}.json` 만 (hubs.json 제거)
2. **recoverAndRecommit 교체 → rebaseRecover**:
   - `git stash push -m 'claim-recover-stash'` — staged ci/*.jsonl 보존 (dirty index 클린)
   - `git rebase origin/main` → conflict loop
     - hubs.json 만 충돌: rebuild + `git add status/hubs.json` + `git rebase --continue`
     - 그 외 충돌: `git rebase --abort` + `{ ok: false }` 반환 (삭제 없음)
   - `git stash pop` (finally — 성공·실패 무관)
3. **retry loop 갱신**: `recoverAndRecommit()` → `rebaseRecover()` + 반환값 체크

### `scripts/test/claim-push-recover.test.mjs`

테스트 4개 추가 (기존 3개 → 7개):
- **테스트 4**: ahead-3 (M0/M1/R0 서로 다른 ID) · behind 8 → 세 커밋 모두 origin 도달
- **테스트 5**: staged `status/ci/*.jsonl` → 복구 후 파일 존재
- **테스트 6**: ahead-3 각 커밋에 hubs.json 포함 → 충돌 자동 해소 · 세 커밋 도달
- **테스트 7**: SHARED.json 양쪽 수정 (non-hubs 충돌) → abort · exit 1 · 경보 · 삭제 없음

---

## 테스트 로그 (빨강→초록)

**이전 (3/3)**:
```
ok 1 - claim push 정상 경로 — ahead=0 · 직접 push 성공
ok 2 - claim push 복구 — ahead 1 · behind 3 · untracked 파일 보존
ok 3 - claim push 3회 실패 → claim-push-failed.json + events/ 경보 생성
# tests 3 / pass 3 / fail 0
```

**이후 (7/7)**:
```
ok 1 - claim push 정상 경로 — ahead=0 · 직접 push 성공
ok 2 - claim push 복구 — ahead 1 · behind 3 · untracked 파일 보존
ok 3 - claim push 3회 실패 → claim-push-failed.json + events/ 경보 생성
ok 4 - ahead-3 (서로 다른 ID) · behind 8 — 세 커밋 모두 origin 도달
ok 5 - staged status/ci/*.jsonl — rebase 복구 후 보존
ok 6 - ahead-3 hubs.json 충돌 자동 해소 — 세 커밋 모두 origin 도달
ok 7 - hubs.json 외 충돌 → abort + exit 1 + 경보 (아무것도 삭제 안 됨)
# tests 7 / pass 7 / fail 0 / duration_ms 21803
```

전체 601개 테스트: 598 pass · 3 fail (기존 ci-watch 렌더링 테스트 — 내 변경과 무관).

---

## merge=ours 권고

PR 본문에 명시: **머지 후 맥북 `~/projects/curiocity-relay/.git/info/attributes` 의 `status/hubs.json merge=ours` 한 줄 삭제 권장.** 새 코드는 rebase 경로에서 hubs.json 충돌을 코드로 해소 (`rebuild → git add → rebase --continue`) 하므로 merge driver 가 개입할 필요 없음. 삭제하지 않아도 동작은 무해하나 오해 소지.

---

## 미검증 명시

- ci-watch 화면이 `claim_push_alert` 필드를 표시하는지: ci-watch 코드 변경 없음 → 미검증 (R0 REQ 3 비blocking 지적과 동일).

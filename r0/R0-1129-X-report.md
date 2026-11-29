# R0-1129-X 리포트 — relay#89 (M2-1129-J · 러너 v8.3.9) 재리뷰

판정: **APPROVE**

PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/89 (c56becf6f)

---

## REQ 1 — R0-1129-R 재현 스크립트 재실행 ✅

ahead=3 (M0-9999-X · M1-9999-Y · R0-9999-Z, 각 커밋에 hubs.json 포함) · behind=8 · hubs.json 충돌:

```
[claim] committed
[claim] push 거절 (attempt 1/3) · rebase 복구
[claim] rebase 완료 (attempt 1)
[claim] pushed (attempt 2)
EXIT CODE: 0

ORIGIN OK: M0-9999-X  (working tree 도 보존)
ORIGIN OK: M1-9999-Y  (working tree 도 보존)
ORIGIN OK: R0-9999-Z  (working tree 도 보존)
ORIGIN OK: M2-9999-W  (새 claim)
```

기존 테스트 7/7 pass (duration 22220ms) 직접 실행.

로그: `r0/evidence/R0-1129-X/req1-replay.log` · `r0/evidence/R0-1129-X/test-run.log`

---

## REQ 2 — rebaseRecover 위험 지점 결과표

| 지점 | 시나리오 | 결과 |
|------|---------|------|
| ① stash push/pop — staged ci/*.jsonl 보존 | origin 3개 ahead + staged 2026-11-29.jsonl → rebase 복구 | exit 0 · 파일 존재 · 내용 보존 ✅ |
| ② non-hubs 충돌 → abort + exit 1 + 경보 + 삭제 없음 | SHARED.json 양쪽 수정 · untracked evidence 폴더 | exit 1 · SHARED.json 삭제 안 됨 · untracked 보존 · claim-push-failed.json 생성 · .git/rebase-merge GONE ✅ |
| ③ .git/rebase-merge 잔존 — 케이스 A (정상) | 실제 충돌 rebase-merge + 프로세스 재시작 | `git rebase --abort` ABORT OK · GONE → 다음 실행 정상 ✅ |
| ③ .git/rebase-merge 잔존 — 케이스 B (극단) | kill 중간(sub-ms) partial rebase-merge 생성 | abort exit 1 (warning) → rebase "already in progress" → conflicts=[] → ok:false → exit 1 + 경보. 삭제·silent success 없음. 사람이 `rm -rf .git/rebase-merge` 로 복구. 발생 가능성 극히 낮음. ⚠ 비blocking |
| ④ 동시 두 claim (같은 tick) | M2-9999-P1 · M2-9999-P2 동시 spawnSync | 두 ID 모두 origin 도달 · repo 손상 없음 ✅ |

로그: `r0/evidence/R0-1129-X/risk-tests.log`

### ③ 극단 케이스 상세

`rebaseRecover()` 첫 줄 `git rebase --abort` 는 완전한 rebase-merge 디렉토리(실제 충돌 케이스)에서 정상 작동.
kill 중간 partial 케이스: abort 실패(swallowed) → 이후 `git rebase origin/main` "already in progress" fatal → `catch` 블록 `conflicted.length === 0` → `ok:false` → exit 1 + 경보. **삭제·silent success 없음.**
미티게이션 미적용(현 코드에 `rm -rf .git/rebase-merge` fallback 없음). 비blocking이나 후속 태스크로 추가 가능.

---

## REQ 3 — hubs.json 갱신 주체 · ci-watch 영향 ✅

claim commit 에서 hubs.json 제거 후 갱신 경로:
- **fast path**: `build-hubs.mjs` 로컬 실행 → 로컬만 갱신 (commit 미포함)
- **rebase 충돌 해소**: rebuild + `git add status/hubs.json` → rebase continue 커밋에 포함
- **chore(status): auto** (K1-0915-D): 주기적 rebuild + origin push

**ci-watch 화면 영향 없음**: `allJson.hubs` 는 `runner-status` 브랜치의 `all.json`(러너 heartbeat 소스)에서 읽음. `status/hubs.json`(main 브랜치)에 의존하지 않음.
코드 경로: `scripts/ci-watch.mjs:567 readAllJson()` → `~/.hub-runner/status-wt/all.json`.

---

## REQ 4 — 브랜치 명시 ✅

```js
git(['fetch', 'origin', 'main']);   // 명시
git(['rebase', 'origin/main']);     // 명시
// git pull 없음
```

인자 없는 `git pull` 없음 → "Cannot rebase onto multiple branches" 오류 없음.

---

## REQ 5 — v8.3.8 보존 요소 · 테스트 완화 · merge=ours ✅

- `RUNNER_VERSION = 'v8.3.9'` 확인
- v8.3.8 기능(로그인 만료 감지 · busy 보호 · 60분 상한 · 착지 판정 · self-update busy 보류) 미변경
- 테스트 기준 완화 없음 (기존 3개 유지 + 4개 신규 = 7/7 pass)
- `.git/info/attributes merge=ours`: PR 본문에 "머지 후 삭제 권장" 명시 ✅
  새 rebase 경로에서 merge driver 개입 없음 → 남겨도 무해하나 삭제 권고 유지.

---

## 미검증 명시

- ci-watch `claim_push_alert` 필드 화면 노출: ci-watch 코드 변경 없음 → 미검증. 비blocking (R0-1129-R 과 동일).

---

## 돌려본 로그 경로

- `r0/evidence/R0-1129-X/test-run.log` — `node --test scripts/test/claim-push-recover.test.mjs` 7/7 pass
- `r0/evidence/R0-1129-X/req1-replay.log` — R0-1129-R 재현 스크립트 (ahead=3 · behind=8 · hubs.json 충돌) 결과
- `r0/evidence/R0-1129-X/risk-tests.log` — rebaseRecover 위험 지점 4개 검증

## PR 코멘트

https://github.com/CuriocityDevAi/curiocity-relay/pull/89 — COMMENT 로 제출 (동일 계정 APPROVE API 불가)

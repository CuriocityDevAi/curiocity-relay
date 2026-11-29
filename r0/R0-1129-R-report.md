# R0-1129-R 리포트 — relay#89 (M2-1129-H · 러너 v8.3.9) 리뷰

판정: **CHANGES**

---

## 판정 근거

### REQ 1 — `--hard` reset 이 ahead 커밋 삭제 · ahead 3 테스트 없음 → CHANGES

`recoverAndRecommit()` 의 `git reset --hard origin/main` 은 current claim 외 모든 ahead 커밋의 tracked 파일을 삭제한다.

**재현 (리뷰어 inline 스크립트)**  
ahead 3 (서로 다른 ID: M0-9999-X · M1-9999-Y · R0-9999-Z) · cloneA 8커밋 push 후 claim.mjs M2-9999-W 실행:

```
cloneB ahead=3 (stale tracking; 실제 origin 8 앞)
exit=0

ORIGIN MISSING: M0-9999-X.json  ← working tree 도 DELETED
ORIGIN MISSING: M1-9999-Y.json  ← working tree 도 DELETED
ORIGIN MISSING: R0-9999-Z.json  ← working tree 도 DELETED
ORIGIN HAS: M2-9999-W.json  ✓ (current claim 만 살아남음)
```

로그: `r0/evidence/R0-1129-R/ahead3-evidence.log`

테스트 2는 "ahead 1 · behind 3" 이지만, cloneB 의 ahead 커밋과 `runClaim` 대상이 같은 ID(M2-9999-B). 사실상 "현재 claim 1개만 복구" 검증이다.  
REQ 가 명시 요청한 "ahead 3 · 세 커밋이 모두 origin 도달" 케이스 없음. 현 코드 구조에서 세 커밋 보존 불가.

**리포트 유실 위험**: report 커밋이 ahead 파일에 포함된 상태에서 `--hard` 가 실행되면 working tree 에서 파일이 삭제됨. worktree 복사본이 존재하면 runner 의 착지 판정이 재push 를 시도하지만, 메인 clone 경로 삭제 후 재커밋 여부는 runner 착지 판정 로직에 의존하며 보장되지 않는다.

**필요한 조치 (택일)**  
A. 테스트 추가: ahead 3 (서로 다른 ID) → current claim 만 origin 도달, 나머지 삭제 명시 assert + PR 본문 "다른 ahead 커밋은 복구 불가" 한 줄.  
B. stash 기반 보존: `--hard` 전 `git stash --include-untracked` → reset → pop 으로 tracked 파일 삭제 차단.

---

## 나머지 항목

### REQ 2 · 근본 원인 (후속 권고 · 비blocking)

`status/hubs.json` 동시 재생성 문제는 남아 있다. 재시도 루프가 가려줄 뿐.  
PR 본문에 "claim 커밋에서 hubs.json 제외 · heartbeat 경로 단일 작성자로 위임" 한 줄 추가 권장. 비blocking.

### REQ 3 · 경보 경로 (OK · 일부 미검증)

`~/.hub-runner/claim-push-failed.json` → `all.json.claim_push_alert` 코드 확인 완료.  
ci-watch 가 `claim_push_alert` 를 화면에 표시하는지: ci-watch 코드 변경 없음 → 미검증. 비blocking.

### REQ 4 · v8.3.8 보존 요소 (OK)

로그인 만료 감지 · 바쁜 세션 보호 · 60분 상한 · 착지 판정 · self-update busy 보류 — 모두 미변경 확인.  
테스트 기준 완화 없음.  
실행 로그: `r0/evidence/R0-1129-R/test-run.log` — 3/3 pass 직접 실행 확인.

```
ok 1 - claim push 정상 경로 — ahead=0 · 직접 push 성공
ok 2 - claim push 복구 — ahead 1 · behind 3 · untracked 파일 보존
ok 3 - claim push 3회 실패 → claim-push-failed.json + events/ 경보 생성
# tests 3 / pass 3 / fail 0 / duration_ms 9628
```

### REQ 5 · merge=ours 임시 조치 (OK)

새 코드(fetch+reset 경로)는 merge 연산 없음 → merge=ours 개입 없음. 공존 무해.  
머지 후 `.git/info/attributes` 의 `status/hubs.json merge=ours` + `merge.ours.driver true` 삭제 권고.

---

## 돌려본 로그 경로

- `r0/evidence/R0-1129-R/test-run.log` — `node --test scripts/test/claim-push-recover.test.mjs` 3/3 pass
- `r0/evidence/R0-1129-R/ahead3-evidence.log` — ahead 3 재현 스크립트 결과

## PR 코멘트

https://github.com/CuriocityDevAi/curiocity-relay/pull/89 — COMMENT 로 제출 (동일 계정으로 REQUEST_CHANGES 불가)

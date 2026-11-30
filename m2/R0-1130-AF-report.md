fork#331 APPROVE · fork#329 close 권장 · e2e 건1 빨간 건2 빨간 건3 빨간

## 수행 내역

### 건 1 — fork#331 diff 체크

| 항목 | 결과 |
|---|---|
| `$HOME/ci-mirror/storeport` 만 건드리는지 | ✓ rsync 대상 = `$cand`, sha 파일도 `dirname "$cand"` 아래만 |
| sha 파일 40자 기록 | ✓ `git rev-parse HEAD` → `printf '%s'` newline 없이 기록 |
| dist 보존 후 fork#328 staleness 재빌드 | ✓ `--exclude 'dist'` 보존, 소스 갱신 → fork#328 감지 → 재빌드 |
| MBP 러너 안전 | ✓ 동일 로직, FORK_TOKEN 분기 동일 |
| 동시 실행 lock | ⚠️ lock 없음. iMac concurrency 그룹으로 동시 실행 차단 → 허용 범위 |
| 실패 시 fail-fast | ✓ `set -e` — clone/rsync 실패 → step 실패 |

### 건 2 — fork#329 대체 여부

#329(`ci/M2-1130-Z-mirror-sha-guard`)는 SHA 불일치 → exit 1 fail-fast 방식.  
#331 self-sync 아키텍처로 완전 대체 → **close 권장** 코멘트 작성 완료 (fork#329#issuecomment-7283909053).

### 건 3 — CI 확인

- run **46454139219** (pull_request trigger, completed)
  - 로그: `미러 SHA = main HEAD 7a4e12b23e57ef5f9346935b780addaadf5b529d` ✓
  - 건1(case1) 빨간 · 건2(case1b) 빨간 · 건3(case1c) 빨간
  - 실패 원인: CD 키패드 element not visible — #331 변경(CI 파일만)과 무관한 사전 존재 실패
- run **46454183877** (workflow_dispatch, in_progress at "Start test env" 시점 리포트 작성)

### PR 코멘트

- fork#331 COMMENT(동계정) 작성 — APPROVE 판정, close #329 권장 포함

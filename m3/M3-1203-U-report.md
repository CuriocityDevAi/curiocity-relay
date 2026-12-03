PR #171 · 원인 autoRecoverDivergence가 done commit을 reset --hard로 소실 후 findStartedClaim이 로컬 started 파일 반환 → dispatch 보류 28~35분 · 수정 ✓ · preflight ✓

## 타임라인 재구성 (M0-1203-U 대표)

| 시각 (KST) | 이벤트 |
|---|---|
| 20:11:47 | pane-exit-final exited=true (허브 정상 종료) |
| 20:12:11 | collectIsolatedReport → done claim 커밋 3898b4002 (로컬 HEAD 전진) |
| 20:12:15 | [claim] pushed → "Everything up-to-date" (실제 no-op) |
| 20:12:16 | autoRecoverDivergence → git reset --hard origin/main (d0cce7385) |
| 20:12:16 | 로컬 M0-1203-U.json = {state: 'started'} (done 커밋 소실) |
| 20:12:16~ | findStartedClaim → "dispatch 보류" 반복 |
| 20:40:xx | 오케 수동 마감 (약 28분 묵살) |

## 원인 특정

**경로 1 (주원인)**: `autoRecoverDivergence()` (hub-runner-v8.8.mjs:855–923)

```
ahead 커밋 목록 순회 시 "claim 이 origin/main 에 없으면 재적용, 있으면 버림"
  → done claim 은 origin 에 {state:'started'} 로 존재 → 버려짐
```

done commit 이 reset --hard 로 사라진 뒤 `[claim] pushed` 는 no-op ("Everything up-to-date"),
findStartedClaim 이 로컬 disk 의 started 파일을 읽어 "dispatch 보류"를 반환.

**경로 2 (증폭)**: `recoverStuckStartedClaims()` (hub-runner-v8.8.mjs:3221–3366)

```
elapsedMs < run_timeout_ms(60min) → 아무 조치 없이 continue
pane=shell + relay-report 존재 케이스 미처리
N분 에스컬레이션 없음 → 30분 무작동
```

## 수정

### Fix 1 — autoRecoverDivergence terminal-state 보존 (line 882–910)

ahead commit 중 terminal-state(done/blocked/cancelled/question/ci-wait) claim 이고
origin/main 에는 non-terminal 로 존재하면 → claimsToReapply 에 추가, reset 후 재적용.

```javascript
const TERMINAL_STATES = new Set(['done', 'blocked', 'cancelled', 'question', 'ci-wait']);
// ...
if (TERMINAL_STATES.has(aheadClaim.state)) {
  const originClaim = ...;
  if (!originClaim || !TERMINAL_STATES.has(originClaim.state)) {
    claimsToReapply.push({ file: f, content, id });
  }
}
```

### Fix 2 — recoverStuckStartedClaims 조기 착지·에스컬레이션 (line 3270–3326)

- relay-report 존재 (hasReport || existsSync) → 즉시 done claim
- pane=shell + 리포트 없음 + 5분 경과 → blocked 에스컬레이션 (다음 큐 진행)

## RUNNER_VERSION

v8.8.1 → v8.8.2

## 셀프테스트 / preflight

```
--selftest-bug6-done-claim-recovery          OK
--selftest-bug7-relay-report-early-recover   OK
--selftest-selfupdate-preflight              OK (23 selftests PASS)
```

## PR

https://github.com/CuriocityDevAi/curiocity-relay/pull/171

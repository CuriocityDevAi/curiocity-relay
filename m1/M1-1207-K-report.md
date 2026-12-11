M1-1207-K · PR #220 · 원인: `findStartedClaim` 가 허브별 최신 1건만 돌려서 orphan 누적 + timeout 분기가 리포트 유무 무시 · 재현 ✓ · 수거→done 보장 ✓ · 잔존 자동 정리 ✓ · 심링크 기동 ✓ · 테스트 7/7

# M1-1207-K · 리포트는 수거됐는데 claim 이 "started" 로 남는 버그

## 결론

- **PR**: https://github.com/CuriocityDevAi/curiocity-relay/pull/220 (`fix/runner-claim-done` · 51ac456c2)
- **버전**: `v8.11.4 → v8.11.5`
- **상태**: main push 금지 지침 유지. PR 열림만.

## 원인 (한 줄 → 자세히)

### 한 줄
`findStartedClaim(hub)` 가 허브별 **최신 1건**만 돌려줘서 orphan 이 여러 개 쌓이면 뒤쪽이 덮인다 · `result.timedOut` 분기가 리포트 유무 확인 없이 무조건 `blocked` · `MAX_CLAIM_RETRIES` 소진 시 경보 부재.

### 상세
오늘(2026-12-07) M0-1207-R · M2-1207-K · M3-1207-K · R0-1207-W 4건이 리포트까지 수거됐는데 claim 은 `started`. R0-1207-AC 판단은 "drainClaimQueue 또는 push 실패 재시도 추정" 이었고, 코드를 훑어보니:

1. `recoverStuckStartedClaims` 루트 `findStartedClaim(hub)` 은 각 허브별 가장 최신 `started` 1건만 반환 (3591-3608 줄). orphan 이 둘 이상이면 오래된 쪽은 영원히 안 돈다.
2. `cmux-split` 분기에서 `result.timedOut` 이면 report-present 확인 없이 바로 `enqueueClaim({state:'blocked'})` (기존 5030-5040).
3. `runClaim` 의 재시도 소진 지점(기존 1830)이 그냥 log 1 줄로 끝나 사람이 모른다.

## 재현 (✓)

임시 디렉토리에 `status/claims/` 를 만들고 M0-1207-R/M2-1207-K/M3-1207-K/R0-1207-W 4건을 `started` 로 심은 뒤 `scanOrphanStartedClaims` 호출 → 리포트 존재 심은 쪽(M0/M2) 만 `done`, 나머지는 `blocked(orphan)`. `scripts/test/hub-runner-orphan-claim-recovery.test.mjs:30-62`.

7개 서브테스트:
1. 오늘 4건 그대로 재현 → done 2 · blocked 2
2. done/blocked/cancelled/question/issued 는 무시
3. `minAgeMs` 미만 fresh started 는 보호
4. claimsDir 없음 → `[]`
5. 손상 JSON 조용히 스킵
6. hasReport 예외 → blocked (안전 쪽)
7. hasReport 미주입 → TypeError

## 수정 (✓)

1. **`scripts/lib/orphan-claim-recovery.mjs` 신규** — 순수함수 `scanOrphanStartedClaims({claimsDir, hasReport, minAgeMs, nowMs})` 가 결정만 반환 (`{id, hub, action:'done'|'blocked', reason, atMs, elapsedMinutes}[]`). 호출자가 `enqueueClaim`.
2. **러너 시작 때 `recoverOrphanStartedClaimsAtStart()` 호출** (`hub-runner-v8.11.mjs:3866`) · `loop()` 의 `loadPendingClaimRetries` 뒤 tick 루프 전에. newest 먼저 · 기동당 **20건 상한** (`ORPHAN_RECOVER_MAX_PER_BOOT`) 으로 역사적 축적분(선반 스캔에서 ~80건 발견) 급작스런 대량 push 방지. `DRY_RUN` 때는 스캔만.
3. **cmux-split timeout 경로 report-present 가드** (`hub-runner-v8.11.mjs:5048-5064`) — `hasReportAnyPath(hub,id) && isCollectedReportFinal(hub,id)` 이면 `blocked` 대신 `done` enqueue + `markSplit('done')`.
4. **재시도 소진 경보** (`writeClaimExhaustedAlert` · 1724-1740) — `status/alerts/claim-push-exhausted.jsonl` 에 `{at, runner, id, state, retries, note}` 1줄 append + `git add` (heartbeat 묶음 push).
5. **버전 `v8.11.5`** (`RUNNER_VERSION` · 325).

## 수거→done 보장 (✓)

- 사전: `collectIsolatedReport` 성공 → 리포트 origin/main 반영.
- 보장 1: `enqueueClaim(done)` 실패 시 `MAX_CLAIM_RETRIES=4` 지수 백오프 재시도 (기존 로직 유지).
- 보장 2: 재시도 소진 시 `claim-push-exhausted.jsonl` 1줄 경보로 사람이 수동 복구 판단.
- 보장 3: 러너 재시작 시 orphan recovery 가 리포트 있는 started 를 모두 `done(recovered)` 로 집어넣음.
- 보장 4: cmux-split timeout 분기도 리포트 있으면 `done`.

허브 창이 아직 열려 있어도 (Kyu 확인 대기 등) 리포트가 있으면 다음 기동 때 자동 done.

## 잔존 자동 정리 (✓)

- 오늘 4건 중 이미 orke 수동 복구 완료 (`status/claims/M0-1207-R.json` state=done 등). 따라서 다음 기동 시 orphan 스캔은 historic orphan 만 발견.
- 테스트는 **같은 ID 집합** (M0-1207-R · M2-1207-K · M3-1207-K · R0-1207-W) 으로 orphan 결정 로직을 검증 — 다음 발생 시 자동으로 정리됨을 보장.
- 시뮬레이션(심링크 기동) 에서 `시작 시 orphan started 84건 발견` 로그 확인 (M1-1105-AE 등 오래된 orphan).

## 심링크 기동 (✓)

```
$ tmpdir=$(mktemp -d); ln -sf ...hub-runner-v8.11.mjs $tmpdir/hub-runner.mjs
$ HOME=$tmpdir/home node $tmpdir/hub-runner.mjs --selftest-report-path-off
[selftest-report-path-off] OK · flag off → false · 기본 on · ${ABS_PATH} 치환 정상
exit=0
```

## 테스트 (7/7)

```
$ node --test scripts/test/hub-runner-orphan-claim-recovery.test.mjs
# tests 7 pass 7 fail 0 duration_ms 105
```

Regression 확인 (관련 5개 파일):

```
$ node --test scripts/test/hub-runner-orphan-claim-recovery.test.mjs \
               scripts/test/hub-runner-claim-retry.test.mjs \
               scripts/test/hub-runner-recovery.test.mjs \
               scripts/test/hub-runner-main-guard.test.mjs \
               scripts/test/claim-push-recover.test.mjs
# tests 40 pass 40 fail 0 duration_ms 24142
```

## 안전장치

- **`ORPHAN_RECOVER_MAX_PER_BOOT=20`** — 선반에 쌓인 ~80 orphan 을 단일 기동에서 몰아 push 하지 않음.
- **`minAgeMs=5min`** — fresh started 는 안 건드림 (restart 직후 in-flight 보호).
- **`DRY_RUN` guard** — 미리보기만 로그.
- **순수함수** — `scanOrphanStartedClaims` 는 I/O 결정만 반환, side-effect 없음.
- **기존 코드 비파괴** — `recoverStuckStartedClaims` 등 기존 복구 경로는 그대로.

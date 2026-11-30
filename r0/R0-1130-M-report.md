relay#93 수정 요청 2건 해소 2/2 · 추가 테스트 7건(수정 전 빨강 확인 4건) · 러너 테스트 88/88 · 보통 리포트 경로 동일 O

커밋: ebfff3f5a

## 수정 요청 1 — status/ci-wait/ staged 미정리 → next-tick blocked

**원인**: `ciWaitTick` 완료 분기에서 `status/ci-wait/<ID>.json` write+add가 `claim.mjs done` 호출 **후**에 실행됨.
파일이 staged 상태로 남고, `RUNNER_SCOPE_PREFIXES` 양쪽 모두에 `status/ci-wait/` 미포함 →
다음 tick `outOfScopeChanges()` 가 foreign 으로 감지 → `lastError = "blocked: 러너 폴더에 정리 안 된 파일"` 상주.

**수정 (A+B 병행)**:
- `scripts/lib/main-guard.mjs:39` RUNNER_SCOPE_PREFIXES에 `'status/ci-wait/'` 추가
- `scripts/hub-runner-v8.3.mjs:807` RUNNER_SCOPE_PREFIXES에 `'status/ci-wait/'` 추가
- `hub-runner-v8.3.mjs` side 파일 write+add를 `claim.mjs done` **전**으로 이동 → 같은 커밋에 번들링

**빨강 테스트**: `status/ci-wait/M1-1130-G.json`이 RUNNER_SCOPE_PREFIXES에 없어 inScope=false → 수정 후 inScope=true

## 수정 요청 2 — pane-busy 패턴 (5) `[✻✶*]` → `[✻✶]`

**원인**: `scripts/lib/pane-busy.mjs` BUSY_PATTERNS 패턴 (5) 의 `[✻✶*]` 중 `*` 가
`* Testing...` / `* Starting...` / `* Building...` 같은 markdown 불릿을 busy 로 오판.
주석 "✻·✶ 는 Claude TUI 전용 Unicode" 와도 불일치.

**수정**: `[✻✶*]` → `[✻✶]` (한 글자 삭제) + 오탐 방지 주석 추가

**빨강 테스트 3건**:
- `* Testing...` → idle=false (오탐) → 수정 후 idle=true
- `* Starting...` → idle=false (오탐) → 수정 후 idle=true
- `* Building...` → idle=false (오탐) → 수정 후 idle=true

**정상 사례 (수정 전후 모두 pass)**:
- `✻ Proofing…` → idle=false (busy)
- `✶ Testing…` → idle=false (busy)
- `- Testing...` → idle=true

## 테스트 실행 로그

### node --test scripts/test/ci-wait.test.mjs
```
# tests 24
# pass 24
# fail 0
# duration_ms 112.6ms
```
(수정 전: pass 20, fail 4 — 빨강 4건 확인 완료)

### 인접 러너 테스트
- hub-runner-landing.test.mjs + landing-v2.test.mjs + login-expiry.test.mjs + recovery.test.mjs → **36/36 pass**
- hub-runner-main-guard.test.mjs + claim-push-recover.test.mjs → **8/8 pass**
- hub-runner-stuck.test.mjs + hub-runner-version.test.mjs + hub-runner-pipeline-log.test.mjs + hub-runner-queue-update.test.mjs + runner-alerts.test.mjs → **20/20 pass**

인접 합계: **64/64 pass** (ci-wait 포함 총 88/88)

## CI-WAIT 없는 보통 리포트 경로 동일 여부

hub-runner-v8.3.mjs diff 2개소만 변경:
1. RUNNER_SCOPE_PREFIXES 선언 (line 807) — scope 추가만
2. `ciWaitTick` 내 완료 분기 — side 파일 write 순서 변경만

`tryCiWaitFromReport` → null → `enqueueClaim({state:'done'})` 분기 미수정.
보통 리포트 경로 **동일 O**.

## 변경 파일

- `scripts/lib/main-guard.mjs` — RUNNER_SCOPE_PREFIXES에 `status/ci-wait/` 추가
- `scripts/hub-runner-v8.3.mjs` — 동상 + side 파일 write 순서 변경
- `scripts/lib/pane-busy.mjs` — `[✻✶*]` → `[✻✶]` + 주석
- `scripts/test/ci-wait.test.mjs` — 수정 요청 1·2 테스트 7건 추가

worktree: /Users/kyu.lee/projects/curiocity-relay-wts/M1-1130-G
PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/93

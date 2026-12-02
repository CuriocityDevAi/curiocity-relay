#125 APPROVE · 필드 계약 일치 ✓ · b733e3b 문제 0 · 개발 DB 복사 실패(pg_dump RAILWAY_TCP_PROXY_PORT 미치환) · 포트 비움 ✓

## REQ 0 — 프로세스 정리
PID 70842(sim-try.sh test/sim-v0-preserve) 살아있음 → 종료. 포트 8093/8095 비워짐.

## REQ 1 — PR #125 리뷰

### asking_user 무개입 ✓
`evaluateAutoContinue` 에서 `kind === 'asking_user'` → `action: 'none'` 반환. pane 송신 없음.

### 2회 상한 ✓
`maxApiContinues = 2`. `continues >= maxApiContinues` 이면 즉시 `action: 'blocked'`. 3번째 감지 → blocked.
`idle_no_landing` 도 `maxIdleTexts = 1` → 2번째 감지 → blocked.

### blocked 전환 ✓
`decision.action === 'blocked'` → `enqueueClaim({ state: 'blocked', note: 'runner-v8.9.2 · api_error 반복 · 마지막 오류: <line>' })`.

### 필드 계약 일치 ✓

| 러너(PR #125) 발행 · 파일:줄 | ci-watch(b733e3b) 읽기 · 파일:줄 | 단위 |
|---|---|---|
| `stuck.kind` (hub-runner-v8.9.mjs:4238) | `h.stuck.kind` (pipeline-view.mjs:STUCK_KIND_LABEL) | enum 문자열 |
| `stuck.line` (hub-runner-v8.9.mjs:4239, ≤80자) | `h.stuck.line` (pipeline-view.mjs:_truncateReasonLine) | ≤80자 문자열 |
| `stuck.since` (hub-runner-v8.9.mjs:4240) | 미사용 — ci-watch 불필요 | ISO string |
| `stuck.actions` (hub-runner-v8.9.mjs:4241) | 미사용 | array |
| `stuck.resolved_at` (hub-runner-v8.9.mjs:4242) | `h.stuck.resolved_at` (pipeline-view.mjs:_toHHMM) | ISO string |
| `awake_s` (hub-runner-v8.9.mjs:4231) | `h.awake_s` (ci-watch-render.mjs:884) | 초(int) |
| `slept_s` (hub-runner-v8.9.mjs:4232) | `h.slept_s` (ci-watch-render.mjs:885) | 초(int) |
| `budget_s` (hub-runner-v8.9.mjs:4233) | `h.budget_s` (pipeline-view.mjs:extra) | 초(int) · 미사용(extra 저장만) |

### 결론
APPROVE. GitHub 자기 PR APPROVE 불가 → PR #125 코멘트로 처리 (https://github.com/CuriocityDevAi/curiocity-relay/pull/125#issuecomment-7349358787).

## REQ 2 — b733e3b 사후 리뷰

### 이유 표기 3종 ✓
- stuck 미해결 → `color: 'red'` · `"(API 오류: … · 깨어 N분)"` (formatHubStuckReason, pipeline-view.mjs)
- stuck 해결됨 → `color: 'yellow'` · `"(API 오류 → 이어감 HH:MM)"` (WIB UTC+7)
- stuck 없고 slept_s > 0 → `color: 'gray'` · `"(Mac 잠 N분 · 깨어 M분)"`

### "원인 정보 없음" 지어내지 않음 ✓
`hasMeta = stuck != null || awake_s != null || slept_s != null`. 셋 다 null 이고 `totalMin <= 60` → `return null` (표시 안함). 60분 초과 시에만 `"원인 정보 없음 · 러너 v8.9 필요"` 반환 — 추측 없음.

### CI 환경 실패 구분 ✓
`classifyMainCiFailure({ jobs })` → 모든 실패 job이 Checkout cancelled → `'env'`. 하나라도 테스트 실패 → `'code'`.
env → `severity='yellow'` · "환경 실패 · 재실행 필요" (ci-watch.mjs:765)
code → `severity='red'` · "다음 PR 머지 금지" (기존 동작 유지)

### R5 거짓 리뷰 수정 ✓
`_extractReviewTargetId` — 신호 패턴 4종 (`— TARGET` · `(TARGET` · `TARGET 리뷰` · `: TARGET`). R0-* 제외. 비 APPROVE 리뷰 TTL 40분.

### 문제: 0건

## REQ 3 — 개발 DB 복사 실측

dev-db.env 존재: ✓

`bash scripts/sim-try.sh` 실행 → pg_dump 실패:
```
pg_dump: error: invalid integer value "${{RAILWAY_TCP_PROXY_PORT}}" for connection option "port"
```
원인: dev-db.env 의 RAILWAY_TCP_PROXY_PORT 값이 Railway 플레이스홀더 `${{RAILWAY_TCP_PROXY_PORT}}` 로 그대로 남아 있음 (미치환). Railway 프로젝트에서 실제 TCP Proxy 포트 값을 받아 dev-db.env 를 갱신해야 함.

sim 종료 후 포트 비움: ✓

## 요약
- PR #125: APPROVE (코멘트 처리 · 자기 PR)
- 필드 계약: ✓ 모두 일치
- b733e3b 문제: 0건
- 개발 DB 복사: 실패 — dev-db.env RAILWAY_TCP_PROXY_PORT 미치환
- 포트 8093/8095: ✓ 비워짐

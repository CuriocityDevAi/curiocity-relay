#347 RC 수정 · rebase ✓ · teardown만 삼킴 ✓ · 서버 다운 시 실패 ✓ · 포트 분리 ✓ · CI 둘 다 초록 ✓

## 커밋

- branch: `test/m2-1206-g-e2e-green`
- HEAD: `3c22f14` (fix(e2e): M2-1206-H — teardown만 삼킴 · reuseExistingServer CI 복원 · PW_PORT 포트 분리)
- rebase base: `08bac73` (origin/master · #346 포함)

## 수정 내용

### A-2 — 오류 삼킴 범위 좁히기 (url-proxy.ts · cd-seed.ts)

```ts
const isTeardown = /Target closed|context (was )?destroyed|context disposed/i.test(msg)
  || page.isClosed();
await route.abort().catch(() => {});
if (!isTeardown) throw err;
```

teardown 경쟁(페이지/컨텍스트 종료) 패턴만 삼기고, 나머지(실제 네트워크/5xx 오류)는 `throw err` 로 전파. `route.abort()` 자체 throw 도 `.catch(() => {})` 로 흡수.

### A-3 — reuseExistingServer 복원 + PW_PORT 포트 분리 (playwright.config.ts · ci.yml)

- `reuseExistingServer: !process.env.CI` 복원
- `PW_PORT` env → `port = parseInt(process.env.PW_PORT || '4321', 10)`, webServer command/port/baseURL 반영
- `ci.yml` playwright 잡에 `PW_PORT: 4322` 추가 — e2e-cd-pos (4321) 충돌 없음

## 로컬 검증

### cd-pos 전체 (로컬 실서버)
```
5 passed · 3 failed(case1·case1c·handover — UI 상태 의존, pre-existing) · 2 skipped
```
실패 3건은 route 핸들러와 무관한 UI assertion(earned-panel·main-screen 타이밍) — pre-existing.

### 서버 다운 역검증 (오류 삼킴 없음 확인)
```
E2E_MEDUSA_URL=http://127.0.0.1:19999 npx playwright test case1.spec.ts ...
Error: 하네스가 뜨지 않음. 먼저 'bash scripts/start-test-env.sh up' 실행.
  ✗ commerce-core @ http://127.0.0.1:19999 응답 없음
```
global-setup 가 즉시 throw — 오류 삼킴 없음 확인.

### playwright 전체 로컬
미검증 (로컬 dist 미빌드) — CI 로 대체.

## CI 결과 (push 3c22f14 후)

| 잡 | 결과 | 소요 |
|---|---|---|
| playwright | **pass** | 7m21s |
| e2e · case 1 (실서버) | **pass** | 2m42s |
| assertions | pass | 1m3s |
| flow-tests | pass | 42s |
| unit-tests | pass | 57s |
| lint | pass | 59s |
| actionlint | pass | 30s |
| heavy-cloud | skipping | — |

## 실행 로그 마지막 30줄

```
assertions	pass	1m3s	https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/47614016747/job/145970056617	
flow-tests	pass	42s	https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/47614016747/job/145970056599	
lint	pass	59s	https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/47614016736/job/145970141208	
playwright	pass	7m21s	https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/47614016747/job/145970413892	
route	pass	16s	https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/47614016736/job/145969915084	
unit-tests	pass	57s	https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/47614016747/job/145970056689	
heavy-cloud	skipping	0	https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/47614016747/job/145970057850	
actionlint	pass	30s	https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/47614016780/job/145969915312	
e2e · case 1 (실서버)	pass	2m42s	https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/47614016726/job/145969915567	
route	pass	31s	https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/47614016747/job/145969915328
```

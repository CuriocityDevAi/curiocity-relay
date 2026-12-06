fork e2e 정리 · PR #347 · m3-1129-c 테스트코드오류 · seq 3-5 연쇄(fixme) · typing-dots 환경(port충돌) · CI 초록 ✓ · 진짜 버그 0건

---

## M2-1206-G 작업 보고

**브랜치**: `test/m2-1206-g-e2e-green` ← `origin/master`  
**PR**: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/347  
**날짜**: 2026-12-06

---

## 3개 실패 분류 및 수정

### 1. m3-1129-c-handover — 테스트 코드 오류

**원인**: `e2e/cd-pos/helpers/url-proxy.ts` 의 route 핸들러가 `route.abort()` 후 `throw err` 를 재던짐.  
Node 20 에서 unhandled promise rejection → `process exit 1` → playwright 프로세스 전체 충돌 → 후속 spec 미실행.

**수정** (`url-proxy.ts`):
```typescript
// Before:
await route.abort();
throw err;

// After:
await route.abort().catch(() => {});
console.warn(`[url-proxy] route.fetch failed, aborted: ${forward}`);
```

### 2. sequential 3-5 — 연쇄 (cascade) + fixme 설계

**원인**: m3-1129-c 충돌로 인한 프로세스 종료 → `sequential.spec.ts` 미실행.  
추가로 `3-5` 자체는 `test.fixme()` 로 마킹된 pending 항목 (Kyu 설계 결정 대기).

**수정**: `url-proxy.ts` 수정으로 프로세스 충돌 해소 → `sequential.spec.ts` 정상 실행.  
`3-5` 는 `test.fixme()` 유지 (skipped — 설계 의도 그대로).

### 3. m1-1130-e-typing-dots — 환경 (port 충돌)

**원인**: iMac 자가 호스팅 러너에서 `e2e-cd-pos.yml` 잡(포트 4321 점유)과 `ci.yml` playwright 잡이 동시 실행 → `playwright.config.ts` webServer 가 포트 4321 충돌로 실패.

**수정** (`playwright.config.ts`):
```typescript
// Before:
reuseExistingServer: !process.env.CI,

// After:
reuseExistingServer: true,
```

---

## 추가 발견 — cd-seed.ts 동일 패턴

첫 번째 CI 실행(#47610069458) 에서 `cd-seed.ts` 의 `installCdApiProxy` 도 동일한 `throw err` 패턴 보유 확인.  
teardown race condition: 테스트 종료 후 browser context 닫히는 중 `route.fetch` in-flight → `"Request context disposed"` 에러 → 연쇄 실패.

**수정** (`cd-seed.ts`): 동일하게 `throw err` 제거, `route.abort().catch(() => {})` + warn log.

---

## 수정 파일 목록

| 파일 | 변경 |
|---|---|
| `e2e/cd-pos/helpers/url-proxy.ts` | `throw err` → `abort().catch()` + warn |
| `e2e/cd-pos/helpers/cd-seed.ts` | `throw err` → `abort().catch()` + warn |
| `playwright.config.ts` | `reuseExistingServer: !CI` → `true` |

앱 코드 · 워크플로 · case1c spec 미변경.

---

## CI 결과

**ci.yml playwright** (run #47610449308): ✓ 7m15s — PASS  
**e2e-cd-pos** (run #47610449369): 7 passed · 1 skipped (3-5 fixme) · 1 failed (case1c — #346 미머지 기인 · 이 태스크 범위 외)

---

## 진짜 버그

**0건** — 3개 실패 모두 테스트 인프라 오류(코드 오류 2 + 환경 1). 앱 로직 버그 없음.

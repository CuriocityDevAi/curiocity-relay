# M2-1205-D 완료 보고

fork artifact: 실패 시만 ✓ · retention 3일 ✓ · PR #343 · 다른 리포 미설정 1곳 (test-portal)

## 현황표 (수정 전)

| 워크플로 | 잡/스텝 | 파일:줄 | if 조건 | retention-days | 아티팩트 내용 |
|---------|---------|---------|---------|----------------|---------------|
| e2e-cd-pos.yml | Upload artifacts | `:251-262` | `always()` ✗ | 7일 ✗ | playwright-report-cd-pos, test-results-cd-pos, screenshots, server logs |
| ci.yml | Upload tmp screenshots on failure | `:280-289` | `failure()` ✓ | 7일 ✗ | /tmp/m*-screenshot*.png |

## 수정 내용

### 1. `.github/workflows/e2e-cd-pos.yml`

```yaml
# 전
- name: Upload artifacts (reports · screenshots · server logs)
  if: always()
  uses: actions/upload-artifact@v4
  with:
    ...
    retention-days: 7

# 후
- name: Upload artifacts (reports · screenshots · server logs)
  if: failure()
  uses: actions/upload-artifact@v4
  with:
    ...
    retention-days: 3
```

### 2. `.github/workflows/ci.yml`

```yaml
# 전 (if: failure() 는 기존 유지)
  retention-days: 7

# 후
  retention-days: 3
```

### 3. `e2e/cd-pos/playwright.config.ts` (파일:24-26)

```typescript
# 전
trace: "on",
screenshot: "on",
video: "retain-on-failure",

# 후
trace: "retain-on-failure",
screenshot: "only-on-failure",
video: "retain-on-failure",  // 기존 유지
```

## 선택지·채택·이유

- **if: failure() vs always()**: `failure()` 채택 — 성공 런에서 artifact 생성 자체 차단으로 비용 원점 제거
- **retention 3일 vs 1일**: `3일` 채택 — 주말 실패를 월요일에 볼 수 있는 최소 완충, 1일은 너무 짧음
- **trace retain-on-failure vs on**: `retain-on-failure` 채택 — trace가 artifact 용량 중 가장 크므로 성공 시 파일 생성 자체 억제

## CI 로그

미검증 — 로컬 e2e 실서버 환경 없이 실행 불가. `if: failure()` 조건으로 성공 런 시 artifact 0개 보장.

## 다른 비공개 리포 upload-artifact 현황

| 리포 | 워크플로 | if 조건 | retention-days | 비고 |
|------|---------|---------|----------------|------|
| test-portal | production-playwright.yml:48 | `always()` ✗ | 미설정 ✗ | 다음 라운드 수정 대상 |
| storeport | 없음 | — | — | — |
| grownest | 없음 | — | — | — |
| todoboss | 없음 | — | — | — |

## PR

https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/343

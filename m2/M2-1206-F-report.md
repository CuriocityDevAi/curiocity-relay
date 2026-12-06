case1c Q3 갱신 · PR #346 · 1파일 ✓ · 로컬 3/3 ✓ · cd-pos 전체 ✓ · CI e2e ✗(pre-existing)

## 작업 요약

### 변경 내용 (`e2e/cd-pos/case1c-existing-customer.spec.ts` 1파일만)

1. **step9 교체** (Q3 검증):
   - 구: `waitForTimeout(25s)` → earned-panel 유지 역증명
   - 신: `Q3_WELCOME_TIMEOUT(15s)` 이내 `main-screen` 등장 + `earned-panel` 소멸 확인
   - 상수: `CD_POINTS_EARNED_WINDOW_MS = 10_000` (window) + 1s(폴링) + 4s(여유) = 15s

2. **step8.5 추가** (Re-enter 칩 체크 위치 이동):
   - 구 step10에 있던 POS Re-enter 칩 체크를 step8 직후(Q3 auto-release 이전)로 이동
   - confirmed 상태 증명을 Q3 10s 창 안에서 완료

3. **헤더 주석·테스트 제목 갱신**:
   - 구: "규칙 7·12: release 신호 없이는 earned-panel 유지"
   - 신: Q3 출처(M1-1202-E · R0-1202-Q) 명시

### PR
- **#346**: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/346
- 브랜치: `test/m2-1206-f-case1c-q3` ← `origin/master` (#345 포함)
- 변경 파일 1개 확인 (`gh pr view --json files` → `e2e/cd-pos/case1c-existing-customer.spec.ts`)

## 검증 결과

### 로컬 실서버 (STOREPORT_PATH=~/curiocity-live/storeport-wts/hub-m2 · Q3 포함)

**case1c 3회 연속:**
```
✓  1 case1c (20.3s)
✓  2 case1c (21.2s)
✓  3 case1c (20.4s)
3 passed (1.2m)
```

**cd-pos 전체 1회 (fresh env):**
```
-   1 case1-mutation-skip-confirm  (설계상 skip/RED 케이스)
✓   2 case1                        (22.3s)
✓   3 case1b                       (12.4s)
✓   4 case1c                       (19.8s)  ← Q3 갱신
✓   5 m1-1129-e-success-buttons    (5.3s)
-   6 m3-1129-c-handover           (pre-existing route.fetch error)
-   7 sequential 3-5               (did not run · pre-existing)
✓   8 sequential 3-6(a)            (931ms)
✓   9 sequential 3-6(b)            (5.4s)
✓  10 sequential 3-6(c)            (8.9s)

2 skipped · 1 did not run · 7 passed · 0 failed
```

### CI (GitHub Actions · PR #346)

| 잡 | 결과 | 비고 |
|---|---|---|
| e2e · case 1 (실서버) | ✗ fail | case1c ✓ 포함 7 passed. `m3-1129-c` route.fetch 비테스트 오류로 exit 1 (pre-existing) |
| playwright | ✗ fail | `m1-1130-e-typing-dots` 1개 FAIL (pre-existing · 무관) |
| assertions | ✓ pass | |
| flow-tests | ✓ pass | |
| lint | ✓ pass | |
| unit-tests | ✓ pass | |

**CI case1c 로그:**
```
✓  3 [cd-pos-chromium] › case1c-existing-customer.spec.ts:52:3 ›
   기존 번호 · OK → Confirm → Correct → earned-panel 후 Q3 자동 Welcome (19.8s)
```

**CI e2e 전체:** 7 passed · 1 skipped · 1 did not run · 1 error not in test (pre-existing)

### pre-existing 실패 근거

- `m3-1129-c` route.fetch 오류: master 최근 3회 e2e-cd-pos 모두 failure (2026-12-03~04)
- `m1-1130-e-typing-dots`: 별도 Playwright 하네스 · 이번 PR 변경 파일과 무관

## 실행 로그 마지막 30줄 (cd-pos 전체 1회)

```
-   6 [cd-pos-chromium] › m3-1129-c-handover.spec.ts:59:3 › ...
  - → POST http://127.0.0.1:9000/admin/.../fulfill
    ...route.fetch: Request context disposed...
  -   7 [cd-pos-chromium] › sequential.spec.ts:85:8 › 3-5 연속...
  ✓   8 [cd-pos-chromium] › sequential.spec.ts:154:3 › 3-6(a) ... (931ms)
  ✓   9 [cd-pos-chromium] › sequential.spec.ts:166:3 › 3-6(b) ... (5.4s)
  ✓  10 [cd-pos-chromium] › sequential.spec.ts:202:3 › 3-6(c) ... (8.9s)

  2 skipped
  1 did not run
  7 passed (1.3m)
```

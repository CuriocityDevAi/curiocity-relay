#334 bump fe5f828b · 동기화 ✓ · 테스트 103/103 · CI unit-tests/flow-tests PASS · blocked 이유 lint+assertions 기존 실패(M2-1203-A 선행)

## git remote -v (fork)
```
origin  https://github.com/CuriocityDevAi/agilo-medusa-pos-fork.git (fetch)
origin  https://github.com/CuriocityDevAi/agilo-medusa-pos-fork.git (push)
upstream  https://github.com/agilo/medusa-pos-starter.git (fetch)
upstream  https://github.com/agilo/medusa-pos-starter.git (push)
```

## 작업 내용
워크트리: `~/curiocity-live/fork-wts/M2-1203-C-wt`  
브랜치: `fix/m2-1203-a-receipt-numbers` (PR #334)  
커밋: `4e82dbf`

**변경 파일 (2개)**:
- `lib/receipt-lines/index.ts` — `RECEIPT_LINES_VENDORED_FROM` `d890f626` → `fe5f828b`
- `__tests__/m1-1127-m-receipt-lines-sync.test.ts` — hardcoded SHA 기대값 동기 갱신

나머지 5개 파일 (`resolve-receipt-lines.ts`, `snapshot-types.ts`, `line-types.ts`, `render-text.ts`, `currency.ts`) 은 storeport `fe5f828b` 와 이미 동일 — 재복사 불필요.

## sha256 동기화 검사
```
$ node scripts/sync-receipt-lines.mjs --check
OK storeport@fe5f828b == vendored fe5f828b
```

## tsc --noEmit (영수증·프린터 영역)
영수증·프린터 관련 파일 에러: **0건**  
전체 16건은 사전 존재 에러 (`app/checkout/`, `hooks/`, `e2e/flows/` 등 무관 파일).

## 테스트 결과
```
Test Files  103 passed (103)
     Tests  1319 passed | 6 expected fail | 3 todo (1328)
  Duration  5.83s
```
sync 테스트 (`m1-1127-m-receipt-lines-sync.test.ts`): 11/11 PASS

## CI 상태 (push 후 · 커밋 4e82dbf)
| 체크 | 결과 |
|------|------|
| route (×2) | SUCCESS |
| unit-tests | SUCCESS |
| flow-tests | SUCCESS |
| lint | FAILURE |
| assertions | FAILURE |
| heavy-cloud | SKIPPED |
| playwright | SKIPPED |

## blocked 이유
`lint` · `assertions` 실패는 **M2-1203-A** 커밋(`7ffcd52`) 시점부터 존재하는 선행 실패.  
M2-1203-C 커밋 이전 CI run (`47017404768` / `47017404782`) 에서도 동일 6개 assertion 실패 확인.

- **lint**: `app/checkout/success/[orderId].tsx` prettier 포맷 오류 (기존 · 무관)
- **assertions**: `m0-1105-at-receipt-qr`, `m1-1105-av`, `m2-1105-m-receipt-escpos`, `m2-1105-p-logo-bitmap`, `m3-1105-af`, `m3-1105-ba` — 옛 `No. R-*` 형식 기대 assertion (M2-1203-A 수정 반영 필요 · 별도 티켓)

**M2-1203-C 작업 범위인 vendored SHA bump 자체는 완료. 신규 CI 실패 없음.**

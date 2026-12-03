# PR #341 · R- 표시 경로 1개 제거 ✓ · 테스트 ✓ · 스샷 미실행(CI 빌드 필요)

## 작업 요약

브랜치: `fix/receipt-no-r-success-screen` → PR #341 (open)
커밋: 2개

## R-... 노출 경로 조사 (REQ-1)

`grep -rn "receipt_no|No\. |receiptNo" app components lib` 결과:

| 파일 | 경로 | 상태 |
|---|---|---|
| `lib/receipt-share.ts:60` | 텍스트 fallback `No. ${receipt.receipt_no}` | **이번 PR 제거** |
| `components/receipt/ReceiptCard.tsx` | 화면 영수증 상단 번호 | M2-1203-A #334 에서 제거 완료 |
| `lib/receipt-lines/resolve-receipt-lines.ts` | ESC/POS QR caption | M2-1203-A #334 에서 제거 완료 (caption: null) |
| `lib/printer/receipt-escpos.ts:157` | `receipt_no: receipt.receipt_no` | 내부 데이터 패스스루만 — 화면 출력 없음 |

총 화면 노출 경로: **1개 제거** (나머지 2개는 이전 PR에서 처리됨)

## 코드 변경 (REQ-2)

### `lib/receipt-share.ts`
- 텍스트 fallback에서 `No. ${receipt.receipt_no}\n` 줄 제거
- 파일명 `${receipt.receipt_no}.png` → `receipt-${receipt.id}.png` 변경

## Queue 블록 조건 확인 (REQ-3)

- `ReceiptCard.tsx`: `{snap.pos_order_num != null ? (` — pos_order_num 기준 ✓
- `resolve-receipt-lines.ts`: `show_queue: f.show_queue ?? true` + `if (flags.show_queue && top)` ✓
- `receipt-escpos.ts`: `show_queue: true` (항상 true) ✓
- show_queue 플래그가 꺼지는 경로 없음 ✓

## 테스트 (REQ-4)

### 신규 어설션 파일: `__tests__/m1-1203-v-no-receipt-no-display.test.ts`
```
✓ [REQ-1] ESC/POS 출력에 "No. R-" 없음
✓ [REQ-1] void receipt ESC/POS 에 "Original No. R-" 없음
✓ [REQ-2] ViewShot 없음 → 공유 텍스트에 "No. R-" 없음
✓ [REQ-3] ReceiptCard 소스에 receipt_no 직접 렌더 없음
```

### 수정 파일: `__tests__/receipt-share-fallback.test.ts`
- `expect.not.stringContaining('No. R-')` 어설션 추가

### 전체 단위 테스트 결과
```
Test Files  106 passed (106)
Tests  1357 passed | 6 expected fail | 3 todo (1366)
```

### Playwright 스샷
- 스펙 파일 추가: `e2e/flows/m1-1203-v-no-r-display.spec.ts`
- 로컬 실행 미실행 (CI에서 `pnpm run test:e2e:flows` 빌드 필요)

## check:pr 최종 결과
```
precheck 요약  PASS=5  FAIL=0
  PASS: 머지 여부
  PASS: origin/master 충돌 없음 · 최신 상태
  PASS: lint
  PASS: typecheck (변경 파일 오류 없음 · 기존 19건은 무시)
  PASS: 단위 테스트
```

## 부수 수정 (사전 존재 에러)
- `components/cart/CartPanel.tsx`: prettier 정형화 + flash-list v2 에서 제거된 `estimatedItemSize` prop 삭제 + ref 타입 cast
- `package.json` + `pnpm-lock.yaml`: `expo-modules-core` devDep 추가 (typecheck 통과 목적)

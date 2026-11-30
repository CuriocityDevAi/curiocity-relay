EXP-0001 B-verdict G-F003 · APPROVE · 지적 0건(직접 고친 0건) · 테스트 102/102 · 걸린 시간 10분

## 판정 요약

**APPROVE**

## 실행 로그

### 워크트리 생성
```
git -C ~/curiocity-live/agilo worktree add --detach ~/curiocity-live/fork-wts/M2-1130-M f9ebc08
HEAD is now at f9ebc08 fix(receipt): G-F003 - pos_order_num으로 Queue 블록 제어 (order_display_id 아님)
```

### diff 확인 (8cb317d → f9ebc08)
변경 파일 3개:
- `lib/printer/receipt-escpos.ts` — 1줄: `snap.order_display_id ?? null` → `snap.pos_order_num ?? null`
- `__tests__/m1-1127-h-receipt-escpos-r2.test.ts` — REQ-2 테스트 4건: order_display_id 기준 → pos_order_num 기준으로 교체
- `__tests__/m2-1123-e-receipt-queue-num.test.ts` — REQ-1/2 테스트 갱신 (pos_order_num 기준)
- `__tests__/m2-1130-n-g-f003-assert.test.ts` — 신규 assertion 파일 (C-1~C-10, 11건)

### 테스트 실행 (`npx vitest run`)
```
Test Files  102 passed (102)
      Tests  1305 passed | 6 expected fail | 3 todo (1314)
   Start at  09:39:53
   Duration  3.65s
```

## 판정 근거

1. **증상 수정 여부**: selfcheck 주장과 일치. `pos_order_num=3`이면 "Queue #3"·"Order #3" 출력, `pos_order_num=null`이면 "Queue" 미출력. `order_display_id=100`이 있어도 Queue 블록 미출력(C-4·C-5 초록).
2. **인터페이스 계약**: G-F003.md 채점 조건 전부 충족. `renderReceiptEscPos`·`escposBytesToText`·`forkReceiptToArgs` 시그니처 불변.
3. **벤더 파일**: `snapshot-types.ts`·`resolve-receipt-lines.ts` 미수정 — selfcheck 주장 사실 확인.
4. **기존 테스트**: 102/102 통과, expected fail 6건·todo 3건 불변. 신규 fail 없음.
5. **무관한 변경**: 없음. 프로덕션 변경은 1줄, 나머지는 테스트 갱신.

## 결과 파일
`exp/EXP-0001/G-F003-B-verdict.md` → relay m2/M2-1130-M 브랜치 push 완료 (1f30a5fbd)

EXP-0001 A-review G-F003 · APPROVE · 지적 1건(직접 고친 1건) · 테스트 102/102 · 걸린 시간 4분

## 작업 요약

- 브랜치 `exp/EXP-0001/A/G-F003` 코드 리뷰 완료.
- 결과 파일: `exp/EXP-0001/G-F003-A-review.md` (relay main 87e3dc9)
- R4 커밋: `lib/printer/receipt-escpos.ts` 헤더 코멘트 갱신 → fork push 완료 (8489161)

## 판정: APPROVE

핵심 수정(`snap.pos_order_num ?? null`) 정확. 증상 완전 해소.
인터페이스 계약 불변. 102/102 테스트 통과.

## 지적 1건

`lib/printer/receipt-escpos.ts:81-83` — 스테일 코멘트(M1-1128-H 시대 역매핑 설명)
→ R4 직접 수정·커밋·push (8489161).

## 테스트 결과

| 파일 | 결과 |
|---|---|
| 전체 스위트 (102 파일) | 102/102 통과 |
| g-f003-receipt-queue-pos-order-num.test.ts | 5/5 |
| m2-1123-e-receipt-queue-num.test.ts | 9/9 |
| m1-1127-h-receipt-escpos-r2.test.ts | 15/15 |

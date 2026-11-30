# G-F003 · 구조 B · 자체 검증

브랜치: `exp/EXP-0001/B/G-F003` · 커밋: `f9ebc08`

## 기술 선택지 · 채택 · 이유

| 선택지 | 채택 여부 | 이유 |
|---|---|---|
| A. 벤더 파일(snapshot-types.ts, resolve-receipt-lines.ts)에 pos_order_num 필드 추가 | 불채택 | 해시 동기화 테스트(m1-1127-m) 실패, storeport 원본과 diverge |
| B. forkReceiptToArgs에서 pos_order_num을 order_display_id에 매핑 | **채택** | 벤더 파일 미수정, 해시 테스트 유지, 단 1줄 변경 |

## 인터페이스 계약 항목 → 테스트 이름 대응표

| 계약 항목 | 테스트 이름 | 파일 |
|---|---|---|
| pos_order_num=3 → "Queue #3" 포함 | [C-1] pos_order_num=3: Queue #3 포함 | m2-1130-n-g-f003-assert.test.ts |
| pos_order_num=3 → "Order #3" 포함 | [C-2] pos_order_num=3: Order #3 포함 | m2-1130-n-g-f003-assert.test.ts |
| pos_order_num=null → "Queue" 미포함 | [C-3] pos_order_num=null: Queue 미포함 | m2-1130-n-g-f003-assert.test.ts |
| order_display_id=100 있어도 Queue 미포함 | [C-4] order_display_id=100 있어도 pos_order_num=null이면 Queue 미포함 | m2-1130-n-g-f003-assert.test.ts |
| order_display_id=100 있어도 "Order #100" 미포함 | [C-5] order_display_id=100 있어도 pos_order_num=null이면 Order #100 미포함 | m2-1130-n-g-f003-assert.test.ts |
| pos_order_num undefined → "Queue" 미포함 | [C-6] pos_order_num undefined(미지정): Queue 미포함 | m2-1130-n-g-f003-assert.test.ts |
| ReceiptCard: receipt-queue-block testID | [C-7] ReceiptCard: receipt-queue-block testID 존재 | m2-1130-n-g-f003-assert.test.ts |
| ReceiptCard: receipt-queue-num testID | [C-8] ReceiptCard: receipt-queue-num testID 존재 | m2-1130-n-g-f003-assert.test.ts |
| ReceiptCard: pos_order_num != null 조건 | [C-9] ReceiptCard: pos_order_num != null 조건 존재 | m2-1130-n-g-f003-assert.test.ts |
| 호출부 호환 | [C-10] forkReceiptToArgs 시그니처 호환 / storeport order_display_id 매핑 | m2-1130-n-g-f003-assert.test.ts |

## 경계값 검증

| 경계값 | 테스트 | 결과 |
|---|---|---|
| pos_order_num=3 (있는 경우) | Queue #3, Order #3 포함 | 초록 |
| pos_order_num=null | Queue 미포함 | 초록 |
| pos_order_num undefined (미지정) | Queue 미포함 | 초록 |
| order_display_id=100 + pos_order_num=null | Queue/Order #100 미포함 | 초록 |
| 화면 영수증(ReceiptCard) | pos_order_num != null 조건 렌더 | 초록 |
| 인쇄 영수증(ESC/POS) | renderReceiptEscPos 경로 | 초록 |

## 자기 diff 점검

| 항목 | 결과 |
|---|---|
| 증상과 무관한 변경 0건 | ✓ (변경 파일: receipt-escpos.ts 1줄 + 테스트 2개 + 신규 테스트 1개) |
| 기존 호출부 깨지지 않음 | ✓ (lib/printer/index.ts: renderReceiptEscPos(receipt, opts) 시그니처 불변) |
| 임시 코드 0건 | ✓ |
| 벤더 파일 미수정 | ✓ (snapshot-types.ts, resolve-receipt-lines.ts 원본 유지) |

## 기존 테스트 전체 실행 결과

수정 전 (8cb317d 베이스):
- 101 파일, 1291 통과, 6 expected fail, 3 todo

수정 후:
- 102 파일, 1305 통과, 6 expected fail, 3 todo
- 증감: +1 파일(신규 assertion), +14 테스트(기존 테스트 수정+신규), expected fail 동일

기존 테스트 중 수정 전 이미 빨강: 없음.
기존 테스트 중 수정으로 빨강 → 초록: m1-1127-h-receipt-escpos-r2.test.ts (REQ-2 4건: 버그 동작 검증 → 올바른 동작 검증으로 교체), m2-1123-e-receipt-queue-num.test.ts (REQ-1/2 4건 동일).

# G-F003-A 작성자 변경 설명

브랜치: `exp/EXP-0001/A/G-F003`
커밋: `8229a53`

## 무엇을 왜 바꿨는가

### 버그 원인

`lib/printer/receipt-escpos.ts` 의 `forkReceiptToArgs` 함수에서 storeport 의
`order_display_id` 를 `snap.order_display_id` 로 직접 매핑하고 있었다. storeport
의 `resolveReceiptLines` 는 이 값으로 "Queue #N" 블록과 "Order #N" 메타 줄 모두를
생성하므로, 손님 번호(`pos_order_num`)가 없어도 내부 ID(`order_display_id`)가 있으면
Queue #N 으로 출력됐다.

### 수정 내용

`forkReceiptToArgs` 한 줄 변경:

```diff
- order_display_id: snap.order_display_id ?? null,
+ // G-F003: Queue 블록은 pos_order_num 기준. order_display_id 무관.
+ order_display_id: snap.pos_order_num ?? null,
```

`pos_order_num` 이 존재하면 그 값이 Queue #N (큰 블록) 과 Order #N (메타 줄) 로
찍힌다. `pos_order_num` 이 null/undefined 이면 `order_display_id` 가 100 이어도
storeport 에 `null` 이 전달되어 Queue 와 Order # 모두 미출력된다.

ReceiptCard UI(`components/receipt/ReceiptCard.tsx`) 는 이미 `pos_order_num != null`
조건으로 Queue 블록을 렌더하고 있어 UI 쪽은 수정 불필요.

### 기술 선택 (선택지 · 채택 · 이유)

- **선택지 A**: `forkReceiptToArgs` 에서 `order_display_id: snap.pos_order_num ?? null` 로 1줄 변경
- **선택지 B**: storeport `resolveReceiptLines` 에 별도 `pos_order_num` 필드 추가
- **채택**: A
- **이유**: B는 storeport 인터페이스(패키지 경계) 를 건드리고 별도 패키지 변경을 요구한다. A는 어댑터(`forkReceiptToArgs`)만 수정하므로 변경 범위가 최소이고 storeport 를 fork 로 vendoring 하는 현 구조와 일관된다.

## 직접 돌린 테스트 로그 (끝 10줄)

```
 RUN  v5.1.0 /Users/kyu.lee/curiocity-live/fork-wts/M0-1130-M

 Test Files  102 passed (102)
      Tests  1298 passed | 6 expected fail | 3 todo (1307)
   Start at  09:30:41
   Duration  2.47s (import 35%, transform 30%, tests 26%, worker 9%)

    Isolate  102 workers spawned
             at least ~1.67s faster with isolate: false
```

기준(수정 전): 101 파일, 1291 passed. 수정 후: 102 파일, 1298 passed (+7 신규 테스트).

## 바꾼 파일

1. `lib/printer/receipt-escpos.ts` — 버그 수정 1줄
2. `__tests__/m2-1123-e-receipt-queue-num.test.ts` — `order_display_id` 기준 → `pos_order_num` 기준으로 테스트 갱신
3. `__tests__/m1-1127-h-receipt-escpos-r2.test.ts` — 같은 이유로 fixture 및 REQ-2 테스트 갱신
4. `__tests__/g-f003-receipt-queue-pos-order-num.test.ts` — G-F003 채점 조건 직접 어설션 (신규)

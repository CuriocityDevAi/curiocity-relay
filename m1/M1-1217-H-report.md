M1-1217-H · 착지 · storeport PR #597 · POS 화면 IDR 단가 정수 원

- 화면 단가: IDR 12,345 −15% 가 장바구니에서 10,493.25 → **10,493** 으로 보이고, 할인 1,852 · 수량 3 합계 31,479 · 현금 20,000 거스름돈 9,507 처럼 모두 정수 원이 된다.
- 기존 금액: 통화를 모르는 호출(통화 없음 = 2자리)은 그대로다(정수 기준가 × 정수 % 240쌍 전부 같음). 주문 상세 · 영수증의 품목 할인은 "실제로 판 차액"으로 보여서 옛 주문은 옛 금액 그대로 나온다.
- Kyu 실기 때 볼 것: IDR 상품을 담고 15% 품목 할인 → 단가 · 할인 · 합계에 소수가 없는지, 현금 결제의 "정확한 금액" 버튼과 거스름돈이 정수 원인지. 새로고침으로 복원된 장바구니는 상품을 하나 더 담기 전까지 예전 2자리 동작이다(아래 후속).

## 무엇을 했나
- 리포 storeport · 가지 `M1-1217-H` (main 20a1933 에서) · 커밋 da508c2 · PR https://github.com/CuriocityDevAi/storeport/pull/597 (머지 안 함)
- 호출처 표 · upstream 50654110 대조 표 · 화면 값 전/후 표는 PR 본문에 있다.
- 고친 파일: pricing(soldDiscountPerUnit · cashChange 추가, roundToMinorUnit export) · items.slice · metadata.slice · calculations.slice(getSubtotal) · variant-dialog/hooks · order/summary · usePrinterService · payment-dialog/hooks(useCashPayment = upstream useCashTender) · 새 시험 1개
- 선택지: A 대화상자까지 통화 인자 · B 장바구니 상태 currencyCode · C 품목 metadata 에 통화 → **B 채택** (grep 목록 안의 파일만 고치고, 저장되는 데이터 형식이 그대로다).
- payment-dialog/hooks 는 grep 목록에 없던 파일이지만 [REQ] 3(useCashTender) 때문에 넣었다. 까닭은 PR 본문에 적었다.

## 실제로 친 명령 · 종료 코드 · 합계
- `node --test apps/anchor/tests` (구현 전, 빨강) → exit 1 · tests 28 · pass 13 · fail 15
- `node --test apps/anchor/tests` (구현 후, 초록) → exit 0 · tests 28 · pass 28 · fail 0
- `pnpm -r --if-present test` → exit 0 · event-contracts 21 · receipt-view-model 15 · receipt-lines 50 · commerce-core 1136 pass + 1 skip · customer-display 696 (실패 0)
- `pnpm --filter anchor typecheck` (`tsc --noEmit`) → exit 2 · TS2786(React 타입) 146건. main 20a1933 에서도 같은 146건이다. diff 해 보니 줄 번호가 하나 밀린 것만 다르고, 새 오류는 0건이다.
- `npm run check:pr` → exit 1 · PASS=3 FAIL=2. lint FAIL 은 main 에 이미 있는 `src/stubs/tauri-*.ts` no-unused-vars 37건이고, typecheck FAIL 은 위의 146건이다. 바뀐 9개 파일만 `npx eslint` 로 돌리면 exit 0 이다.
- 로그(스크래치): /private/tmp/claude-501/s/597024699556/scratchpad/red.log · green.log · pnpm-test.log · tc.log · tc-base.log · precheck.log

## PR CI 상태 (리포트 작성 시점)
- markers-and-forbidden SUCCESS · check SUCCESS · changes-filter SUCCESS · route SUCCESS · heavy-cloud SKIPPED
- heavy-mac-pos · heavy-mac-cd: **대기 중(결과 미확인)**. 오케가 머지 전에 확인해야 한다.

## 미검증
- 실제 POS 화면에서는 보지 않았다(실기기 · 개발 서버에 손대지 않음). 화면 값은 시험의 계산과 호출처 인자 검사로만 확인했다.
- R0-1217-F 의 240쌍 표는 그 원본 입력을 찾지 못했다. 그래서 같은 크기의 정수 격자(기준가 12 × % 20)를 새로 만들어 옛 main 함수와 비교했고, 240/240 이 센트 단위로 같다. R0 의 "168 같음" 숫자 자체를 그대로 다시 낸 것은 아니다.

## 이연 순증감
- 이번에 끝낸 것 2: R0-1217-F nit 1(호출처 통화 전달) · nit 2(soldDiscountPerUnit · cashChange · subtotal)
- 새로 미룬 것 1: 복원된 장바구니(storage/sync slice)에 currencyCode 를 저장하거나 복원하는 일. 범위 밖이라 미뤘다.
- 순증감 = 1 − 2 = **−1** (nit 3 anchor 시험 CI 편입은 M0 몫이라 변동 없음)

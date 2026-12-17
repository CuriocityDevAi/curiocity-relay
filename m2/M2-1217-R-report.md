M2-1217-R · 착지 · storeport PR #603 · 새로고침 복원 장바구니 · 주문 할인 IDR 정수 원

**쉬운 말 결론**
1. POS 화면을 새로고침해도 장바구니가 통화(IDR)를 기억한다. 그래서 단가 10,493 · 합계 31,479 · 현금 "정확한 금액" 31,479 가 정수 원으로 나온다. 예전에는 새로고침 뒤에 할인을 주면 10,493.25 가 나왔다.
2. 주문 전체 % 할인도 정수 원이다. IDR 31,479 −15% 의 할인은 4,721.85 가 아니라 4,722 이다. 통화를 모르는 경우는 예전 계산 그대로다.
3. PR #603 의 CI 는 전부 초록이고, 머지는 하지 않았다. Kyu 실기(새로고침 뒤 소수 없는지 확인)가 남았다.

- PR: https://github.com/CuriocityDevAi/storeport/pull/603 · 가지 `M2-1217-R` · HEAD `0fb913a` (origin/main `0abef93` 에서 분기)
- 워크트리: `~/curiocity-live/storeport-wts/M2-1217-R`

## 한 일
- `apps/anchor/src/context/cart/slices/storage.slice.ts`
  - 장바구니를 저장할 때 `currencyCode` 도 함께 저장한다.
  - 복원할 때 `currencyCode` 를 다시 채운다.
  - 옛 형식으로 저장돼 통화가 없는 장바구니는 draft order 의 통화를 쓰고, 그것도 없으면 region 의 통화를 쓴다. SDK 가 아직 준비되지 않았으면 2초 간격으로 최대 5번 다시 시도한다.
- `apps/anchor/src/utils/pos/pricing/index.ts`: `orderDiscountAmount(discount, total, currency?)` 에 선택 인자를 붙였다. 통화가 있으면 최소 단위로 반올림하고(IDR 0자리 · USD 2자리), 결과가 합계를 넘지 않게 막는다. 통화가 없으면 예전과 같다.
- `apps/anchor/src/context/cart/slices/calculations.slice.ts`: 주문 할인 계산 2곳에 장바구니 `currencyCode` 를 넘긴다.
- 새 시험 `apps/anchor/tests/utils/pos/pricing/restored-cart-currency.test.ts`(8개)
  - 실제 cart slice 5개를 zustand 모양 store 에서 돌린다. `@/` 경로 · storage · logger · SDK · 타입 모듈은 모듈 훅이 대신한다.
  - 저장한 뒤 새 store 로 복원하는 길(실제 새로고침과 같음)을 시험한다.
- `sync.slice.ts` 는 바꿀 필요가 없었다. 서버로 가는 draft order 데이터의 형식도 그대로다. 바뀐 것은 기기 localStorage 의 `cart` 에 `currencyCode` 한 칸이 늘어난 것뿐이다.

## 선택지 · 채택 · 이유
- **옛 형식 장바구니의 통화**
  - 선택지: (A) 비워 둔다 (B) draft order 에서 읽는다 (C) 설정 기본 통화(USD)를 쓴다.
  - 채택: **B**. 서버의 실제 통화를 쓰고, 파일 범위 안에서 끝난다.
  - draft order 가 없으면 A 와 같다(2자리).
- **주문 할인**
  - 새 함수를 따로 두지 않고 기존 `orderDiscountAmount` 에 선택 인자를 붙였다(REQ 3 문구대로).
  - 통화가 없을 때 동작이 같다는 것은 시험이 고정한다.

## 실측 (명령 · 종료 코드 · 합계 · 로그)
로그 폴더: `/Users/kyu.lee/.hub-runner/reports/m2/M2-1217-R/logs/`

| 명령 | 종료 | 합계 | 로그 |
|---|---|---|---|
| `node --test apps/anchor/tests/utils/pos/pricing/restored-cart-currency.test.ts` (main 코드 + 새 시험) | 1 | 8 중 pass 2 · fail 6 | `red-new-test.log` |
| 같은 명령 (가지) | 0 | pass 8 · fail 0 | `green-new-test.log` |
| `node --test apps/anchor/tests` (가지 · 전체) | 0 | pass 36 · fail 0 | `full-anchor-tests.log` |
| 망가뜨리기: storage.slice 의 복원 줄 `currencyCode: restoredCurrencyCode` 삭제 (커밋 안 함 · 되돌림) | 1 | pass 6 · fail 2 | `break-restore-line.log` |
| `npx eslint` 바뀐 4파일 | 0 | — | `eslint.log` |
| `pnpm --filter anchor typecheck` main / 가지 | 0 / 0 | error TS 0 / 0 | `typecheck-main.log` · `typecheck-branch.log` |
| `git merge-tree --write-tree origin/main HEAD` | 0 | 충돌 없음 | `merge-tree.log` |
| `pnpm run check:pr` | 1 | PASS 4 · FAIL 1 (lint) | `check-pr.log` |
| `gh pr checks 603` | 0 | pass 6 · skipping 1 (heavy-cloud) | `pr-checks.log` |

빨강일 때 실패 값(main): 복원된 currencyCode `null` · 새로고침 뒤 할인 단가 `10493.25` · 옛 형식 장바구니는 draft order 를 조회하지 않음 · 주문 할인 `4721.85` · USD `14.9985`.

`check:pr` 의 lint FAIL 은 이 가지와 무관하다. `apps/anchor/src/stubs/tauri-core.ts`(5건) · `tauri-plugins.ts`(32건) 에 원래 있던 no-unused-vars 오류다. 이 가지는 두 파일을 건드리지 않았다(`git diff origin/main --stat -- apps/anchor/src/stubs` = 0줄). PR CI 는 초록이다.

**미검증**: 실제 POS iPad 와 개발 서버에서의 새로고침 실기. 옛 형식 장바구니를 실제 SDK 로 조회하는 경로도 시험에서는 스텁으로만 돌렸다.

## Kyu 실기 (PR 본문에도 있음)
개발 서버에 배포한 뒤 POS iPad 에서 확인한다.
1. IDR 상품을 담고 15% 품목 할인을 준다.
2. 화면을 새로고침한다.
3. 단가 · 합계 · 현금 "정확한 금액"에 소수가 없으면 정상이다.
4. 주문 전체에 15% 할인을 주어도 소수가 없어야 한다.

## 이연 순증감: −1
- **끝낸 미룬 것: 3건**
  1. #597 "새로 미룬 것 1": 복원 장바구니의 currencyCode
  2. M0-1217-G nit 4: 주문 단위 할인 통화
  3. M0-1217-G nit 1: store 행동 시험(실제 slice 를 돌려 저장/복원 · 할인을 확인)
- **새로 미룬 것: 2건**
  1. 주문 상세 `components/order/summary` 와 영수증 `hooks/printer/usePrinterService.ts` 의 `orderDiscountAmount` 호출에 주문 통화 넘기기. 끝난 주문의 주문 할인 표시가 아직 2자리다(파일 주인 범위 밖).
  2. anchor `src/stubs/tauri-*.ts` 의 lint 오류 37건 때문에 `check:pr` 이 FAIL 로 나온다(원래 있던 것 · 범위 밖).
- 순증감 = 2 − 3 = **−1**

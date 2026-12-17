R0-1217-Z · storeport #603 APPROVE blocker 0 nit 2 · 본 head 0fb913a75a8c3deba7fa7b5ca34da7a6f70fbac3

**쉬운 말 결론**
1. 새로고침해도 소수 원이 사라진다. IDR 장바구니는 통화를 기억하고, 단가 10,493 · 합계 31,479 · 현금 정확한 금액 31,479 · 주문 15% 할인 4,722 가 모두 정수 원이다.
2. 통화를 모를 때는 예전 계산 그대로다(main 과 198쌍을 비교해 차이 0건). USD 는 예전처럼 2자리이고 센트로 반올림한다(14.9985 → 15.00). 할인이 합계를 넘는 경우는 0건이다.
3. 옛 형식 장바구니도 품목 그대로 잘 되살아난다. 통화는 draft order(없으면 region)에서 채운다. 재시도 중에 캐셔가 상품을 담아도 장바구니를 덮어쓰지 않는다.

- PR 리뷰 주소: https://github.com/CuriocityDevAi/storeport/pull/603#pullrequestreview-6383857022
  - COMMENT 리뷰다. 같은 계정이라 APPROVE 가 "Can not approve your own pull request" 로 거부됐다.
  - 본문 첫 줄은 `판정: APPROVE` 이고, commit_id 는 0fb913a7… 다.
  - 올리기 전과 올린 뒤에 리포 `CuriocityDevAi/storeport` · PR 603 · `storeport/pull/603` 을 확인했다.
- 리뷰 시작 때 head 를 다시 확인했다. 대상 `0fb913a75a8c` 그대로였고 바뀌지 않았다.
- 코드는 고치지 않았다.
- 시험은 scratch 의 새 워크트리(detached)에서 돌렸고, 끝난 뒤 워크트리를 지웠다. POS · 개발 서버 · Railway 는 건드리지 않았다.

## 실측 (로그: /Users/kyu.lee/.hub-runner/reports/r0/R0-1217-Z/logs/)
| 명령 | 종료 | 합계 | 로그 |
|---|---|---|---|
| `node --test apps/anchor/tests` | 0 | tests 36 · pass 36 · fail 0 | full.log |
| `node --test apps/anchor/tests/utils/pos/pricing/restored-cart-currency.test.ts` | 0 | 8/8 | new.log |
| `pnpm --filter anchor typecheck` | 0 | error TS 0 | tc.log |
| `npx eslint` 바뀐 4파일 | 0 | — | eslint.log |
| 망가뜨리기: `orderDiscountAmount` 의 반올림 줄 → `return raw;` (scratch · 되돌림 · 커밋 없음) | 1 | pass 5 · fail 3 (IDR 4,722 · USD 15 · 장바구니 화면) | break.log |
| `git merge-tree --write-tree origin/main HEAD` | 0 | 충돌 없음 | mt.log |
| `gh pr checks 603` | 0 | pass 6 · skipping 1 (heavy-cloud) | checks.log |
| `git diff origin/main...HEAD -- sync.slice.ts` | 0 | 0줄 (서버로 가는 데이터 무변경) | — |
| 경계값 scratch 스크립트 (통화 없음 main 비교 198쌍 · IDR/USD × percent/amount × 0~150) | 0 | 차이 0 · 합계 초과 0 · 소수 남음 0 · 100% → 합계 · 합계 0 → 0 | (콘솔) |
| 재시도 scratch 시험 3개 (SDK 3초 늦게 준비 · 재시도 중 상품 담기 · SDK 끝내 없음) | 0 | 3/3 | retry.log |

- 설치: `pnpm install --frozen-lockfile --prefer-offline` → exit 0.
- `check:pr` 는 돌리지 않았다(리뷰만 하는 작업). M2 리포트에 따르면 lint FAIL 은 원래 있던 stubs 오류다.

## nit
1. 새 시험이 고정하지 않는 것이 있다.
   - 통화를 넘긴 경우의 100% · 고정 금액 · 합계 0 경계값.
   - 재시도 경로(SDK 가 처음에 오류를 냄).
   - 둘 다 scratch 로 초록임을 확인했다. 시험 파일로 옮기면 좋다.
2. 재시도 창은 약 8초(2초 × 5번)다.
   - SDK 가 이보다 늦게 준비되면, 옛 형식 장바구니는 다음 상품을 담을 때까지 2자리로 계산한다.
   - 이것은 예전 동작이고, 옛 장바구니에서 한 번만 생기는 일이다.

**미검증**: 실제 iPad 에서 새로고침하는 실기. 머지 뒤 Kyu 가 확인한다.

## 이연 순증감: +1
- 새로 미룬 것 1건: nit 1(경계값 · 재시도 시험을 시험 파일에 고정).
- nit 2 는 그냥 둬도 되는 것이라 미룬 것으로 세지 않았다.
- 이번에 끝낸 미룬 것: 0건.
- 순증감 = 1 − 0 = **+1**

M2-1217-D · 착지 · storeport PR #595 · POS 원본 수정 2개를 수작업으로 따라간 뒤 upstream 4곳 last_rebase 갱신 → pre-push 훅 통과, push·PR 완료 (머지 안 함)

**쉬운 말 결론**
1. push 막힘은 **이 PR 가지에서는 풀렸다**. 훅 판정 4곳 모두 fresh · 실제 `git push` 2회 모두 pre-push 훅 통과(exit 0, --no-verify 안 씀). main 은 PR #595 가 머지돼야 풀린다(그 뒤 #588·#594 도 풀림).
2. 이중 탭은 **고쳐졌다**(같은 틱 두 번 탭 → 결제 기록 1회 · 시험 3/3). 할인 소수 원은 **반만**: 가격 계산 함수가 IDR 을 넘기면 12,345−15% → 10,493(정수 원)이 되고, 통화를 안 넘기면 upstream 과 똑같이 2자리(센트)로 반올림한다. 그런데 **지금 장바구니 호출처는 통화를 넘기지 않아** POS 화면의 IDR 10,493.25 는 이 PR 만으로는 그대로다(장바구니 상태에 통화가 없음 · 발부 파일 목록 밖이라 손대지 않음).
3. 오케가 할 일: PR #595 R0 리뷰 → CI 초록이면 머지. 후속 티켓 1건 발부 권장 — "장바구니 할인 호출처에 통화(IDR) 전달 + 50654110 나머지(soldDiscountPerUnit · cashChange · subtotal) + anchor test 스크립트/CI 편입".

## 1. 우리 위치 (파일:줄 · 수정 전 기준)
- 50654110 → `apps/anchor/src/utils/pos/pricing/index.ts:27` (`discountPerUnit`) · `:39` (`applyDiscountToUnitPrice`)
- 0160aee4 → `apps/anchor/src/components/order/record-payment-dialog/hooks.ts:34` (`handleConfirm` · state 만 있고 ref 가드 없음)
- 사용처(무수정): `context/cart/slices/items.slice.ts:148` · `context/cart/slices/metadata.slice.ts:62` (applyDiscountToUnitPrice) · `components/order/summary/index.tsx:34` · `components/checkout/cart-items/variant-dialog/hooks.ts:141` · `hooks/printer/usePrinterService.ts:157` (discountPerUnit) · 참고: `calculations.slice.ts:96` 은 같은 이름의 지역 변수(함수 아님)
- 호출 버튼: `record-payment-dialog/index.tsx:83` `onClick={handleConfirm}`

## 2. 건드린 파일 (storeport · 가지 M2-1217-D · 커밋 fc42d61 · 15637db · aacab48)
- `external-refs/{agilo-medusa-pos-starter,medusa-dtc-starter,narisolutions-medusa-plugin-pos}/README.md` (fc42d61 그대로)
- `external-refs/narisolutions-medusa-pos/README.md` — last_rebase 2026-11-04→2026-12-17 · "미갱신" 행 유지 + 아래 "50654110 · 0160aee4 수작업 반영 · PR #595" 행 추가
- `apps/anchor/src/utils/pos/pricing/index.ts` — 최소 단위 반올림 · currencyExponent/toMinorUnits/fromMinorUnits · `import type`
- `apps/anchor/src/components/order/record-payment-dialog/hooks.ts` — useRef + runOnce
- `apps/anchor/src/components/order/record-payment-dialog/submission-guard.ts` (새 · 목록에 없던 파일 — hooks.ts 옆 헬퍼, 시험 가능하게 분리 · 아래 선택지 2)
- `apps/anchor/tests/utils/pos/pricing/pricing.test.ts` (새) · `apps/anchor/tests/components/order/record-payment-dialog/hooks.test.ts` (새)
- 안 건드림: `scripts/upstream-tracking-check.sh` · `.husky/*` · #588/#594 파일(겹침 0 확인 · `gh pr view 588/594 --json files`) · feature-map.yaml(`apps/anchor/**` 이미 infra.anchor-envelope 로 커버)

## 3. 빨강 → 초록 (실제 명령 · 종료 코드)
- `node --test apps/anchor/tests/utils/pos/pricing/pricing.test.ts` 수정 전 → **exit 1** · tests 9 · pass 3 · fail 6 ("unit price 10493.25 is not a whole rupiah" · 0.85≠1 · 31479.75≠31479 · 13.491≠13.49 · 헬퍼 없음 2)
- `node --test …/record-payment-dialog/hooks.test.ts` 수정 전 → **exit 1** · tests 3 · fail 3 (guard 모듈 없음 · hooks.ts ref 가드 없음)
- 수정 후 `node --test apps/anchor/tests` → **exit 0** · tests 12 · pass 12 · fail 0
- (첫 빨강 시도는 `@/types/utils` 런타임 import 로 로드 실패 → `import type` 으로 바꿔 진짜 단언 빨강 확보)

## 4. 15% 할인 단가 전/후
| 입력 | 전 | 후 (통화 "IDR") | 후 (통화 미지정 = 지금 호출처) |
|---|---|---|---|
| IDR 12,345 −15% | 10,493.25 | 10,493 (할인 1,852) | 10,493.25 (변화 없음) |
| 14.99 −10% | 13.491 | — | 13.49 |
| 12,345 −15% × 3 | 31,479.75 | 31,479 | — |
| 0% / 100% / 1원 / 99,999,999 | — | 12,345 / 0 / 1 / 84,999,999 | — |

## 5. 훅 · 회귀
- `bash scripts/upstream-tracking-check.sh` → 4 fresh (0일) · **exit 0**
- `git push -u origin M2-1217-D` → **exit 0** (pre-push: upstream-tracking PASS · dispatch 0 violations · `pnpm -r test`: commerce-core 93 suites / 1136 pass 1 skip · customer-display 696 · receipt-lines 50 · event-contracts 21 · receipt-view-model 15 · 실패 0)
- `git push` (aacab48) → **exit 0**
- `cd apps/anchor && pnpm typecheck` → exit 0 · `npx eslint` (변경 파일 + tests) → exit 0
- 커밋 pre-commit: naming-check PASS · lint-staged prettier
- PR #595 CI: 리포트 시점 "no checks reported" — **미확인**

## 6. 선택지 · 채택 · 이유 (PR 본문에도 기재)
1. IDR 반올림: (A) 호출처까지 통화 전달 (B) 유틸에 통화 인자 + 미지정 시 upstream 동일 2자리 (C) 기본 0자리 → **B**. A 는 장바구니 상태 변경이라 발부 파일 목록 밖 · C 는 2자리 통화 회귀.
2. 이중 탭: (A) hooks.ts 안에 ref 직접(upstream 그대로) (B) 순수 `runOnce` 헬퍼 분리 → **B**. anchor 에 React 렌더 시험 기반이 없어 헬퍼를 직접 시험 · 동작은 upstream 과 동일.
3. 시험 러너: (A) anchor 에 vitest 추가 (B) `node --test`(내장) → **B**. A 는 package.json·lockfile(범위 밖) · B 는 의존성 0. 단점: anchor 시험이 아직 `pnpm test`/CI 에 안 걸림.

## 7. 미검증
- 실제 POS 화면 현금 정확 결제 · 실기기 이중 탭 · PR #595 CI 결과
- 호출처에 통화가 연결되기 전까지 POS 화면의 IDR 소수 원 해소 (코드상 미해소 확인 — 호출처가 통화를 안 넘김)

## 8. 제안 (PR 본문 "제안" 칸 · 정책 변경 없음)
참조용(adopt 아님)은 경고만 · fork 대상만 차단 · pre-push 대신 CI 경고 + 주간 티켓 · `last_checked` 와 `last_rebase` 구분.

## 9. 이연 순증감
- 끝낸 미룬 것 1 (M2-1217-B 의 50654110·0160aee4 따라가기 + narisolutions-medusa-pos 미갱신)
- 새로 미룬 것 2 (① 장바구니 호출처 통화 전달 + 50654110 나머지 soldDiscountPerUnit·cashChange·subtotal ② anchor test 스크립트/CI 편입)
- 순증감 = 2 − 1 = **+1**

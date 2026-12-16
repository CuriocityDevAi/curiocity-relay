R0-1217-F · storeport #595 · APPROVE · blocker 0 · nit 6 · 본 head aacab48e45d56fb425377342c596275eb8fdaa12

**쉬운 말 결론**
1. 기존 금액은 정수 원 가격 + 정수 % 할인(예: 12,345 −15% → 10,493.25)에서 **전과 똑같다**. 바뀌는 건 소수 셋째 자리 이하가 생기던 입력(12.5% · 33.33% · 정액 0.333 등)뿐이고, 둘째 자리로 반올림된다. upstream 과 같은 동작이다.
2. 이중 탭은 **고쳐졌다**. 같은 틱에 두 번 누르면 1회만 실행되고, 실패한 뒤에도 다시 누를 수 있다. 할인 소수 원은 **함수만 고쳐졌다**. IDR 을 넘기면 10,493이 되지만 장바구니 호출처가 아직 통화를 넘기지 않아, POS 화면의 10,493.25 는 후속 작업에서 풀린다.
3. STALE 은 **풀린다**. PR 가지에서 4곳 모두 fresh · 종료 0 · CI 전부 초록이다. 머지하면 main 이 풀린다.

- PR 리뷰: https://github.com/CuriocityDevAi/storeport/pull/595#pullrequestreview-6380879317. COMMENT 리뷰로 올렸다. 같은 계정이라 APPROVE 가 막혔고, 본문 첫 줄에 `판정: APPROVE` 를 적었다. 리포 `CuriocityDevAi/storeport` · #595 · commit_id aacab48 은 올리기 전에 한 번, 올린 뒤 API 로 한 번 더 확인했다.
- 착수 시 head 는 `gh pr view` 로 확인했고 aacab48 이다. 대상과 같다.

## 1. upstream 대조 (narisolutions/medusa-pos)
| upstream | #595 | 판정 |
|---|---|---|
| [50654110](https://github.com/narisolutions/medusa-pos/commit/50654110277183c61e643267b3467de011df119f) discountPerUnit: 가격을 먼저 round 하고, 할인 = round(원가 − 가격) | 같은 순서 · `roundToMinorUnit(…, currency)` | 같음. 통화를 안 주면 2자리(upstream 과 동일), IDR 이면 0자리 |
| 50654110 applyDiscountToUnitPrice = round(원가 − 할인) | 같음 + `Math.max(0, …)` 유지 | 결과 동일 |
| 50654110 soldDiscountPerUnit · cashChange · subtotal · useCashTender | 미반영 | 후속 |
| [0160aee4](https://github.com/narisolutions/medusa-pos/commit/0160aee4837ce4993cc12cd271a87a69361510a2) ref 가드 · finally 에서 해제 | `submission-guard.ts` 의 `runOnce` 헬퍼로 분리 | 같은 의미 |

## 2. 회귀 표 (통화를 안 넘기는 기존 호출처 = 옛 main 함수 vs PR 함수)
- 방법: 임시 사본에서 옛 pricing 과 새 pricing 을 node 로 함께 불러 비교했다. 기준가 12개 × 할인 20개 = 240쌍이다.
- 결과: **같음 168 · 달라짐 72**. 정수 원 기준가 + 정수 % 할인 조합은 전부 같다.

| 입력 | 전 단가 | 후 단가 |
|---|---|---|
| 12,345 −15% | 10,493.25 | 10,493.25 (같음) |
| 12,345 −12.5% | 10,801.875 | 10,801.88 |
| 12,345 −33.33% | 8,230.4115 | 8,230.41 |
| 9,999 −12.5% | 8,749.125 | 8,749.13 |
| 12,345 −99% | 123.45000000000073 | 123.45 |
| 12,345 −정액 0.333 | 12,344.667 | 12,344.67 |
| 14.99 −10% | 13.491 | 13.49 |

- 할인 입력은 `Number()` 로 받는다(discount-dialog/index.tsx:75 부근). 그래서 소수 % 도 들어올 수 있다. 하지만 바뀌는 값은 모두 IDR 현금으로 맞출 수 없던 값이라 blocker 가 아니다.

## 3. IDR 경계 (currency="IDR")
아래 경우 모두 단가 + 할인 = 원가가 성립했다.
- 12,345 −15% → 10,493 + 1,852
- 0%
- 100% → 0
- 1원 −15%
- 999,999,999 −15%
- 정액 할인이 원가보다 큼 → 0 + 12,345
- 정액 1,000
- 33.33%
- 수량 3

1원 −50% 는 가격을 half-up 으로 반올림해서 할인 0 이 된다. upstream 과 같은 동작이라 nit 으로 남겼다.

## 4. 이중 탭 (runOnce 직접 실행)
- 같은 틱에 2회 → 실행 1회
- async throw · sync throw 뒤 ref=false → 재시도가 실행된다
- 결제 방법 미선택 early return 도 finally 에서 해제된다
- ref 는 useRef 라 다이얼로그를 다시 열면 새 값으로 시작한다

## 5. STALE 해소 · 훅
- `bash scripts/upstream-tracking-check.sh` (PR 가지 임시 사본) → 4곳 모두 `last_rebase=2026-12-17 · 0일 (fresh)` · **exit 0**
- 근거 표본 (gh api · git):

| upstream | 실측 | README 기재 | 판정 |
|---|---|---|---|
| Agilo/medusa-pos-starter | 11-04 이후 커밋 0 · 마지막 push 01-28 | 같음 | ✓ |
| narisolutions/medusa-plugins | 커밋 0 · 마지막 push 10-19 | 같음 | ✓ |
| narisolutions/medusa-pos | 커밋 44 · HEAD 877c2847 = v0.10.1 | 같음 | ✓ |
| medusajs/dtc-starter | 커밋 21(머지 포함) / 18(머지 제외) | 19 | 숫자만 어긋남 · 내용(2.24.2 · Next 16.5.1 · middleware fix) 일치 → nit |

- 훅을 건너뛴 흔적: 커밋 메시지에서 `no-verify|skip|HUSKY` 를 grep → 0건(exit 1). `.husky/pre-push` 는 `upstream-tracking-check.sh || exit 1` 로 확인했다.

## 6. 시험 합계 (실행 명령 · 종료 코드)
| 명령 | 종료 | 합계 | 리포트 대조 |
|---|---|---|---|
| `node --test apps/anchor/tests` | 0 | 12/12 pass | 일치 |
| `pnpm -r --if-present test` | 0 | commerce-core 93 suites / 1136 pass 1 skip · customer-display 696 · receipt-lines 50 · event-contracts 21 · receipt-view-model 15 | 일치 |
| anchor `pnpm typecheck` | 2 | 146 오류 | 아래 참고 |

- typecheck 의 146 오류는 내 임시 사본(오프라인 설치)의 환경 문제다. origin/main 소스로 바꿔 같은 환경에서 돌려도 같은 146 오류가 나왔고, 오류 집합이 동일하다. 이 PR 이 늘린 오류는 0이다. **로컬 초록은 미검증**이다.
- CI: ci-summary "✅ all green" (aacab48). route · changes-filter · markers-and-forbidden · heavy-mac-pos · heavy-mac-cd · feature-map-check 모두 성공이고, heavy-cloud 는 skip 이다.

## nit / 후속 (blocker 아님)
1. 장바구니 호출처에 IDR 을 전달해야 한다. 그 전까지 POS 화면의 10,493.25 는 그대로다.
2. soldDiscountPerUnit · cashChange · subtotal 이 아직 반영되지 않았다.
3. anchor `node --test` 가 pnpm test / CI 에 편입되지 않았다.
4. 1원 −50% 는 할인 0 이 된다(upstream 과 동일).
5. dtc-starter 커밋 수 표기가 실측과 다르다(19 vs 21/18).
6. `Math.max(0)` 은 upstream 에 없지만 남아 있어도 무해하다.

## 미검증
- 실제 POS 화면과 실기기 이중 탭은 보지 않았다.
- anchor typecheck 로컬 초록은 확인하지 못했다(환경 문제 · CI 는 초록).
- 실제 결제 · 배포에는 손대지 않았다.

## 비고
- 코드는 고치지 않았다. 시험은 scratchpad 의 detached worktree 에서만 했고, 끝난 뒤 `git worktree remove` 로 정리했다.
- 중간 PR 코멘트와 리포트 뼈대 push 는 하지 않았다. 러너 지시("리포트는 마지막에 한 번 · 지정 경로만")가 우선이다.
- 이연 순증감: 이번에 새로 미룬 것 0 · 끝낸 것 0 → **0**. nit 1–3 은 M2-1217-D 가 이미 미룬 항목이다.

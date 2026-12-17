M3-1217-L · 착지 · storeport PR #608 · 복원 장바구니 시험 경계값 · 재시도
- 새로고침으로 돌아온 장바구니의 끝 값(할인 100% · 합계보다 큰 고정 금액 · 합계 0)이 정수 원이고 음수가 아님을 시험 파일에 고정했다. USD 2자리도 같은 꼴로 넣었다.
- 서버에 통화를 묻는 요청이 1~2번 실패한 뒤 성공하면 통화가 채워지고, 5번 다 실패하면 장바구니만 돌아오고 통화는 모름으로 남는다. 이 두 경우를 가짜 타이머로 시험해 시험 시간은 늘지 않았다.
- 앱 코드는 바꾸지 않았다. 일부러 앱을 망가뜨려 보니 새 시험이 빨강이 되었다. CI 의 가벼운 검사는 초록이고, Mac 러너 검사 2개는 리포트를 쓸 때까지 대기 중이었다(미검증).

막힘 없음. 시험이 찾은 앱 버그 없음(skip 0).

## 한 일
- 리포 storeport · origin/main 65434d9 에서 가지 `M3-1217-L` · 워크트리 `~/curiocity-live/storeport-wts/M3-1217-L`
- 커밋 6a6ff96 · PR https://github.com/CuriocityDevAi/storeport/pull/608 (머지 안 함)
- 건드린 파일: `apps/anchor/tests/utils/pos/pricing/restored-cart-currency.test.ts` 하나(+258/−1 · 시험 8 → 19개 · 새 파일 없음)
  - 경계값 8개: IDR 주문 할인 100% · 품목 할인 100% · 33%(12,221.55→12,222) · 고정 2,500.4→2,500 · 고정 50,000→합계에서 멈춤 · 합계 0 장바구니(% · 고정) · `orderDiscountAmount` IDR 경계표 · USD 경계표
  - 재시도 3개(`mock.timers` 로 setTimeout 만 가짜): 1번 실패 후 성공 · 2번 실패 후 성공(1,999ms 에는 다시 묻지 않음 · 2,000ms 에 다시 물음 · 통화 저장됨) · 5번 다 실패(그 뒤로 더 묻지 않음 · 장바구니는 돌아옴 · 통화 null · 2자리 기본값 10,493.25)

## 실측 (로그 폴더: /private/tmp/claude-501/s/561457091538/scratchpad/)
| 명령 | 종료 코드 | 합계 | 로그 |
|---|---|---|---|
| `node --experimental-strip-types --test apps/anchor/tests/utils/pos/pricing/restored-cart-currency.test.ts` 1회차 | 0 | 19/19 통과 · fail 0 · skip 0 | file-run1.log |
| 같은 명령 2회차 | 0 | 19/19 통과 | file-run2.log |
| `node --experimental-strip-types --test 'apps/anchor/tests/**/*.test.ts'` (CI 와 같은 꼴 · 시험 파일 4개) | 0 | 47/47 통과 | all-anchor.log |
| `pnpm --filter anchor typecheck` | 0 | 오류 0 (tsconfig include 가 `src` 뿐 → 시험 파일은 타입 검사 밖) | typecheck.log |
| `pnpm --filter anchor test` | 0 | anchor 에 test 스크립트가 없어 아무것도 돌지 않음 → 위 node --test 로 대신 | anchor-test.log |
| `pnpm lint` | 0 | 오류 0 · 경고 14(이미 있던 것) | lint.log |
| 망가뜨리기 A: `CURRENCY_LOOKUP_ATTEMPTS = 1` (scratch · 되돌림) | 1 | fail 3 — 재시도 시험 3개 모두 빨강 | sab-retry1.log |
| 망가뜨리기 B: `orderDiscountAmount` 반올림 빼기 (scratch · 되돌림) | 1 | fail 9 — 새 경계값 4 · 재시도 2 · 기존 3 | sab-noround.log |
| PR CI `gh pr checks 608` | — | check · changes-filter · markers-and-forbidden · route 초록 · heavy-cloud 건너뜀 · **heavy-mac-pos · heavy-mac-cd 25분 넘게 대기(Mac 러너) → 미검증** | — |

## 선택지 · 채택 · 이유
- 선택지: (A) `node:test` 의 `mock.timers` 로 setTimeout 만 가짜로 / (B) 재시도 간격을 주입할 수 있게 앱 코드 고치기 / (C) 실제로 10초 기다리기.
- 채택: A. 이유: 앱 코드를 건드리지 않고(파일 주인 범위 안) 시험 시간도 늘지 않는다. setImmediate 는 진짜로 두어 promise 사슬만 흘려보낸다.
- 경계값에는 소수가 생기는 값(33% · 2,500.4 · 10.006)을 일부러 넣었다. 100% · 합계 0 만 넣으면 반올림을 빼도 초록이라 회귀를 잡지 못한다.

## 남은 것
- heavy-mac-pos · heavy-mac-cd 결과는 오케가 머지 전에 확인해야 한다(Mac 러너 대기열). 이번 변경은 시험 파일 하나뿐이다.

## 이연 순증감
- 끝낸 것: R0-1217-Z nit 1 (−1) · 새로 미룬 것: 0 → **순증감 −1**

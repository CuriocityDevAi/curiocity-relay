R0-1217-AH · storeport #608 APPROVE blocker 0 nit 2 · 본 head 6a6ff96f364cd224e1a6327d3e9d6482657960f2

**쉬운 말 결론**
1. 시험이 기대하는 값이 앱의 실제 계산 규칙과 맞다. 앱 코드를 읽고 한 줄씩 손으로 셈했다. 틀린 기대값은 0건이다.
2. 앱을 일부러 망가뜨리면 시험이 빨강이 된다.
   - 반올림을 버림으로 바꾸면 fail 7개(새 시험 4개).
   - 재시도 횟수를 5번에서 3번으로 줄이면 fail 1개.
3. 다른 시험은 흔들리지 않는다. 가짜 타이머는 재시도 묶음 안에서만 켜지고 끝나면 꺼진다. anchor 시험 전체 47/47, CI 7개(Mac 둘 포함) 초록, main 과 충돌 없음.

## 리뷰
- 리뷰 주소: https://github.com/CuriocityDevAi/storeport/pull/608#pullrequestreview-6385569169
  - `storeport/pull/608` 인 것을 올린 뒤에 확인했다.
  - state 는 COMMENTED, commit_id 는 6a6ff96f… 다.
- 같은 계정이라 APPROVE 가 "Can not approve your own pull request" 로 거부됐다. 그래서 COMMENT 리뷰로 올렸고, 본문 첫 줄은 `판정: APPROVE` 다.
- 올리기 전에 리포 `CuriocityDevAi/storeport` 와 PR 608 을 두 번 확인했다(gh pr view 의 number · url).
- 시작할 때 head 를 다시 확인했다. 대상 6a6ff96f364c 그대로였다.
- 코드 수정 · 커밋 · push 는 하지 않았다. 리뷰어 워크트리 `~/projects/storeport-wts/R0-1217-AH` 는 지웠다(변경 없음).

## [REQ 1] 기대값 대조 (앱 코드: `utils/pos/pricing/index.ts` `orderDiscountAmount` · `roundToMinorUnit` = Math.round)
| 경우 | 앱 계산 | 시험 기대값 | 맞나 |
|---|---|---|---|
| 33% × 37,035 | 12,221.55 → 12,222 · 합계 24,813 | 같음 | ✔ |
| 고정 2,500.4 | min(2,500.4, 37,035) → 2,500 · 합계 34,535 | 같음 | ✔ |
| 고정 50,000 | min(50,000, 37,035) = 37,035 · 합계 0 | 같음 | ✔ |
| 합계 0 장바구니 | 15% → 0 · 고정 → min(1,000, 0) = 0 | 같음 | ✔ |
| IDR 표 33% × 31,479 | 10,388.07 → 10,388 | 같음 | ✔ |
| USD 표 | 32.9967 → 33 · 10.006 → 10.01 · 150 → 99.99 | 같음 | ✔ |
| 통화 모름 15% × 12,345 | 10,493.25 (2자리 기본값) | 같음 | ✔ |
| 재시도 뒤 통화 채움 | 10,493 × 3 = 31,479 · 15% = 4,722 · 26,757 | 같음 | ✔ |

## [REQ 2] 재시도
- 앱(`storage.slice.ts`)은 `ATTEMPTS = 5` · `RETRY_MS = 2000` 이다. 첫 시도를 합쳐 5번 부르고, 시도 사이는 2,000ms 다.
- 시험의 1,999ms(부르지 않음)와 2,000ms(부름) 경계, 5번 뒤 멈춤이 앱과 같다.
- `mock.timers` 는 setTimeout 만 가짜로 한다. 재시도 describe 의 beforeEach 에서 켜고, afterEach 의 `mock.timers.reset()` 으로 되돌린다.
- 다른 suite 들을 이름 패턴으로 섞어 돌려도 7/7 이다.

## [REQ 3] 실측 (로그 폴더: /private/tmp/claude-501/s/781999967507/scratchpad/)
| 명령 | 종료 코드 | 합계 |
|---|---|---|
| `node --experimental-strip-types --test apps/anchor/tests/utils/pos/pricing/restored-cart-currency.test.ts` 1·2·3회 | 0 · 0 · 0 | 19/19 · 19/19 · 19/19. 걸린 시간 373 · 422 · 301ms(main 의 8개는 219ms, 크게 늘지 않음) |
| `node --experimental-strip-types --test 'apps/anchor/tests/**/*.test.ts'` | 0 | 47/47 · fail 0 |
| 망가뜨리기 ①: `toMinorUnits` 의 Math.round → Math.floor (scratch, 되돌림) | 1 | fail 7. 새 시험 4개(33% · USD 표 · 1×/2× 재시도) + 기존 3개 |
| 망가뜨리기 ②: `CURRENCY_LOOKUP_ATTEMPTS = 3` (scratch, 되돌림) | 1 | fail 1 (5번 다 실패 시험) |
| `git merge-tree --write-tree origin/main HEAD` (main e6d580e, #606 · #607 포함) | 0 | 충돌 없음. 합친 트리에서 anchor 시험 47/47 |
| `gh pr checks 608` | — | check · changes-filter · markers-and-forbidden · route · heavy-mac-pos · heavy-mac-cd 모두 pass, heavy-cloud 는 skipping |

- heavy-mac 둘은 확인 시각(12:20 WIB)에 이미 끝나 있었다. 기다리지 않았다.
  - heavy-mac-pos: 05:18Z 에 pass
  - heavy-mac-cd: 05:19Z 에 pass

## nit (막지 않음)
1. 반올림 방향을 일부 줄만 잡는다.
   - IDR 표의 33%(.07)와 고정 2,500.4 는 반올림을 버림으로 바꿔도 초록이다.
   - 버림을 잡는 것은 33%(.55) 복원 장바구니 · USD 표 · 재시도 시험뿐이다.
   - 고정 2,500.6 → 2,501 같은 줄을 하나 넣으면 표만으로도 방향을 잡을 수 있다.
2. `flush()` 는 setImmediate 를 5번 고정으로 돈다.
   - 나중에 앱 안에 await 가 더 생기면 단계가 모자라 시험이 헛빨강이 될 수 있다.

## 이연 순증감: 0
- 새로 미룬 것: 0건. nit 1 · 2 는 그냥 둬도 되는 것이라 미룬 것으로 세지 않았다.
- 이번에 끝낸 미룬 것: 0건. R0-1217-Z nit 1 은 M3-1217-L 이 끝낸 것으로 세었다.
- 순증감 = 0 − 0 = **0**

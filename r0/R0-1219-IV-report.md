R0-1219-IV · relay #434 APPROVE · blocker 0 nit 1 · 범용 5항 통과 1/해당 없음 4 (빠짐 0) · 본 head b1cc2fb984c479162573fc9e063b4ed0b4c37c3a

**쉬운 말 결론**
1. 정말 되나: 된다. 대화 링크로 온 장바구니의 QR 도 가짜 은행에 금액과 [돈 냈어요] 단추로 나온다. 단, 견본 자료로 본 것이고 진짜 폰에서 끝까지 눌러 보지는 않았다.
2. 전과 똑같은가 · 안전한가: 보통 장바구니와 POS 쪽은 전과 같다. 진짜 QR 모양에는 결제 단추가 없고 알림도 0 이다.
3. 머지해도 되나: 된다. 다만 머지만으로는 폰에 안 보인다. 켜져 있는 설계심을 껐다 켜야 한다.

**Kyu 확인 항목**: 설계심 — 머지하고 다시 켠 뒤, 폰에서 링크 → QR → 같은 브라우저의 `/sim-pay` → [돈 냈어요] → 결제 완료.

## 리뷰 주소
https://github.com/CuriocityDevAi/curiocity-relay/pull/434#pullrequestreview-6522142518

- 올리기 전에 리포 이름 · PR 번호 · head 를 두 번 확인했다. 올린 주소는 `curiocity-relay/pull/434` 가 맞다.
- 같은 계정이라 COMMENT 리뷰이고, 본문 첫 줄은 `판정: APPROVE`.

## 물음 넷
| 물음 | 결과 |
|---|---|
| 1 링크 장바구니의 금액 · 단추 | 나온다. 누르면 그 번호로 알림 1번 (wing · one-shop 둘 다). 규칙은 storeport main 의 가짜 결제사(`apps/wing/e2e/fake-xendit.cjs`)가 짓는 글자와 맞다 |
| 1 보통 장바구니 · POS | 전과 같다. 옛 시험 · 옛 자료를 새 코드에 돌려 30 통과 · 0 실패 |
| 2 규칙이 설정에만 | 그렇다. 코어에 더해진 줄에 앱 이름 · QR 글자 모양 0. 헌장 합계 36 → 36 |
| 3 진짜 QR 모양 | 단추 없음 · 억지로 눌러도 409 · 알림 0 |
| 4 머지 뒤 바뀌는 길 | 상시 폴더(`~/curiocity-live/sim-always-on/relay`)가 새 main 을 받은 뒤 `ds chat off` → `ds chat on` |

4번 덧붙임: 지금 가짜 은행(8389)은 주문 대화 설계심(`sim-up.mjs --keep talk-to-order`)이 12-27 21:34 에 띄운 것이다. 설정을 시작할 때 한 번만 읽으므로 폴더가 새로워져도 저절로 바뀌지 않는다. 끄고 켜지는 않았다.

## 돌린 것
시험 명령 = `node --test --test-concurrency=1 sim/core/fakes/__tests__/pay.test.mjs sim/core/fakes/__tests__/adapters.test.mjs`

| 무엇 | 종료 | 합계 |
|---|---|---|
| head 그대로 | 0 | 31 통과 · 0 실패 |
| `pay.mjs` 되돌림 | 1 | 26 통과 · 5 실패 |
| 설정 둘 되돌림 | 1 | 29 통과 · 2 실패 |
| 설정 둘을 "아무 QR 이나" 로 | 1 | 29 통과 · 2 실패 |
| 옛 시험 · 옛 자료 + 새 코드 | 0 | 30 통과 · 0 실패 |
| `node --test sim/verify/one-shop-adapter.test.mjs` | 0 | 9 통과 · 0 실패 |
| `bash scripts/sim-charter-check.sh --mode report` | 0 | head 36 · 바탕 36 |
| `bash scripts/sim-schema-check.sh --mode enforce` | 0 | 위반 0 |
| `git merge-tree --write-tree HEAD origin/main` | 0 | 충돌 없음 |

- 첫 시험 실행은 내 셸 실수로 종료 127(시험이 안 돌았음)이었다. 위 숫자는 다시 돌린 것이다.
- PR CI: sim-unit · charter · dup-gate · toy · result 초록. sim-e2e 는 건너뜀.
- 진짜 AI · 진짜 결제 · 진짜 메시지 0. 바깥 호출은 GitHub(읽기 · fetch · 리뷰 1건)뿐이다.

## nit 1
- 스키마의 `match` 는 `^(.+)$` 처럼 아무 글자나 받는 규칙도 통과시킨다. 지금 두 어댑터는 시험이 잡는다. 새 어댑터는 자료에 "진짜 QR 모양" 견본을 넣어야 잡힌다.

## 미검증
- 진짜 서버 묶음과 폰에서 링크 → QR → [돈 냈어요] → 완료까지.
- 타입 검사 · lint 는 따로 돌리지 않았다.

## 범용 5항
1. intake app 필드: 해당 없음
2. 레인 수: 해당 없음
3. whereOf: 해당 없음
4. 단계 사진: 해당 없음
5. 앱 이름 · 경로: 통과 (36 → 36)

이연 순증감: 0 (폰 확인은 M1-1219-GY 가 이미 +1 로 적었다)

코드 수정 0 · PR 가지에 push 0 · 리뷰용 워크트리는 지웠다.

R0-1219-DX · storeport #732 APPROVE · blocker 0 nit 3 · 본 head e14a472c393f8bfaeb9ac3b3b0c16982b43e130b

## 쉬운 말 결론
- 정말 되나: 된다. 로그인한 채 주문하면 남의 번호를 적어도, 번호를 비워도 그 계정에 남는다. 확인된 계정의 번호를 비회원이 적으면 그 계정에 붙지 않고, 그때의 계정만 서버가 적어 둔다.
- 전과 똑같은가/안전한가: 확인된 계정이 없는 번호의 비회원 주문은 전과 같다. 이 기록은 손님이 쓰거나 볼 수 없다.
- 머지해도 되나: 된다. 단, 판정할 때(21:54 WIB) CI 의 heavy-mac-cd · heavy-mac-pos 가 아직 도는 중이었다. 초록을 본 뒤 머지한다.

## 리뷰
- 주소: https://github.com/CuriocityDevAi/storeport/pull/732#pullrequestreview-6442559026 (리포 storeport · PR 732 를 올리기 전과 뒤에 확인)
- 같은 계정이라 COMMENT 리뷰로 올렸고 본문 첫 줄이 `판정: APPROVE` 다.

## P3 전/후 (직접 돌림 · 진짜 Postgres · Xendit 은 가짜 응답)
| 코드 | 시험 | 종료 코드 | 합계 |
| --- | --- | --- | --- |
| 전 1130b04f | 새 시험 파일에서 주인 관련 10개만 | 1 | 8 failed / 2 passed · P3 세 경우 모두 실패 |
| 후 e14a472c | 전체 31개를 셋으로 나눠 동시에 (8 + 1 + 22) | 0 · 0 · 0 | 31 passed / 0 failed |
| 후 e14a472c | 임시 시험 2개 (커밋 안 함) | 0 | 2 passed |

- "전"의 종료 코드 1 은 jest 의 실패 8개로 적은 것이다. 내 실행 스크립트는 `exit=0` 을 찍었는데, 로그 파일 이름을 구하는 명령의 코드를 찍은 실수였다. 그래서 위 판정은 모두 jest 합계 줄로 했다. "후"와 임시 시험의 0 도 실패 0개에서 나온 값이다.
- 첫 실행은 `bash scripts/it.sh m1-1219-o-wing-order` · 종료 코드 1 · 30 passed / 1 failed 였다. `--ignore-scripts` 로 설치해 Medusa 보안 패치가 빠진 내 탓이다. `node patches/apply.mjs` 뒤 그 시험은 통과했다.
- 다시 돌린 명령: `TEST_TYPE=integration:pos npx jest --runInBand --forceExit --runTestsByPath integration-tests/pos/m1-1219-o-wing-order.spec.ts -t <이름>`

## nit 3
1. 비회원 장바구니를 로그인 뒤 계정에 잇지 않고 결제하면 주문이 계정에 붙지 않는다(임시 시험으로 재현). Wing 은 로그인할 때 잇기를 부르지만, 그 호출이 실패하면 로그인만 된 채 남을 수 있다. 로그인을 여는 L8 에서 막아야 한다.
2. 이 PR 전에 적은 번호 때문에 계정에 붙은 옛 주문은, 이벤트가 다시 오면 `source: login` 으로 적힌다(코드로만 확인). 주인은 안 바뀐다. L5 에서 조심할 것.
3. PR 본문의 남은 일 두 가지(번호 없는 회원은 적립 안 됨 · 주인 없는 주문은 POS 에서 전화번호로 못 찾음)를 로그인 열기 전 일감으로 등록해야 한다.

## 미검증
- 다른 통합 시험 파일은 돌리지 않았다(CI heavy-mac-pos 몫). 최신 main 과 합친 상태로도 돌리지 않았다. main 쪽에서 바뀐 commerce-core 파일은 0개다.
- M0-1219-CM 리포트는 relay origin/main 과 러너 리포트 폴더에 없어서 읽지 못했다. PR 본문과 코드로 판정했다.

## 그 밖
- 진짜 AI · 결제 · 메시지 호출 0. 코드 수정 · PR 가지 push 0. 임시 워크트리 2개는 치웠다.
- 이연 순증감: +1 (새로 미룬 것 1 = nit 1 을 L8 로 · 끝낸 것 0). nit 3 의 두 가지는 PR 이 이미 적은 것이라 세지 않았다.
- Kyu 확인 항목: 로그인.

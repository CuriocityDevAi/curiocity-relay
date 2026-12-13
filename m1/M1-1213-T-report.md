# M1-1213-T · 완료(리뷰 · CI 대기) · fork PR #360 · head `86f598a8dc062e7d63fa58da5737ab71d1f12c1d`

**쉬운 말 결론**
- 손님이 번호만 넣고 `That's me` 를 안 누르면, POS 전화번호 칩 오른쪽에 `That's me` 버튼이 나타납니다. 캐셔가 한 번 누르면 손님 대신 확인됩니다.
- 실제 서버(#576)를 로컬에 띄워 확인했습니다. 결제 전에 눌러도, 결제 뒤에 눌러도 32,000 주문에 320 포인트가 쌓이고 손님 화면에 "Points earned!" 와 가린 번호가 나옵니다.
- **서버 #576 을 먼저 배포해야 버튼이 보입니다.** 이 PR 이 먼저 나가면 버튼 없이 지금처럼 동작합니다. 실제 iPad 확인은 아직입니다.

PR: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/360 · 15:44 기준 #576 은 아직 열려 있다.

## 대사표
`GET /admin/pos/registers/:id/snapshot` 의 `customer_flow` × 칩. 줄 번호는 `components/customer-display/CustomerPhoneStatus.tsx`.

| 서버 상태 | `actions` | 전 | 후 |
|---|---|---|---|
| `none` | `ask` | Ask phone (`:373`) | 그대로 |
| `entering` | `[]` | 파랑 번호 + 점 (`:393`) | 그대로 |
| `first_visit` · `confirming` | `confirm_for_customer` | 파랑 번호 / Awaiting confirm (`:393` · `:429`) | **노랑 `#2 · 0812-****-1234 · Waiting` + 버튼** (`:345` · `:146`) |
| `first_visit` · `confirming` | `[]` · 없음(옛 서버) · 다른 주문 | 파랑 | 그대로 · 버튼 없음 |
| `confirmed` · 캐셔가 대신 확인 | `reenter` | 검정 + 체크 (`:445`) | **초록 + 체크 + Confirmed by cashier** (`:456`) |
| `confirmed` · 그 밖(손님 · 캐셔가 직접 붙임) | `reenter` | 검정 + 체크 (`:445`) | 그대로 |
| `skipped` · `unconfirmed` | `ask_again` | Ask again (`:508` · `:534`) | 그대로 |

새로 읽는 값: `customer_flow.actions` 의 `confirm_for_customer` · `attached_customer.by`(확인한 주체).

## 버튼 표시 조건
| 경우 | 버튼 |
|---|---|
| 지금 연 주문 = 손님 화면의 주문, `actions` 에 `confirm_for_customer` (결제 전 · 뒤) | 보임 |
| 다른 주문 | 없음 |
| 확인 대기지만 손님 화면에 없음 (`actions` 가 빔) | 없음 |
| 옛 서버 (`actions` 가 없음) | 없음 |
| 입력 중 · 확인됨 · 건너뜀 | 없음 |
| 적립이 꺼진 매장 | 칩도 버튼도 없음 |

- 누르는 동안과 다시 조회가 끝날 때까지 비활성이다. 빠르게 두 번 눌러도 요청은 1개였다.
- 거절은 발부의 문구대로 한 줄 보이고 다시 조회한다.
- 버튼이나 Waiting 을 스스로 없애는 타이머는 없다.
- 오프라인에서 누르면 바로 실패한다. 나중에 혼자 전송되지 않는다.

## 스크린샷 (PR 본문에도 있음 · 시험 번호 · 가린 꼴)
리포 `e2e/screenshots/` 안:
1. 입력 중: `M1-1213-T-01-typing.png`
2. 확인 대기 + 버튼: `M1-1213-T-02-waiting.png`
3. 캐셔 확인 뒤: `M1-1213-T-03-confirmed-by-cashier.png`
4. 손님 화면: `M1-1213-T-04-cd-confirmed.png` · `M1-1213-T-05-cd-points-earned.png`

## 시험
| 명령 | 결과 |
|---|---|
| `npx playwright test --config e2e/cd-pos/playwright.config.ts m1-1213-t` (서버 #576 `92a06c4` · 로컬 임시 DB) | exit 0 · 3 / 3 |
| `npm run check:pr` | exit 0 · PASS 5 · FAIL 0 |
| 단위 시험 전체 (위 안에 포함) | 1558 통과 · 예상된 실패 6 · todo 3 |
| 새 단위 시험 | 28 / 28 |
| 주문 비교를 빼고 돌림 · 상태 이름만 보게 바꿔 돌림 | 1 실패 · 2 실패 (시험이 잡는다) |

e2e 3건: 결제 전 확인 → 결제 뒤 320 · 결제 뒤 확인 → 바로 320 · 누르는 사이 주문이 손님 화면을 떠남 → 실서버가 200 + `cd_released` 로 거절, 이유 한 줄, 버튼 사라짐.

- 순서 실수: 초안 PR 을 `check:pr` 보다 먼저 열었다. 바로 이어 돌려 초록이었고, 마지막 커밋에서도 다시 초록이다.

## 선택한 것
1. **초록색**: A `success` 토큰 / B 기존 `toast-success` / C 새 토큰 → **B**. `success` 는 이 앱에서 검정이라 손님이 누른 칩과 구분되지 않는다. 새 색은 늘리지 않았다.
2. **버튼 위치**: A 화면 6개를 각각 수정 / B 공용 칩 부품 안 → **B**. 결제 화면 파일을 건드리지 않는다.
3. **조회 간격**: A 그대로 10초 / B 확인 대기 중에만 1초 → **B**. 10초면 손님이 직접 눌러도 버튼이 최대 10초 남는다.

## 배포 순서
1. storeport #576 머지 · 배포
2. fork #360 머지 · POS 앱 갱신

## Kyu 실기 안내 (위 두 배포가 끝난 뒤)
준비: POS iPad 와 손님 iPad 를 켜고, 적립이 켜진 매장에서 계산대를 연다.

1. POS 앱 아래쪽 **Sell** 에서 상품 하나를 담고 **Checkout** 을 누른다.
2. POS 오른쪽 위의 **Ask phone** 을 누른다. 손님 iPad 에 숫자판이 나온다.
3. 손님 iPad 에 번호를 넣는다. POS 오른쪽 위 칩이 파란색이고 가운데 네 자리가 `****` 이면 정상이다. 이때 버튼은 없다.
4. 손님 iPad 에서 **OK** 만 누르고 멈춘다. **`That's me` 는 누르지 않는다.** 처음 쓰는 번호면 첫 방문 안내가 나오는데 거기서 멈춰도 된다.
5. POS 칩이 노란색 **Waiting** 으로 바뀌고 오른쪽에 검은 **That's me** 버튼이 나오면 정상이다. 기다려도 사라지지 않는다.
6. POS 의 **That's me** 를 한 번 누른다. 버튼이 사라지고 칩이 초록색 **Confirmed by cashier** 로 바뀐다. 손님 iPad 는 "Number confirmed!" 가 된다.
7. POS 에서 **Cash** 로 결제한다. 손님 iPad 에 "Points earned!" · 포인트(결제 금액의 1% 설정이면 32,000 → 320) · 가린 번호가 나온다.
8. 한 번 더: 결제를 먼저 끝내고 손님 iPad 에 번호를 넣은 뒤 OK 에서 멈춘다. POS 결제 완료 화면 오른쪽 위에 같은 버튼이 나오고, 누르면 바로 "Points earned!" 가 나온다.

참고: iPad 의 Sell 화면(상품 + 장바구니)에는 원래 번호 칩이 없다. 버튼은 Checkout · 결제 · 결제 완료 화면에서 보인다.

## 남은 것
- Kyu 결정 대기: 주문 10분이 지나고 결제까지 끝난 경우 매니저 PIN 이 필요하다. 지금은 "Over 10 minutes. Manager PIN needed." 만 보이고 PIN 입력은 없다.
- 새로 찾음(storeport): 결제 전 손님 화면 "Number confirmed!"(`WaitingPanel.tsx`)에는 가린 번호가 없다. 누구 앞인지는 결제 뒤 화면에서 보인다.
- 시험 캡처에서 손님 화면 왼쪽 칸(주문 내역 자리)이 거의 비어 있었다. 원인은 보지 않았다(`04` · `05` 스크린샷).

## 미검증
- 실제 POS iPad + 손님 iPad. 브라우저로만 봤다(가로 1280 · 세로 820 배치는 정상).
- 폭 768 미만의 장바구니 시트: 칩과 버튼이 한 줄에 다 안 들어갈 수 있다.
- `cd_released` 밖의 거절 이유와 403 · 404: 문구를 단위 시험으로만 확인했다.
- #576 이 없는 실제 옛 서버: 버튼이 안 뜨는 것은 단위 시험으로만 확인했고, e2e 가 건너뛰는 것은 돌려 보지 않았다.
- CI: 15:44 에 시작만 확인했고 기다리지 않았다.

## 이연 순증감
+1 (새로 미룬 것 2: 손님 화면 "Number confirmed!" 의 번호 · 폭 768 미만 배치 / 끝낸 것 1: #576 이 미룬 POS 버튼)

## 정리
개발/운영 DB · 8093~8098 · 실제 결제사는 쓰지 않았다(현금 결제만). 시험 서버(9013 · 8113 · 4513)와 임시 DB 는 껐고 지웠다.

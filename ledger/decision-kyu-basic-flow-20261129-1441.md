# Kyu 기본 흐름 실기 (2026-11-29 14:25~14:41 WIB · POS master 최신 localhost:8081 + 손님 화면 admin.meros.id 60ef61a0)

## 발견 (스크린샷은 각각 한 장 안에서만 판정)

| # | 내용 | 소유 | 문서화 | 구현 | 실기 |
|---|---|---|---|---|---|
| 1 | 14:25 — Hand over 안 된 옛 주문 #226 이 새 주문 #236 의 손님 화면·번호 칩을 차지. Kyu 14:41: 결제를 진행하니 번호 입력 화면이 나왔고 새로 입력한 정보로 갱신된 것으로 보임(추정) — 포인트 자동 오귀속은 아닌 듯 | M0 점유 규칙(storeport#495) · R0-1129-Q 재현 검증 | 이 파일 | 미완 | — |
| 2 | 14:27 — Orders 에서 Hand over 시 빨간 Console Error "React does not recognize the `testID` prop on a DOM element" (fork#310 부작용 추정) | M3 | 이 파일 | 미착수 | — |
| 3 | 14:29 — 손님 화면 영수증 머리에 주문 번호 대신 내부 ID "Order #order_01M8K2WN1EGG…" (POS 는 Order #236) | M0 | 이 파일 | 미착수 | — |
| 4 | 14:33 — POS Payment successful(#237 · 칩 "Awaiting confirm · 0813-****-2480")에서 "Unexpected text node: . A text node cannot be a child of a <View>." · 경로 `/checkout/success/<orderId>` · Component Stack 맨 위 = WrappedScreenComponent / BaseRoute (29프레임 중 24 숨김 — 전체 미확보). 메시지의 노드 텍스트가 비어 있음 → `{빈 문자열 && <X/>}` 류 조건부 렌더가 View 안에 빈 텍스트를 남기는 패턴 의심. 11-28 부터 3회 재현 실패한 그 이슈 | M3 | 이 파일 | 미착수 | — |
| 5 | 14:33 — 같은 화면 영수증 위에 로딩 호(arc)가 겹쳐 보임 (일시적인지 미확인) | M3 | 이 파일 | 미착수 | — |
| 6 | 14:33 — 손님 화면 "Is this you?" 에 "Screen will auto-skip in 20 seconds if no response." — 점유 규칙 12(자동 타이머 삭제) 대상 | M0 P2 | decision-cd-occupancy-20261129-addendum.md | 미착수 | — |
| 7 | 14:41 — 창 가로를 줄이면 Sell 의 카트 화면(Checkout 버튼 있는 화면)이 투명해져 뒤 배경이 비침. Kyu "원래 잘 되던게 안되는 현상" (CartPanel 이 BottomSheet 사용 → fork#310 회귀 추정) | M3 | 이 파일 | 미착수 | — |
| 8 | 14:11 — 상품 상세 시트 좌우 폭이 좁아짐 (fork#310 회귀) | M3-1129-J | queue/m3/M3-1129-J.md | 진행 | — |

## 새 요구 — 번호 입력 이어쓰기 (Kyu 14:41 원문)

"고객이본인의 번호를 입력하고 OK 한다음 그 다음화면에서, confirm 버튼을 누르지 않은상태에서 시간이 흐르면, Skip 되어버리거든. 그때 cashier 가 re-entry 버튼인가 혹은 Ask pHone 이였나, 그 버튼을 눌렀더니, 고객화면에 전화번호 입력화면이 나왔는데, 고객이 넣었던 번호가 다 지워져 있었어. 처음부터 다시 입력해야하는 상황. 이와같이 번호를 입력하다가 만 경우에는 (최종적으로 Confirm을 하지 않았던) 고객이 입력했었던 번호를 전화번호 입력화면에서 이미 입력해두었으면해. 그래서 confirm 만 못한 고객은 OK 누르고, 바로 confirm 하면 되고, 번호를 누르다가 만 고객은 (몇 숫자 넣고 중간에 멈춘) 캐시어가 버튼을 누르면 자기가 넣었던 숫자까지 들어간상태로 전화번호 입력화면이 다시 보이도록 했으면해."

- 소유: M0 (손님 화면 · 점유 규칙 P2 에 합침)
- 기존 결정과의 관계: 규칙 12 로 자동 Skip(20초)은 없어지므로 "시간이 흘러 Skip" 은 더 안 생김. 이어쓰기는 손님의 명시적 Skip 후 재입력 · 캐셔의 Ask phone/Re-enter · "Change number" 에 적용.
- 오케 제안 제한(Kyu 고지 14:4x): 이어쓰기는 **같은 주문 안에서만**. 손님 화면이 다음 손님에게 넘어가거나 초기화 아이콘이 눌리면 입력하던 숫자를 지움(다음 손님에게 앞 손님 번호가 보이면 안 됨).
- 문서화: 이 파일 · 구현: 미착수 · 실기: —

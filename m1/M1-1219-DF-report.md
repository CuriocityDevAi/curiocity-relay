M1-1219-DF · storeport #760 · 접힘 위치 · 뒤 스크롤 · 장바구니 알림

**쉬운 말 결론**
1. 접힌 상담봇은 ADD TO CART 아래 제자리에 앉고, 그 자리가 화면 밖으로 나가면 화면 아래로 미끄러져 붙는다. 늘 하나만 보인다.
2. 상담봇을 펼쳐도 뒤 Wing 을 넘길 수 있고, 창은 네 모서리가 둥근 떠 있는 카드다. 담으면 버튼이 "ADDED ✓", CART 숫자가 톡 커지고 진해진다.
3. PR 은 열렸고 CI 는 초록이다(머지 안 함). **실제 iPhone · 안드로이드 확인은 아직이다** — Kyu 폰 확인 순서는 PR 본문에 있다.

## 못 했거나 남은 것
- 실기 미검증: iPhone Safari 주소창 · 키보드, 안드로이드 진동(모두 흉내로만 확인).
- 전체 e2e 가 한 번에 초록은 아니었다: 377 통과 · 9 실패 · 27 건너뜀(맥 load 약 30).
  - 7개는 다시 돌려 통과. 그중 3개(my · my-phone · checkout 창 두 개)는 첫 재실행에서도 QR 화면이 15초 안에 안 떠 실패했고, 같은 조건으로 main · 이 가지를 돌리자 둘 다 4/4 통과. 부하 때문으로 보이나 확정은 아니다. full-walk 는 React #418 이 한 번 났고 재실행에서는 안 났다.
  - 2개는 남음: admin-sync:170 · safari-1280 wide-pay. #757 에 적힌 기존 실패(이번에 main 재확인은 안 함).

## 이어받은 것
- M1-1219-DD(같은 사양)가 PR · 리포트 없이 멈춰 있어 그 가지의 커밋 2개를 이어받았다. DF 에서 한 것: 코드 검토, 옛 기대값 시험 2곳, 장바구니 숫자 시험 방식 고침, CART 진한 칸이 괄호를 가리던 것 고침, 화면 높이 변화 시험, 전체 시험, PR.
- DD 가 띄운 시험 서버(포트 9349)와 DB storeport_wing_e2e_m1dd 는 아직 남아 있다. 내 것이 아니라 두었다. DD 를 닫으면 치워도 된다.

## 내기 전에
- 경계에서 깜빡임 · 두 개: 2px 씩 넘고 돌아오고 떨어 봄 → 153프레임 모두 바 1개 · 투명도 1. Safari 엔진(데스크톱 WebKit 390)에서도 같음.
- Safari 주소창이 접힐 때: 화면 높이를 100px 줄였다 늘림 → 바 1개, 화면 아래 12px 위 유지. 실제 iPhone 은 미검증.

## 건드린 파일 (apps/wing)
src: modules/ask/ask.tsx · answer-window.test.mjs · modules/layout/components/cart-dropdown · modules/products/components/product-actions · wing/i18n/messages 네 언어 · wing/theme/tokens.css · with-tokens.js · wing/ui/bottom-bar.tsx(주석)
e2e: ask-seat(새로) · ask-box · ask-dock · ask-layer · 스샷 6장

## 실측
| 명령 | 결과 |
|---|---|
| npm run check:pr (최종 커밋) | exit 0 · PASS 5 / FAIL 0 |
| Wing e2e 전체 | exit 1 · 377 통과 · 9 실패 · 27 건너뜀(위 설명) |
| 실패분 1차 재실행 | exit 1 · 30 통과 · 4 실패(3종) |
| 그 3종 · main / 이 가지 | exit 0 · 4/4 / exit 0 · 4/4 |
| ask-seat · ask-layer, WebKit 390 | exit 1 · 12 통과 · 1 실패(크롬 전용 터치 도구) |
| CI #760 | 돌아간 검사 전부 통과(heavy-cloud 는 건너뜀) |
- 원격 = 내 HEAD: cb330cb7605a32f3fc1d2c5a80c2078d92ab42e6
- 스샷: apps/wing/e2e/screenshots/m1-1219-df-* · 로그: /private/tmp/claude-501/s/624589481107/scratchpad (임시 폴더)
- 진짜 LLM · WhatsApp · 결제 호출 0

## 고른 것
- 자리를 떠나는 때: 조금 가려지면 / **다 가려지면** → 경계에서 왔다 갔다 하지 않게.
- 진한 색: 숫자만 / **괄호까지 (1)** → 숫자만 칠하면 읽기 어려웠다.
- 창 밖을 짧게 누름: **지금처럼 접힘** · 밀 때만 뒤가 넘어감.

## 다음 일감으로
- X 로 지우기가 서버에 닿지 못한 채 새로고침하고 바로 물으면, 새 물음이 지운 대화에 붙을 때가 있다. 시험 ask-dock "지우기가 서버에 닿지 못하면…"이 12번 중 main 3번 · 이 가지 2번 실패. 기존 문제.

**이연 순증감: +1** (새로 미룬 것 1 = 위 지우기 문제 · 끝낸 미룬 것 0)

M2-1219-IW · storeport #1041 · 메뉴 맨 아래 Log out(로그인한 손님만) · My account 의 것은 그대로 · 걷기 6

## 쉬운 말 결론
1. 로그인한 손님이 메뉴(≡)를 열면 맨 아래에 Log out 이 있다. 로그인하지 않은 손님에게는 없다.
2. 누르면 My account 의 Log out 과 똑같이 로그아웃되고 로그인 화면으로 간다. 장바구니 규칙도 지금과 같다(로그아웃하면 이 폰에서 떼어진다).
3. 폰 두 크기 · 눕힌 폰 · 넓은 화면을 네 언어로 확인했다. 진짜 아이폰에서는 아직 못 봤다. 머지는 리뷰와 CI 뒤에.

## 미검증
- 진짜 아이폰의 아래 막대와 Safari 주소줄. 크롬에서 크기만 맞춰 봤고, 아래 여백은 32px 이상이다.
- 새 걷기(menu-logout)는 CI 에서 돌지 않는다. 손으로 부르는 걷기다. "로그인한 손님만 · 맨 끝"은 CI 가 도는 Wing 시험에도 넣었다.
- `check:pr` 는 일감의 지시대로 돌리지 않았다. 리포트를 쓰는 때 CI 의 결과는 아직 확인하지 못했다.

## 스스로 깨뜨려 본 것
- 로그인하지 않은 손님에게 보임 → 첫 화면 · 상품 목록 · 로그인 화면에서 메뉴를 열어 없음을 확인. 로그아웃한 직후에도 없음.
- 아래 묶음 · 내 주문 화면을 고침 → 고치지 않음. 화면 코드는 `shell/shop-menu.tsx` 와 글 파일 넷뿐.
- 로그아웃 뒤 장바구니가 지금의 규칙과 달라짐 → My account 의 Log out 과 메뉴의 Log out 을 차례로 눌러 견줌. 남는 쿠키와 다시 로그인한 뒤의 장바구니 개수가 같음.

## 실측
- `bash apps/wing/e2e/ci-walks.sh menu-logout` → 6 passed · exit 0 (진짜 commerce-core · 새 DB · 가짜 결제). 첫 번은 4 passed · 2 failed 였고 둘 다 시험의 가정이 틀린 것이었다(1px 반올림 · 메뉴를 열 때의 초점 자리). 시험만 고쳤다.
- Wing `npm test` 472 pass · 0 fail · `tsc --noEmit` 0 · `next lint --dir src/wing/shell` 0 · naming-check PASS
- 원격 커밋 = HEAD = c7823ca2
- 로그: hub-m2 `apps/wing/e2e/.out/shots/menu-logout-walk.log` · 스샷 16장: 같은 폴더 `menu-logout-{390,360,740,1280}-{id,en,ko,ja}.png`

## 선택지
- A: 메뉴에서 지금의 로그아웃을 부른 뒤 로그인 화면으로 옮긴다 / B: 로그아웃과 이동을 함께 하는 서버 동작을 새로 만든다 / C: 보던 화면에 머문다
- 채택: A
- 이유: 두 Log out 이 같은 길을 타고 같은 곳에 닿는다. 결제 화면에서 눌러도 "없는 화면"이 스치지 않는다.

## 이연 순증감
0 (새로 미룬 것 0 − 끝낸 미룬 것 0)

## 다음 일감으로
- 이 컴퓨터의 Postgres 에 `storeport_ci_walks_69020` · `storeport_ci_walks_56585`(와 `_ask_seat` · `_bag_line`) DB 가 있다. 내가 만든 것인지, 다른 세션이 쓰는 중인지 확인하지 않아 지우지 않았다.

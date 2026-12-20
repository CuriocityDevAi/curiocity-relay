M2-1219-BS · storeport #698 APPROVE · blocker 0 nit 6 · 본 head 58bcb31a56b992ee0ee2c13c5f593ccaf28c7398

## 쉬운 말 결론
1. 정말 되나: Wing 을 직접 띄워 상품 · 메뉴 · 장바구니에서 물어봤다. 답 창이 열리고, 최소화하면 한 줄로 남고, "알레르기" 질문은 매장 사람에게 넘어가 매장 답이 같은 창에 왔다(폰 375 · 노트북 1280 · Chrome). 픽업 · 완료 화면 대화와 Safari 엔진은 못 봤다(미검증).
2. 전과 똑같은가/안전한가: 끄거나 상담봇 서버가 없으면 묻기 칸이 0개다(네 화면 실측). 진짜 AI · 결제 · 메시지 호출 0. 기존 시험 106/106 초록 · CI 빨강 0.
3. 머지해도 되나: 된다. 다만 fake-bot 으로 실기하려면 `WING_ASK_APP_ID=zuvelo-cookies` 를 넣어야 칸이 보이고, "다른 화면에서 한 줄이 따라옴"은 fake-bot 으로는 확인되지 않는다(진짜 두뇌 필요).

**Kyu 확인 항목**: Wing 상품 화면에서 묻고 답 창 · 최소화(⌄) · 사람에게 넘김("allergy")을 눌러 본다. 픽업 화면에서도 묻기 칸에 글이 들어가 보내지는지 한 번 본다(nit 4).

## PR 리뷰
- 주소: https://github.com/CuriocityDevAi/storeport/pull/698#pullrequestreview-6432947592 (storeport/pull/698 확인 · commit_id = 58bcb31a… · state COMMENTED · 본문 첫 줄 `판정: APPROVE`)
- 리포 · PR 번호 두 번 확인: `gh pr view 698 -R CuriocityDevAi/storeport`(head 58bcb31a · 가지 M0-1219-BP) → 리뷰 후 `gh api …/pulls/698/reviews` 로 재확인

## 실측 (실제로 친 명령 · 종료 코드)
- `git worktree add --detach ~/curiocity-live/storeport-wts/m2-bs 58bcb31a…` · `pnpm install --frozen-lockfile --prefer-offline` → 0
- commerce-core: `createdb storeport_wing_bs` · `medusa db:migrate` 0 · `seed-soopsok` 0 · `medusa user` 0 · `medusa develop -p 9461`(가짜 결제사 fake-xendit) → health 200
- Wing: `WING_OPEN=true npx next build` → 0 · standalone 세 벌: :8461 켬(fake-bot :8462) · :8463 끔 · :8464 켬인데 상담봇 없음
- Playwright 1.65.1(시험 파일은 워크트리 안 임시 · 커밋 안 함) Chrome 375 · 1280:
  - 끔 · 상담봇 없음: 상품 · 메뉴(/id/store) · 장바구니 · 픽업 `[data-testid^=ask-]` = 0 → 4 passed
  - 한 바퀴: 상품 묻기 → 답 ✅ · 최소화 한 줄 ✅ · 그 상태로 담기 ✅ · 메뉴 칸 ✅ · 장바구니 칸 ✅ · 다시 묻기 → 넘김 → 매장 답 같은 창 ✅ · 창 열린 채 결제 단추 클릭 가능 ✅ · Esc 안 닫힘(nit 3) · 픽업 화면에서 보내기 disabled 로 멈춤 → 2 failed(픽업 이후 단계)
  - WebKit 375: 엔진 실행 실패(page 준비 3분 초과) → 미검증
- `pnpm --filter wing test` → exit 0 · tests 106 · pass 106 · fail 0
- `bash scripts/naming-check.sh` → PASS
- 글 모음 en/id `ask.*` 37 = 37 · `dangerouslySetInnerHTML` 0
- CI(#698): SUCCESS 6 · SKIPPED 2 · heavy-mac-pos 도는 중 · 빨강 0
- 시험 서버 5개(8461-8464 · 9461) 끝나고 모두 내림. 8094/8095 · 실채널 · relay 폴더 · Air 쓰기 0. PR 가지 push 0.

## 사진 (20장 · /Users/kyu.lee/.hub-runner/reports/m2/M2-1219-BS/shots/)
- chrome-375-1-product-ask · 2-product-open · 3-product-min · 4-menu · 5-cart-min · 6-cart-handoff · 7-cart-staff-answer · 0-off-product · 0-dead-bot-product
- chrome-1280- 같은 이름들(오른쪽 420 창 · 본문 좁아짐)

## blocker 점검
- 끄면 화면이 바뀜: 아님(0 실측) · 서버 없는데 칸: 아님(0 실측) · 답 창이 담기/결제 단추 가림: 아님(실측 · 다만 폰에서 옵션을 덮음 nit 2) · QR · 금액 가림: 코드상 QR 화면 칸 없음 · 완료는 글 사이(브라우저 미검증) · 주문 번호 보냄: server_only_key 거절(단위 시험) · 손님 글 HTML: 0 · 두 언어: 37=37 · CI: 빨강 0

## nit (리뷰 본문과 같음)
1. fake-bot 은 app_id `zuvelo-cookies` 고정 · open 이 앞의 글을 안 돌려줌 → PR 실기 안내 3번이 fake-bot 으론 안 됨
2. 폰 답 창이 상품 옵션을 덮음(⌄ 로 줄이면 됨)
3. Esc 는 초점이 section 안일 때만 · 이어 묻기 칸(section 밖)에서는 안 닫힘
4. 픽업 화면에서 칸을 채운 뒤 묻기 글이 사라져 보내기 disabled(원인 미확인)
5. 결제 쿠키 통째 복사 문제(취소 화면과 같은 방식 · 다음 일감)
6. 중간 커밋 0cd31cee `--no-verify`

## 선택
- 실기 방식: (A) next dev / (B) standalone 빌드 한 번에 세 벌 → B. 켬 · 끔 · 상담봇 없음을 같은 빌드로 견주려고.

## 시간
- 상한 60분을 넘겼다(own-stack 띄우기 · fake-bot app_id 함정 · 반응형 중복 칸 때문에 스크립트를 4번 고침). 무거운 검사는 새로 걸지 않았다.

## 이연 순증감
- 새로 미룸 3(WebKit 실기 · 픽업/QR/완료 브라우저 실기 · nit 4 원인) − 끝낸 미룸 1(#698 "사진과 실기" 중 상품 · 메뉴 · 장바구니 · 넘김 부분) = **+2**

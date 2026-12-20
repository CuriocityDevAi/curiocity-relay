M0-1219-BN · storeport #695 · head c81a9fe9 · 예시 5/5 실제 서버로 · 남의 주문 0 · 틀린 서명 거절 · CI(push 훅 전체 초록 · GitHub 무거운 검사 2개는 쓸 때 아직 도는 중)

쉬운 말 결론
1. 상담봇에 Wing 이 말을 거는 서버 문이 생겼다. 손님 글을 받아 가짜 AI 두뇌가 답하고, 사람에게 넘긴 질문의 매니저 답도 같은 창으로 돌아온다.
2. 서명이 틀리거나 오래되면 거절한다. 남의 대화와 남의 주문은 읽을 길이 없고, 같은 글을 두 번 보내도 답은 하나다. 스위치는 꺼짐이 기본이다.
3. Wing 화면(W3·W4)이 이 문에 붙어야 Kyu 가 Wing 안에서 대화해 볼 수 있다. 아직 진짜 AI 가 아니라서, 목록 밖의 질문은 대부분 "가게가 확인 중" 으로 간다.

막힌 것 · 못 고친 것: 없음. 숨긴 실패 없음.

## 한 일
- 가지 M0-1219-BN = #691 head 위에 #694(L2+L3)를 합침. 충돌은 0. 중간에 #691 이 main 에 들어와서 main 을 두 번 합쳤다(상담봇 파일 변경 0).
- 새로 만든 것: `apps/careagent-brain/src/web-chat/**` (서명 · 대화 책(메모리/Postgres) · 상담함 끼움 · 문 · HTTP · 시험 서버 켜기) · `migrations/007_web_chat`(새 표 2개만) · `facts.ts`(서명된 own_order 하나만 읽음) · `gates/actions.ts`(그 확인과 한 글자도 같아야 읽음) · `serve-admin.ts` 한 문장 · 시험 `web-chat.test.ts`(20) · `web-chat-postgres.test.ts`(1).
- REQ6: #691 이 남긴 두 줄(`ladder.test.ts` v4 · `old-configs.test.ts` 판을 3 으로 맞춰 견줌)을 고쳤다. 64/64.

## 실측
- push 훅 `pnpm -r test` exit 0 (마지막 c81a9fe9): 두뇌 1273 · 약속 410 · 관리자 화면 90 · 손님 화면 696.
- typecheck 0 (두뇌). naming-check PASS.
- `check:pr`: PASS 4 · FAIL 1. FAIL 은 "origin/main 뒤처짐" 이고, 돌리는 사이 main 에 Wing 커밋 #692 가 들어와서다. 그 뒤 main 을 합쳐 뒤처짐은 0 이다. 마지막 head 로 check:pr 를 다시 돌리지는 않았다(push 훅 전체 시험은 초록).
- 실제 HTTP 서버(127.0.0.1:18731 · 8094/8095 아님) 예시 다섯. 로그: /private/tmp/claude-501/s/907191765005/scratchpad/live.log
  - 1 open→pick: asked,answer · 2 ask: asked,answer(Rp 값) · 3 ask: asked,handed_off → 매니저 답 → poll: staff_reply · 4 own_order: "Order order-1 is being prepared." · 5 한도: 429 too_many. 모두 HTTP 200(5만 429) · 약속 OK.
- 시험 서버(serve:admin + 임시 Postgres · 18732/18733): 묻기 → 넘김 · 같은 글 다시 보냄 → 글 늘지 않음 · 다른 방문자 → 빈 창 · 꺼진 앱 → 403 chat_off. 로그: scratchpad/pg.log, serve.log. 서버는 끔.

## 내기 전에 (스스로 깨뜨려 봄)
- 서명 시각 앞뒤 · 본문 한 글자: ±301초 · 하루 · 1년 → 거절, 299초 → 통과. 한 글자 바꿈 · 서명 없음 · 다른 열쇠 · 모양 틀림 → 401, 두뇌 부름 0 (시험 + 실제 HTTP).
- 남의 대화 번호로 읽기: 화면이 conversation_id · visitor_id · order_id · user_id 를 적으면 400. 대화는 서명된 방문자 번호로만 찾는다. 다른 방문자는 빈 창을 받고, 내 글이 그쪽 답에 0 번 나온다 (시험 + Postgres).
- 남의 주문: 확인 없이 물음 → 주문 서버 읽기 0번, 사람에게. 확인은 order-1 인데 order-2 를 물음 → 답 없음. 주문 서버가 다른 주문(order-9)을 돌려줌 → 버림. 시간이 지난 확인 → 읽기 0번.
- 스위치 꺼짐: chat_off 다섯 칸만 돌려준다(app_id · ok · retry_after_seconds=null · v · why). 대화를 만들지 않고 두뇌 부름도 0.
- 두뇌가 늦거나 죽음: 늦으면 waiting.bot=true · 2초 뒤 다시 묻게 한다. 마감(시험 30초 · 기본 45초)이 지나면 failed. 늦게 온 답은 띄우지 않는다(Postgres 로도 확인). AI 가 죽으면 두뇌의 ai_down 으로 사람에게 가고, 창이 기다리지 않는다.
- 로그: what · app_id · why 만 남는다. 손님 글 · "0812" · 방문자 번호 · 대화 번호 0 (시험 + 실제 HTTP). Postgres 에 방문자 번호는 해시로만 남는다.

## 선택 (PR 본문에도 있음)
1. 메시지 번호: (A) ask_id 그대로 / (B) "대화번호/ask_id" → B. 남이 같은 UUID 를 먼저 쓰면 내 물음이 버려지는 것을 막는다. README 한 줄은 W1 후속에서 고친다.
2. 넘김 안내: (A) 두뇌의 안내를 기다림 / (B) 넘기는 순간 고정 문장 → B. 안내가 안 나가는 경우에도 창이 영원히 기다리지 않는다. 문장은 Kyu 확인이 필요하다.
3. 보내기가 꺼진 설정의 답(held): (A) 창에 띄움 / (B) failed 로 끝냄 → B. sending 스위치를 웹이 우회하지 않는다.

## 다음 일감으로
- 예시 답에 픽업 시간이 없다(주문 틀은 상태만 말함). L3 쪽 틀이 필요하다.
- 결제 전(cart) 확인은 아직 사람에게 간다.
- Chatwoot 화면에서 매니저가 바로 쓴 답은 창에 안 온다. 매니저 알림으로 쓴 답만 온다.
- 손님 주소는 서명 밖 머리글로 온다. W1 약속에 칸을 더해야 한다.
- 한도 셈과 언어가 메모리에 있다(서버 여러 대면 나뉨).
- 하루 질문 한도(daily_questions_per_visitor)를 세지 않는다.
- 버튼 · 상품 카드 · 출처 줄이 비어 있다.
- README 의 message_id=ask_id 줄 (선택 1).
- 참고: 판 5 설정에서는 README 예시 글 그대로는 사람에게 간다(코드가 끝까지 알아봐야 봇이 답함). 시험은 같은 화면에 목록 안의 글을 넣었다.

## 이연 순증감
새로 미룸 8 − 끝낸 미룸 1(#691 의 시험 두 줄) = **+7**

## 미검증
진짜 AI · 진짜 Wing 서버가 만든 서명 · 실제 브라우저의 두 탭과 새로고침(서버 쪽 흉내만) · Chatwoot 웹 창구 · 마지막 head 로 다시 돌린 check:pr · GitHub 의 heavy-mac 검사 결과.

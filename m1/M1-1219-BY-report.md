M1-1219-BY · storeport #704 APPROVE · blocker 0 nit 3 · 본 head 0d87b9f4fdc76626d741d122d47bd4e1695ab36d

## 쉬운 말 결론
1. **정말 된다.** 값 · 영업시간 · 위치를 인니어와 영어로 물으면 설정에 적힌 진짜 값으로 답한다. 한국어는 아직 전부 사람에게 넘어간다.
2. **안전하다.** AI 열쇠와 스위치를 준 채로 물어도 가짜 AI 만 답했고 바깥 연결은 0 이었다. 환불 · 알레르기 · 대량 주문 · 픽업 날짜는 전부 사람에게 갔다. 시험해 보기의 규칙은 전과 같다.
3. **머지해도 된다. 단 CI `heavy-mac-pos` 가 초록이 된 뒤에.** 리포트를 쓸 때 이 검사의 상태는 `pending` 였다.

## Kyu 확인 항목
- `ds wing on` 묻기 칸에서 "Nastar berapa kak?" · "What time do you open on Saturday?" · "What is your address?" 를 물어본다(머지 뒤).

## 리뷰
- 주소: https://github.com/CuriocityDevAi/storeport/pull/704#pullrequestreview-6433854580 (리포 · 번호를 올리기 전후로 확인 · COMMENT 리뷰, 첫 줄 `판정: APPROVE`)
- 리포트를 쓸 때 PR head: `0d87b9f4fdc76626d741d122d47bd4e1695ab36d`

## nit 3 (막지 않음)
1. 판 6 에서 "Are you open on Christmas?" 에 오늘 요일로 "We are closed on Monday." 라고 답한다. 시험해 보기도 같다(이 PR 이 만든 것이 아님).
2. 판 6 에서 없는 상품("How much is a Tesla?")을 물으면 파는 상품 전체의 값을 늘어놓는다. 시험해 보기도 같다.
3. 판 5 에서 "Where are you located?" 는 사람에게 간다("What is your address?" 는 답한다).

## 실제로 돌린 것
| 한 것 | 결과 |
|---|---|
| `npx vitest run` (apps/careagent-brain 전체) | 종료 0 · 23 파일 · 1342 통과 · 실패 0 |
| `npx tsc --noEmit` | 종료 0 |
| `src/serve-admin.ts` 를 빈 포트로 띄우고 질문 36개를 판 5 · 판 6 에서 각각 물음(다른 앱 3개 더) | 종료 0 · 잠긴 질문에 답함 0 · 지어낸 값 0 · 바깥 연결 0 |
| 판 6 의 답 3개를 시험해 보기와 견줌 | 3개 모두 같음 |
| `serve.ts` 에 `real-ai/client` 를 일부러 가져오기 | 막는 시험이 빨강 · 되돌림 |
| `NODE_ENV=production` 으로 띄우기 | 뜨지 않음 · 종료 1 |

- 진짜 AI · 결제 · 메시지 호출 0. 코드 수정 · push 0. 시험 서버와 워크트리는 치웠다.

## 미검증
- `ds wing on` 의 진짜 화면(두뇌 서버의 웹 창구까지만 봤다).
- CI `heavy-mac-pos` 의 끝 결과(위 상태까지만 봤다).
- `m3/M3-1219-BN-report.md` 는 relay main 에 없어 못 읽었다. PR 본문으로 대신했다.

## 이연 순증감
+3 (새로 미룬 것 3 = 위 nit · 끝낸 것 0)

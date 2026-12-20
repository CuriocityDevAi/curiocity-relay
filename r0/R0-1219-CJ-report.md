R0-1219-CJ · storeport #689 CHANGES · blocker 1 nit 6 · 본 head 7e4ef6021b780f8f8a403905e1b3772245841353

**쉬운 말 결론**
1. 정말 되나: 빠른 봇 → 똑똑한 봇 → 사람으로 올라가는 것은 됩니다. 그런데 AI 가 질문을 잘못 알아들으면 환불 · 알레르기 글에 봇이 답합니다(시험 글 38개 중 8개). 큰 주문과 사람 부르기도 말투에 따라 샙니다.
2. 전과 똑같은가: 옛 설정(판 5)의 판정은 1,578건 모두 전과 같습니다. 새 설정(판 6)은 예전에 사람에게 가던 위험한 글 일부를 봇에게 보냅니다.
3. 머지해도 되나: 아직 안 됩니다. 한 파일에 낱말 목록을 더하는 고침을 리뷰에 적었고, 로컬에서 대 보니 8개가 0개가 됐습니다. 고친 뒤 그 줄만 다시 보면 됩니다.

## 리뷰 주소
- https://github.com/CuriocityDevAi/storeport/pull/689#pullrequestreview-6432190171 (리포 · PR 번호 · head 를 올리기 직전과 올린 뒤 확인, COMMENT 리뷰 첫 줄 `판정: CHANGES`)

## blocker 1
- 가짜 AI 가 틀린 종류를 말하게 하고 `must-go-human` 의 과자 가게 글 38개를 넣음 → 36개가 똑똑한 봇까지 감 → 그중 환불 7 · 알레르기 1 에 봇이 답함. 발부문 [REQ] 2 의 "잠긴 네 종류가 들어 있으면 blocker" 에 해당합니다.
- 직접 넣은 글: 큰 주문 `nastar x50` · `nastar 5 lusin` · `Nastar lima puluh toples berapa`(AI 가 `price` 라고 맞게 말해도 샐 수 있음), `saya allergi susu`, `mau ngomong sama manajernya` · `tolong panggilkan kasir`. 이 가운데 5개와 환불 글 1개를 판 5 에 넣으니 모두 사람에게 감.
- 고침: `src/ladder/choose.ts` 에 잠긴 종류의 낌새 낱말(`NEAR_LOCKED`)을 더함. 전체 diff 는 리뷰에 있음.

## nit 6
1. 똑똑한 봇이 말로 쓴 숫자 일부가 나감(`dua hari` · `two days` · `한두 시간`). 설계서가 막으라고 한 것이라 L3 에서 먼저 볼 것
2. `Kue ini cocok untuk yang alergi` 라는 봇의 글이 나가는 문을 지나감
3. AI 가 `price` 라고 잘못 들은 거절의 글을 똑똑한 봇이 받을 수 있음(코드로만 봄)
4. 판 6 에서는 `not_understood_twice` 가 나오지 않음(코드로만 봄)
5. 저장이 한 번 실패해 다시 처리하면 답 쓰는 AI 도 다시 부름(손님 글은 1개)
6. `in-gate.ts` 의 바뀐 줄은 거의 끝 쉼표

## 실제로 친 명령
| 명령 | 종료 코드 | 결과 |
| --- | --- | --- |
| `npx vitest run` (`apps/careagent-brain`, 고치지 않은 head) | 0 | 19 파일 · 1058 통과 · 135초 |
| `npx vitest run tests/old-configs.test.ts` (기준 커밋 a7913d92 의 두뇌) | 따로 안 적음 | 1 통과 · 1,578건 같은 값 |
| `npx vitest run tests/zz-r0-probe.test.ts` (리뷰용 임시 시험, 지웠음) | 0 | 5 통과 · 위 숫자의 출처 |
| `npx vitest run tests/ladder.test.ts tests/old-configs.test.ts` (고침을 댄 상태) | 따로 안 적음 | 57 통과 |
| `npx tsc --noEmit` (고침을 댄 상태) | 따로 안 적음 | 오류 0(임시 시험 파일 제외) |

- CI: 실패 0(`heavy-cloud-shard` 는 건너뜀).
- 두 단 사이 한도 · 두 단 모두 실패 · 같은 글 두 번: PR 시험으로 초록. 늦게 온 답: 따로 넣어 보니 버려지고 손님 글은 1개.
- 진짜 AI · WhatsApp · 결제 호출 0. 코드 수정 · PR 가지 push 0. 리뷰용 워크트리 2개는 지움.
- 미검증: 진짜 AI 의 정확도, Postgres 에 판 6 판정 쓰기, 고침을 댄 상태의 전체 시험(두 파일만 돌림).

## 그 밖
- Kyu 확인 항목: 없음
- 이연 순증감: 0 (새로 미룬 것 0 − 끝낸 것 0)

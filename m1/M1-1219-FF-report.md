M1-1219-FF · storeport #814 CHANGES · blocker 2 nit 4 · 본 head e1085c91bec07b17cfdb4d2aa503bd2481e92c6d

## 쉬운 말 결론
1. 정말 되나: 된다. 겹말과 인니어 아닌 답의 "Kak" 이 사라졌고, 첫 인사는 네 말 모두 AI 라고 밝힌다.
2. 전과 똑같은가/안전한가: 값 · 재고 · 시각은 그대로다. 그러나 인니어 손님에게 다른 나라 말로 답하는 경우가 새로 두 가지 생겼다(main 에서는 정상).
3. 머지해도 되나: 아직 안 된다. 네 줄만 고치면 되고, 그 줄은 리뷰에 그대로 적었다. 고친 뒤 그 줄만 다시 보면 된다.

## 리뷰 주소
- https://github.com/CuriocityDevAi/storeport/pull/814#pullrequestreview-6509601959 (올린 뒤 `storeport/pull/814` · 본 head 가 같은 것을 확인)
- COMMENT 리뷰 · 본문 첫 줄 `판정: CHANGES`. 재현한 글은 storeport 리뷰에만 적었다.
- 지시서의 가지 이름은 `M2-1219-FG` 였지만 실제 PR 가지는 `M2-1219-EY` 다. PR 번호와 head sha 는 지시서와 같다.

## [REQ] 별 결과
1. 값 · 재고 · 시각: 녹음된 진짜 AI 답 45개(id 14 · en 14 · ko 15 · ja 2)의 전후를 견줌. 숫자 달라짐 0 · 재고 말 달라짐 0.
2. 인니어 아닌 답의 "Kak" 0 · 상품 이름 겹말 0 · 첫 인사의 AI 밝힘 네 말 모두 있음.
3. 손님 말과 다른 말: 새로 생긴 것 두 갈래(blocker 1 · 2). 같은 글을 main 과 이 PR 에 넣어 견줬다.

## 실제로 친 명령
| 명령 (`apps/careagent-brain` · 시험은 한 번에 하나) | 종료 코드 | 합계 |
|---|---|---|
| `SHOW_TONE=1 vitest run tone.test.ts tone-talk.test.ts` (본 head) | 0 | 2파일 142개 통과 |
| 관련 시험 `vitest run` (본 head) | 0 | 37파일 2,397개 통과 · 319초 |
| 관련 시험 `vitest run` (고칠 네 줄을 내 자리에서 얹은 판) | 0 | 37파일 2,397개 통과 · 285초 |
| `tsc --noEmit` (고칠 줄을 얹은 판) | 0 | 오류 0 |

로그: `/private/tmp/claude-501/s/178438819143/scratchpad/head.log` · `/private/tmp/claude-501/s/178438819143/scratchpad/fixed.log` · `/private/tmp/claude-501/s/178438819143/scratchpad/tone.log`

## 미검증
- 두뇌 시험 전체(70파일 가운데 37파일만 돌림). CI `heavy-cloud` 는 리뷰를 올릴 때 대기 중이었다.
- 진짜 AI 가 blocker 2 의 언어로 듣는 일이 얼마나 잦은지(가짜 AI 로만 봄).

## 지킨 것 · 남은 것
- 진짜 AI · WhatsApp · 결제 호출 0 · 실채널 쓰기 0 · PR 가지 push 0 · 설계심 건드리지 않음.
- 남은 워크트리 둘: `~/projects/storeport-wts/M1-1219-FF`(커밋하지 않은 시험용 네 줄과 탐침 시험 파일 둘) · `~/projects/storeport-wts/M1-1219-FF-head`(깨끗함). 탐침 파일을 지우는 명령이 안전 검사에 막혀 그대로 두었다. 둘 다 지워도 된다.
- 이연 순증감: 0 (새로 미룬 것 0 − 끝낸 미룬 것 0)

## Kyu 확인 항목
- 상담봇: 두 blocker 를 고친 뒤, 인니어로 짧게 묻고 고맙다고 했을 때 인니어로 답하는지 한 번 보기.

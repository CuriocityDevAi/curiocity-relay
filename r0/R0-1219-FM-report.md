R0-1219-FM · storeport #775 · 느린 시험 고침

**쉬운 말 결론**
1. 맥이 붐비면 떨어지던 시험 하나를 고쳤다. 느린 코어로만 돌리면 전에는 6.0~6.2초(제한 5초)였고, 지금은 2.9~3.2초다.
2. 까닭은 기다림이 아니라 가짜 대화 133개를 계산하는 시간이었다. 대화를 9개로 줄였고, 코드를 일부러 세 가지로 틀리게 해도 모두 빨강이다.
3. 같은 파일에 같은 까닭으로 떨어질 수 있는 시험이 하나 더 남았다(아래 "다음 일감으로" 1). PR 은 CI 초록이고 머지는 안 했다.

이연 순증감: 0 (새로 미룸 1 = 같은 파일의 "서버가 도중에 꺼진 묶음은…" / 끝낸 미룬 것 1 = 이 시험)

## 못 한 것 · 어긋난 것
- 첫 push 는 시작 약 18분 뒤(목표 10분), PR 은 약 30분 뒤(목표 25분). push 앞 시험이 16분 걸렸다. 그때 다른 세션 시험도 함께 돌아 부하가 20 을 넘었다.
- 커밋 메시지의 `processes: [careagent.trial]` 은 잘못 적은 이름이다. PR 본문에는 `careagent.brain` 으로 바로 적었다. 강제 push 를 피하려고 커밋은 두었다. 합칠 때 PR 본문 것을 쓰면 된다.
- 고치기 전 시험을 부하 20 에서 다시 재지는 않았다. 느린 맥은 `taskpolicy -b`(느린 코어로만 실행)로 흉내 냈다.

## 1. 무엇에 시간이 드나
임시 측정 시험으로 쟀다(지웠음). 전체 2,078ms 가운데 DB 135번 79ms, CPU 2,345ms. 타이머 400개는 걸리기만 하고 기다리지 않는다. 그래서 가짜 시계나 신호로는 줄지 않는다.

| 재는 법 | 전 (133개) | 후 (9개) |
| --- | --- | --- |
| 파일 전체를 돌릴 때 이 시험 | 2,262 / 783ms | 300ms 미만 (표시 안 됨) |
| push 앞 전체 시험 중 (부하 약 20) | 안 잼 | 311ms |
| 이 시험만 · 보통 | 2,770 / 2,999 / 2,977ms | 1,567 / 1,448 / 1,520ms |
| 이 시험만 · 느린 코어 | 6,210 / 6,021ms | 2,885 / 3,150ms |

이 시험만 돌리면 첫 준비 시간이 함께 들어가 더 길다.

선택지: A 제한 시간 늘리기 · B 대화 수 줄이기 · C 가짜 시계
채택: B
이유: C 는 기다림이 없어 소용없고, A 는 느린 채로 남는다.

## 2. 혼자 3초 넘는 시험 (고치지 않음)
push 앞 시험 기록(부하 약 20)에서 66개. vitest 로 도는 careagent-brain · careagent-contracts 에서 나왔다. commerce-core(jest)는 시험별 시간이 안 찍혀 **미검증**이다.

| 파일 | 3초 넘는 수 | 가장 긴 것 | 그 시험 |
| --- | --- | --- | --- |
| careagent-contracts `tests/flow-brain.test.ts` | 11 | 156.8초 | 무작위 설정 20가지 × 형편 5가지의 실제 판정이 그림의 이름표나 조건으로 설명된다 |
| careagent-brain `tests/handoff.test.ts` | 2 | 85.3초 | 번호표 > 손님 25명이 기다릴 때 #번호표를 한 글자 틀려도 남에게 가는 답이 없다 |
| careagent-brain `tests/wrong-ai.test.ts` | 9 | 62.6초 | AI 가 쉬운 질문 두 가지라고 우겨도 사람 질문은 사람에게, 그만은 조용히 |
| careagent-brain `tests/staff-call.test.ts` | 6 | 33.7초 | AI 가 [ 'menu' ] 라고 우겨도 > 직원이 있냐는 섞은 글에 봇이 답하지 않는다 |
| careagent-brain `tests/korean.test.ts` | 2 | 16.4초 | 인니어 · 영어 결과는 한국어 말이 없을 때와 같다 |
| careagent-brain `tests/manager-watch.test.ts` | 4 | 16.0초 | Postgres > 무작위 대화 200건(Postgres): 요약의 숫자가 실제와 같다 |
| careagent-brain `tests/trial-batch.test.ts` | 3 | 14.7초 | 가짜 AI 로 돌리기 > 예상 0원 · 끝까지 돌고 놓친 대화와 결과가 남는다 · 진짜 부름 0 |
| careagent-brain `tests/old-configs.test.ts` | 1 | 14.4초 | 판 5 설정의 판정은 답 사다리가 생기기 전의 두뇌와 한 건도 다르지 않다 |
| careagent-brain `tests/serve-admin.test.ts` | 23 | 8.3초 | 열쇠가 없으면 웹 창구는 시험해 보기와 같은 가짜 AI 로 답한다 > 🔴 열쇠가 없으면 스위치 이름을 무엇으로 적어도 가짜다: 쉬운 질문 셋은  |
| careagent-brain `tests/product-detail.test.ts` | 1 | 6.6초 | 보고 있는 상품의 크기 · 몇 명 분 · 무게 · 맛 > 상품 화면이 아니면 상품을 읽지 않고 사람에게: 'menu' |
| careagent-brain `tests/ladder.test.ts` | 1 | 5.5초 | 잠긴 종류의 낌새 > AI 가 어떤 틀린 종류를 말해도 잠긴 글에 봇이 답하지 않는다 |
| careagent-brain `tests/typos.test.ts` | 1 | 4.6초 | 오타 30개: 알아듣고 손님 언어로 답한다 > 안녕허세요 |
| careagent-brain `tests/db-guard.test.ts` | 1 | 4.6초 | 시험이 만든 폴더가 아니면 지우지도 띄우지도 않고 까닭을 적는다 |
| careagent-brain `tests/real-ai/spent-memory.test.ts` | 1 | 3.9초 | 진짜 Postgres 장부와 자카르타 달 > 임시 DB 를 지우고 새로 띄워도 막히고, 자카르타 자정에 풀리고, DB 가 죽으면 막힌다 |

오래 걸린다고 다 떨어지지는 않는다. 작은 재현(제한 1초 · 1.5초짜리 둘)으로 확인했다: 계산만 하는 시험은 제한을 넘겨도 통과했고, 도중에 입출력을 기다리는 시험만 떨어졌다. `wrong-ai` 의 62초짜리가 제한을 따로 안 적고도 통과하는 까닭으로 보인다. 표의 시험을 하나하나 이 기준으로 가르지는 않았다.

## 3. 내기 전에: 고친 뒤 진짜 잘못을 놓치는지
`src/trial/batch.ts` 를 고장 내고 이 시험만 돌린 뒤 되돌렸다.

| 고장 | 결과 |
| --- | --- |
| 스위치가 켜지면 진짜 AI 로 갈아탐 | 빨강 · 부름 17 (기대 0) |
| 스위치가 켜지면 멈춤 | 빨강 · `stop_why` |
| 마지막 대화를 빼먹음 | 빨강 · 8 (기대 9) |

스위치가 정말 도는 중에 켜졌는지, 대화를 끝까지 돌았는지 보는 확인도 시험에 넣었다. 부른 AI 는 녹음한 가짜 답이고 진짜 AI · WhatsApp 호출은 0.

## 증거

| 명령 | 종료 코드 | 결과 |
| --- | --- | --- |
| `vitest run tests/trial-batch.test.ts` | 확인 안 함(출력을 걸러 봄) | 18/18 통과 |
| `git push` (앞 시험 포함) | 0 | brain 2,071 · contracts 410 · admin 152 · commerce-core 1,231 통과(1 건너뜀) |
| `scripts/precheck.sh` (= `check:pr`) | 0 | PASS 5 · FAIL 0 · 시험 2,071 통과 |
| `gh pr checks 775 --watch` | 0 | CI 초록 · heavy-cloud 는 건너뜀 |

- 원격 커밋 = 내 HEAD = `46d8821e24538255de408bb042c0cfdd88980136`
- 바뀐 파일 1개: `apps/careagent-brain/tests/trial-batch.test.ts`
- 로그(이 맥의 임시 폴더라 지워질 수 있음): `/private/tmp/claude-501/s/190280437929/scratchpad/push.log` · `/private/tmp/claude-501/s/190280437929/scratchpad/check.log`
- 워크트리: `~/curiocity-live/storeport-wts/R0-1219-FM`

## 다음 일감으로
1. `trial-batch.test.ts` "서버가 도중에 꺼진 묶음은 중간에 꺼진 것으로 보인다…"도 133개를 5초 제한으로 돌고 DB 를 쓴다. 부하 때 3.9초. `setUp({ app: BIKES })` 로 같은 방법을 쓸 수 있다(이 시험은 "남의 앱" 확인에 BIKES 를 쓰므로 그쪽은 다른 앱으로 바꿔야 한다).

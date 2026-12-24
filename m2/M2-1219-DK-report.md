M2-1219-DK · storeport #761 APPROVE · blocker 0 nit 5 · 본 head 649990a0168c51ec077d91fbfcdd18a47cfd86ec

**쉬운 말 결론**
1. 정말 되나: 지어낸 응답으로는 된다. 모델마다 보내는 설정 값이 공식 문서와 맞고, 잘린 답은 손님에게 나가지 않는다. 진짜 AI 답은 열쇠를 넣고 불러 봐야 안다.
2. 안전한가: 안전하다. 손님 길은 전처럼 가짜 AI 다. 열쇠는 기록과 오류 글에 안 나오고, 열쇠가 없으면 전처럼 가짜 AI 로 뜬다. 한도 10달러 문도 그대로 막는다.
3. 머지해도 되나: 된다. 단, 리뷰를 올릴 때 CI 두 개(`heavy-mac-cd` · `heavy-mac-pos`)가 아직 도는 중이었으니 초록을 본 뒤에.

## Kyu 확인 항목
- 상담봇: 열쇠만 넣으면 진짜 AI 는 손님 말을 **알아듣기만** 한다. 진짜 AI 가 **쓴 답**을 보려면 "누가 답하나"에서 봇 단을 먼저 고르고, "시험해 보기"에서 진짜 AI 스위치를 켠다.

## nit 5 (머지를 막지 않는다)
1. AI 가 거절(`refusal`)로 끝냈는데 글이 온전한 틀이면 답으로 나간다. 지어낸 응답으로 재현했다. 뒤의 근거 검사는 그대로 지난다. 고칠 줄은 리뷰에 적었다.
2. 시험 설정 `zuvelo-cookies.config.json` 의 예비 모델이 `fake-fallback` 이다. 알아듣기가 잘리면 Sonnet 이 아니라 바로 사람에게 간다. 안전하지만 PR 본문과 다르다.
3. 같은 설정에 봇 단 설정(`ladder`)이 없다. 위 Kyu 확인 항목의 까닭이다.
4. 기다리는 시간 5초가 Sonnet 에 충분한지는 진짜로 불러 봐야 안다. 넘으면 사람에게 간다.
5. 단가표에 새 모델을 더할 때 생각 설정 표에도 한 줄을 같이 더해야 한다.

## [REQ] 대조
1. **생각 설정 값:** 맞다. 공식 문서를 이번에 직접 읽었고 R0-1219-EW 의 줄과도 어긋나지 않는다.

| 모델 | 문서 | PR 이 보내는 값 |
| --- | --- | --- |
| Haiku 5.5 | `disabled` 는 effort `high` 이하에서 됨 | `disabled` + `low` |
| Sonnet 5.5 | `disabled` 안 됨 · `between_tools` 는 됨 | `low` 만 |
| Sonnet 5.6 | `disabled` · `between_tools` 둘 다 400 | `low` 만 |

2. **잘림 · 빈 답 · 오류 · 시간 초과:** 지어낸 응답 21가지 중 20가지가 손님 글 없이 사람에게 갔다. 나머지 하나는 nit 1 이다.
3. **열쇠:** 상대가 오류 글에 열쇠를 되돌려 주게 해도 답 · 장부 · 로그 · 콘솔에 없었다. 화면은 직접 띄워 보지 않았고, 서버 응답에 열쇠가 없는지 보는 기존 시험이 통과했다.
4. **열쇠 파일 없음:** 파일이 없거나 비어도 가짜 AI 로 뜬다. 기존 시험 통과. 이 PR 은 그 코드를 바꾸지 않았다.
5. **한도:** 남은 돈이 모자라면 호출 0.

## 확인
- 리뷰 주소: https://github.com/CuriocityDevAi/storeport/pull/761#pullrequestreview-6497957764 (`storeport/pull/761` 맞음 · COMMENT 리뷰 · 첫 줄 `판정: APPROVE` · 올리기 직전 head 같음)
- 임시 시험 `npx vitest run tests/real-ai/zz-probe.test.ts --testTimeout 30000` → 22개 통과, 종료 코드 0. 커밋하지 않고 지웠다.
- `npx vitest run tests/real-ai tests/{trial,trial-batch,wrong-ai,handoff,serve-admin,ladder,limits,fallback-budget,evals}.test.ts --testTimeout 60000 --hookTimeout 120000 --maxWorkers 4 --minWorkers 1` → 13개 파일 766개 통과, 실패 0, 종료 코드 0, 111초. (중괄호는 줄여 적은 것이고 실제로는 파일을 하나씩 적었다)
- `npx tsc --noEmit` → 종료 코드 0.
- 버릴 워크트리에서 했고 지웠다. 코드 수정 · 커밋 · push 0. 진짜 AI · 메시지 · 결제 호출 0. 바깥은 공식 문서 읽기, GitHub, `pnpm install`(내려받은 꾸러미 0)뿐이다.

## 미검증
- 진짜 AI 의 답 · 실제 토큰 수 · 걸리는 시간.
- 두뇌 시험 전체 1,921개(PR 본문의 수)는 다시 돌리지 않았다. 위 766개만 돌렸다.
- `m0/M0-1219-DH-report.md` 는 relay main 에 아직 없어 읽지 못했다. PR 본문으로 대신했다.

## 이연 순증감
0 (새로 미룸 0 · 끝낸 것 0)

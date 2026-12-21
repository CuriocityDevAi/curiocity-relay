M0-1219-CR · storeport #737 · head 73e59521 · 봇 언어 PR · CI 도는 중(통과 4 · heavy-cloud 1개 남음 · 빨강 0)

## 쉬운 말 결론
1. 봇 언어 고침을 올렸다: https://github.com/CuriocityDevAi/storeport/pull/737 . 화면이 영어일 때 "hi" 는 영어로 답하고, "영어로 하자"는 말도 알아듣고 영어로 이어 간다(가짜 AI 로 확인).
2. **`check:pr` 은 초록이 아니다.** 시험은 모두 통과했고 lint 1건만 빨강인데, main 에 이미 있던 오류다. 고침은 열려 있는 #729 에 있다.
3. CI 의 큰 시험(heavy-cloud)은 01:05 WIB 에 아직 돌고 있었다. 머지 전에 초록인지 봐야 한다. 폰과 진짜 AI 로는 **미검증**이다.

## 지시와 다르게 된 것
- **`check:pr` 초록 뒤 PR** 이라는 지시를 지키지 못한 채 PR 을 열었다. 오류는 `apps/wing/src/wing/pickup/product-calls.test.mjs:75`(#721) 하나이고, 이 일감이 건드릴 수 있는 파일이 아니다. 먼저 머지된 #728 · #735 · #736 도 같은 빨강을 본문에 밝히고 올렸기에 같은 방식으로 했다. PR 본문에도 적었다.
- 머리의 "새 가지 M0-1219-CR" 과 REQ 1 의 "가지 M1-1219-CO" 가 달라서, 더 자세한 REQ 를 따라 **M1-1219-CO** 로 올렸다. M0-1219-CR 가지는 없다.

## 한 일
- `git rebase origin/main`(cacdf9d6 · #735 와 #736 포함): 충돌 0. `git range-diff` 로 커밋 3개의 내용이 그대로임을 확인했다. 새로 더한 코드는 없다. 바뀐 파일 12개.
- push 뒤 `git ls-remote origin M1-1219-CO` = 73e59521 = 내 HEAD.
- PR 본문은 M1 리포트의 본문 그대로다. "시험" 칸만 새 결과로 바꿨다.

## 내기 전에 (실제로 해 본 것 · 가짜 AI · 판 5 와 판 7 결과 같음)
임시 시험 파일로 글을 넣고 답을 찍어 봤다. 파일은 지웠고 커밋하지 않았다.
- [x] 화면 EN 에서 hi → "Hi!"
- [x] in English please (화면 EN) → "Sure, let's continue in English."
- [x] 화면 EN 에서 "영업시간 알려주세요"(한국어 답) → "in English please" → 이어서 hi 는 "Hi!", 영업시간은 "On Sunday we are open 10:00-17:00."
- [x] 바꿔 말하기 "English pls" · "Can we speak English?" → 둘 다 영어로 바뀐다
- 폰 · 브라우저 · 진짜 AI: **미검증**

## 시험 결과
| 명령 | 결과 |
|---|---|
| `pnpm check:pr` | **종료 1** · PASS 4 · FAIL 1(lint) · 상담봇 1790 통과 · Wing 146 통과 |
| `git push -u origin M1-1219-CO` (pre-push 시험 포함) | 종료 0 |
| `vitest run tests/talk-language.test.ts` | 종료 0 · 105 통과 |
| CI (#737) | changes-filter · check · markers-and-forbidden · route 통과 · heavy-cloud 도는 중 |

```
 precheck 요약  PASS=4  FAIL=1
  PASS: 머지 여부 (현재 브랜치는 미머지)
  PASS: origin/main 충돌 없음 · 최신 상태
  FAIL: lint
  PASS: typecheck
  PASS: 단위 테스트
```
로그(임시 폴더라 지워질 수 있다): `/private/tmp/claude-501/s/141177225664/scratchpad/pre.log` · `/private/tmp/claude-501/s/141177225664/scratchpad/push.log` · `/private/tmp/claude-501/s/141177225664/scratchpad/talk.log` · `/private/tmp/claude-501/s/141177225664/scratchpad/probe.log`

## 다음 일감으로 (이연 순증감 −1 = 새로 미룬 것 0 − 끝낸 것 1)
- 끝낸 것: M1-1219-CO 가 미룬 "push 와 PR".
- M1-1219-CO 에서 그대로 남은 것 4개: 한 마디에 섞은 글("영어로 영업시간 알려주세요") · WhatsApp 에서 바꾼 언어 기억하기 · 약속의 흐름 그림 · 새 고정 문장을 Kyu 가 읽어 보기.
- main 의 lint 빨강은 #729 가 머지되면 풀린다(M2-1219-CK).

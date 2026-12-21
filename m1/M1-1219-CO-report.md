M1-1219-CO · storeport #없음(push 막힘) · head eb2df89a (로컬에만 있음) · 인사 언어 됨 · 언어 바꾸기 됨 · CI 안 돎

## 쉬운 말 결론
1. 화면이 영어일 때 "hi" 하면 영어로 답하고, "I want to use English to chat" 도 알아듣고 영어로 이어 간다. 한 · 영 · 인니 · 일 네 언어 모두 된다(가짜 AI 시험으로 확인).
2. **아직 올리지 못했다. PR 이 없다.** main 의 Wing 시험 하나가 이미 빨강이라 push 가 막힌다. 이번 변경 탓이 아니다.
3. M2 의 #735 가 머지되면 풀린다. 그 뒤 rebase 하고 push 해서 PR 을 열면 된다.

## 막힌 곳 · 누가 풀 수 있나
- 빨강: `apps/wing/src/wing/i18n/messages.test.mjs` 의 "네 언어의 열쇠와 끼워 넣는 값이 같다" (Wing 142 통과 · 1 실패).
- 까닭: #725 가 en · id 에서 지운 `ask.*` 글이, 뒤에 머지된 #728 의 ko · ja 에는 남아 있다. 이 가지의 해당 폴더는 main 과 똑같다.
- 푸는 길: 열려 있는 #735(M2-1219-CN)의 ko · ja 는 `ask` 열쇠가 en 과 같다. 이 가지와 합쳐 봐도 충돌이 없다.
- 직접 고치지 않은 까닭: 이 일감에서 Wing 은 `words.mjs` 만 허락됐고, `--no-verify` 는 금지, main 이 빨강이면 리포트로 끝내라고 되어 있다.
- 이어서 할 일(워크트리 `~/projects/storeport-wts/M1-1219-CO` · 커밋 3개): `git fetch && git rebase origin/main` → `pnpm check:pr` → `git push -u origin M1-1219-CO` → 아래 본문으로 PR.
- 30분 안 중간 push 는 지키지 못했다. push 를 세 번 했고 모두 막혔다. 앞의 두 번은 내 탓이다: 약속 꾸러미의 시험이 글자 그대로 찾는 두뇌의 줄을 내가 바꿨다. 고쳤고 지금은 통과한다.

## 내기 전에 (실제로 해 본 것)
시험 서버와 같은 한 벌(가짜 AI · 메모리 저장소)에 글을 넣었다. 판 5 와 판 7 설정의 결과가 같다.
- [x] 화면 EN 에서 hi → "Hi! …" (main 은 "Halo Kak! …")
- [x] 한국어 대화 중 in English please → "Sure, let's continue in English." 뒤이은 hi 와 영업시간도 영어 (main 은 사람에게 넘김)
- [x] 화면 ID 에서 안녕 → "Halo Kak! …" (main 은 한국어). REQ 1 에 적힌 대로다. "안녕하세요" 는 어느 화면에서나 한국어다
- 폰 · 브라우저 · 진짜 AI: **미검증**

## 시험 결과
| 명령 | 결과 |
|---|---|
| `git push` (pre-push) | 종료 1 · 약속 꾸러미 410 통과 · Wing 142 통과 · 1 실패(위) |
| `pnpm check:pr` | 종료 1 · 상담봇 1790 통과 · Wing 142 통과 · 1 실패(위) |
| 새 시험 `tests/talk-language.test.ts` | 105 통과 |

```
 precheck 요약  PASS=3  FAIL=2
  PASS: 머지 여부 (현재 브랜치는 미머지)
  PASS: origin/main 충돌 없음 · 최신 상태
  FAIL: lint
  PASS: typecheck
  FAIL: 단위 테스트
```
lint 오류 1개도 main 에서 온 것이다: `apps/wing/src/wing/pickup/product-calls.test.mjs:75` (#721). #735 의 파일 목록에는 없다. push 는 막지 않지만 `check:pr` 은 계속 빨강이다.

로그: `/private/tmp/claude-501/s/856346103859/scratchpad/push2.log` · `/private/tmp/claude-501/s/856346103859/scratchpad/pre.log` (임시 폴더라 지워질 수 있다)

## 다음 일감으로 (이연 순증감 +5 = 새로 미룬 것 5 − 끝낸 것 0)
1. push 와 PR (#735 머지 뒤)
2. "영어로 영업시간 알려주세요" 처럼 한 마디에 섞은 글 · "한국어 말고 영어로"
3. WhatsApp 창구에서 바꾼 언어를 다음 글까지 기억하기 (지금은 웹 대화만)
4. 약속의 흐름 그림에 "언어 바꾸기" 길 넣기 (지금 장부에는 `greeting` 종류로 적힌다)
5. 새 고정 문장을 Kyu 가 읽어 보기 (언어를 바꿨다는 말 네 언어 · 일본어 문장 전부)

---
## PR 본문 (그대로 쓰면 된다 · 시험 칸은 다시 돌린 요약으로 바꾼다)
제목: `feat(careagent): greet in the talk or screen language, switch language on request (M1-1219-CO)`

Kyu 가 폰 Wing(화면 영어)에서 "hi" 라고 하자 인니어로 답했고, "I want to use English to chat" 은 못 알아듣고 사람에게 넘겼다. 이제 짧은 인사는 앞 대화의 언어(없으면 화면 언어)로 답하고, 언어를 바꿔 달라는 말은 알아듣고 그 언어로 이어 간다.

## 전/후 대화
시험 서버와 같은 한 벌(가짜 AI)에 main 코드와 이 PR 의 코드를 각각 넣고 같은 글을 보냈다. 판 5 와 판 7 설정의 결과가 같다.

| 화면 | 손님 글 | 전 | 후 |
|---|---|---|---|
| EN | hi | Halo Kak! … | Hi! … |
| EN | I want to use English to chat | 사람에게 넘김 | Sure, let's continue in English. |
| EN | (한국어로 묻던 중) in English please | 사람에게 넘김 | Sure, let's continue in English. |
| EN | ↳ 이어서 hi | Halo Kak! … | Hi! … |
| ID | 안녕 | 안녕하세요! … | Halo Kak! … |
| ID | 안녕하세요 | 안녕하세요! … | 안녕하세요! … (그대로) |
| KO | hi | Halo Kak! … | 안녕하세요! … |
| KO | pakai bahasa Indonesia | 사람에게 넘김 | Baik Kak, kita lanjut dalam bahasa Indonesia. |
| JA | hello | Hi! … | こんにちは！… |
| JA | 한국어로 해주세요 | 사람에게 넘김 | 네, 이제 한국어로 답할게요. |
| EN | 日本語で | 사람에게 넘김 | はい、これからは日本語でお答えします。 |
| EN | ↳ 이어서 what time do you open today? | On Sunday we are open … | 日曜日は10:00-17:00に営業しています。 |

## 바뀐 것
- **짧은 인사** (hi · hello · hey · halo · hai · 안녕): 글만으로는 언어를 모른다고 본다. "안녕하세요" 는 지금처럼 한국어다.
- **언어 바꾸기** (한 · 영 · 인니 · 일): 마디 하나가 통째로 그 부탁일 때만 듣는다. "케이크에 영어로 이름 써 주세요" 는 부탁이 아니다. "I can't read Korean" 도 알아듣는다.
- 바꾼 언어는 손님이 다시 바꿔 달라고 할 때까지 간다. 그 사이 다른 언어로 적어도 답은 바꾼 언어다.
- 부탁뿐인 글에는 AI 를 부르지 않는다. 환불 · 사람 찾기가 섞이면 지금처럼 사람에게 간다. 봇이 꺼졌거나 대화가 한도보다 길어도 지금 길 그대로다.
- **일본어**: 화면 언어에 일본어가 생겨서(#728) 고정 문장 · 인사 · 답의 틀을 더했다. #725 에서는 일본어 글에 영어로 안내했는데, 가나가 있으면 일본어로 안내한다.
- Wing 은 `modules/ask/words.mjs` 와 그 시험만 고쳤다. 낱말 목록이 상담봇과 달라지면 시험이 떨어진다.

## 선택지
- A) AI 에게 언어 판단을 맡긴다 · B) 낱말이 보이면 바꾼다 · C) 마디가 통째로 부탁일 때만 코드가 바꾼다.
- 채택: C.
- 이유: 케이크 문구 같은 글을 잘못 잡지 않고, AI 값이 들지 않는다.

## 확인할 것
- [ ] 새 고정 문장(언어를 바꿨다는 말 네 언어 · 일본어 문장 전부)을 Kyu 가 읽어 본다
- [ ] 폰 Wing 화면 EN 에서 "hi" → 영어
- [ ] 한국어로 묻다가 "in English please" → 영어로 이어짐

## 알려진 것
- 폰 · 브라우저와 진짜 AI 로는 **미검증**이다.
- "영어로 영업시간 알려주세요" 처럼 한 마디에 섞으면 언어를 바꾸지 않는다. "한국어 말고 영어로" 도 아직 못 알아듣는다.
- 웹 대화가 아닌 창구(WhatsApp)에서는 바꾼 언어를 다음 글까지 기억하지 않는다.
- 언어 바꾸기 답은 판정 장부에 `greeting` 종류로 적힌다. 약속의 흐름 그림에는 이 길이 아직 없다.

## 시험
(여기에 다시 돌린 check:pr 요약)

processes: [careagent.brain, wing.storefront]

🤖 Generated with [Claude Code](https://claude.com/claude-code)

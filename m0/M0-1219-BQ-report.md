M0-1219-BQ · storeport #700 · head bcedc42f · 진짜 부름 0 · 고장 4가지 · 한도 80/100% · 열쇠 없으면 가짜 · CI 못 돎(#694 충돌 상속)

**막힌 것**: PR #700 은 #694(M3-1219-BE) 위에 쌓였고, #694 자체가 main 과 충돌(CONFLICTING · `src/ladder/answer.ts` · `choose.ts` · `text.ts` · `gates/spoken-values.ts` · 시험 3개). 그래서 GitHub CI 가 #700 에서 돌지 않는다. 그 파일들의 주인은 #694(M3-1219-BE) 쪽이라 이 일감에서는 고치지 않았다. #694 가 main 을 받아 충돌을 풀면 #700 도 main 을 받아 CI 를 돌리면 된다. 로컬 typecheck · 시험 · pre-push 훅은 통과했다.

쉬운 말 결론
1. 진짜 AI(Claude)를 잇는 코드와 지시문, 한 달 한도, 고장 처리는 다 만들었다. 다만 "시험해 보기"에서 스위치를 켜고 열쇠와 한도가 모두 있어야만 켜지고, 손님 쪽은 늘 가짜다.
2. 시험은 녹음한 가짜 응답 17가지로만 했다. 진짜 AI 를 부른 적은 0번이고, 바깥으로 나가려 하면 시험이 실패한다.
3. Kyu 가 직접 써 보려면 두 가지가 남았다: #694 충돌 풀기(→ CI), 그리고 시험해 보기 화면의 스위치를 이 코드에 잇는 L8 뒷부분(L7 뒤).

## 한 것
- `apps/careagent-brain/src/real-ai/` (새로): `prompts.ts`(지시문 파일 하나 · 판 1) · `connector.ts`(연결 자리 하나 + Anthropic fetch 연결) · `client.ts`(RealAi: 알아듣기 · 빠른 봇 · 똑똑한 봇 · 보내기 전 가리기 · 가린 값 되풀이 차단) · `budget-gate.ts`(한도 문) · `switch.ts`(chooseAi: 손님 길 늘 가짜) · `index.ts`
- `tests/real-ai/real-ai.test.ts` 17개 + `recorded.json`(녹음한 응답)
- 단가표는 기존 `cost/prices.json` 한 곳을 그대로 썼다(바꾸지 않음). 모델 기본값은 설계서 표 그대로(알아듣기 · 빠른 봇 Haiku 5.5 · 똑똑한 봇 Sonnet 5.5 · 앱 설정에서 읽음).
- 겹치지 않기: `src/trial/**` · admin `pages/trial/**` · `serve-admin.ts` · 약속 묶음 모두 손대지 않음.

## 실측
- `pnpm typecheck` (careagent-brain) → exit 0
- `npx vitest run` (careagent-brain) → Test Files 21 passed · Tests 1314 passed
- `npx vitest run tests/real-ai` → 17 passed
- 커밋 2개 모두 훅 통과(naming-check PASS · lint-staged) · push 2번 모두 pre-push 훅 통과 · `--no-verify` 안 씀
- `gh pr checks 700` → "no checks reported" (mergeable = CONFLICTING · #694 도 CONFLICTING)
- 🔴 중간 push 는 약 40분째(30분 목표보다 늦음). 상한 60분 안.

## 내기 전에 (스스로 깨뜨려 본 것)
- 로그 · 오류 글 · 장부에 열쇠나 손님 원문: 시험 "성공" 에서 장부 줄 + 로그 전체를 문자열로 만들어 열쇠 · 전화 · 이름 · 주소 · 원문 조각이 없음을 확인. 401 응답 본문에 열쇠를 되울린 녹음으로 오류 글 = "AI 연결이 401 를 돌려주었다" 뿐임을 확인. → 통과
- 한도에 닿은 순간 동시 두 부름: 쓴 돈 = 한도($10)에서 두 부름 동시 → 둘 다 안 부름 · fetch 0회. 한도 바로 앞(남은 150 나노달러 · 각 100)에서 장부를 같은 옛 값으로 읽게 해도 하나만 지나감. → 통과 (한 프로세스 안에서만 · 아래 다음 일감)
- 이상한 모양: 말만 한 답 · 틀린 JSON 칸 → askAnswer "failed"(손님에게 아무것도 안 감) · 장부엔 bad_output 과 쓴 토큰. → 통과
- 가린 전화번호 재등장: 답에 `[phone]` 표시 · `0812-3456-7890` 꼴 → 둘 다 버림("leaked"). → 통과
- 바깥 주소: 시험에서 진짜 Anthropic 주소로 보내면 no-network 가 막고 "AI 연결에 닿지 못했다" 로 실패 · 막힌 기록이 남음을 확인. → 통과
- 숫자를 쓴 글: "Rp 85.000 · sepuluh hari" · "sepuluh hari" · "besok" → 나가는 문(fillText)이 막음. → 통과
- 한도 빈칸: undefined · null · 0 · -1 · NaN → 모두 안 부름 · chooseAi 도 가짜. → 통과

## 선택 3줄
- 연결: SDK / fetch 직접 / LangChain → fetch 직접(의존성 0 · 녹음 끼우기 쉬움).
- 다시 부르기: 연결 안 / 두뇌·사다리 → 두뇌·사다리(이미 있는 차례 재사용 · 부름마다 장부 한 줄). 알아듣기 = 다시 → 예비 → 사람, 답 쓰기 = 빠른 → 똑똑한 → 사람.
- 동시 한도: DB 잠금 / 프로세스 안 잡아 두기 → 잡아 두기(시험해 보기는 서버 하나).

## 다음 일감으로
1. 여러 서버 프로세스가 같은 앱을 부를 때의 한도(지금은 프로세스 안에서만 잡아 두기 · 장부는 함께 봄).
2. 한도로 안 부른 줄이 장부에 failure "error"(금액 0)로 적힌다 — "budget" 같은 구분이 약속에 없음(약속 묶음 변경 필요).
3. 1시간 캐시 단가가 단가표에 없음(이 연결은 5분 캐시만 씀 · 1h 가 오면 장부 못 적음 → 더 안 부름).
4. AI 회사가 request_id 를 안 주면 진짜 AI 틀 검사에서 틀 밖이 되어 쓴 토큰이 0 으로 적힘(기존 askAi 동작).
5. (계획된 것) 시험해 보기 화면 스위치와 `admin-api/trial.ts` 에 chooseAi 잇기 = L8 뒷부분 · L7 뒤.
6. 첫 커밋 메시지의 processes 를 `careagent.brain` 으로 잘못 적음(정답 `care-agent.brain` · 두 번째 커밋과 PR 본문은 맞음 · force push 안 함).

## 이연 순증감
새로 미룬 것 4(위 1~4) − 끝낸 미룬 것 0 = **+4**

M1-1219-BS · storeport #700 APPROVE · blocker 0 nit 5 · 본 head bcedc42f1cf007d878ba705f01a856e884252243

쉬운 말 결론
1. 정말 되나: 진짜 AI 를 잇는 코드 · 지시문 · 한 달 한도 · 고장 처리는 설계서대로 되어 있다. 단가도 설계서와 같다(똑똑한 봇 한 번 약 $0.009, 빠른 봇 약 $0.00045). 다만 아직 어디에도 이어지지 않아 Kyu 가 화면에서 써 보려면 L8 뒷부분(스위치 잇기)이 있어야 한다.
2. 전과 똑같은가/안전한가: 기존 시험 1314개 모두 초록. 손님 길에서는 무엇을 넣어도 가짜 AI, 한도가 비면 안 부름, 시험에서 진짜 주소로 나가면 시험이 실패함을 직접 확인했다. 진짜 AI 를 부른 적 0번.
3. 머지해도 되나: 된다. 단 #694 가 main 과 충돌이라 CI 가 아직 안 돌았으니 CI 초록 뒤에. 그리고 L8 뒷부분에서 한도 문(gate)을 앱마다 하나로 두는 것을 꼭 확인해야 한다(nit 1).

Kyu 확인 항목: 없음(화면 스위치는 다음 일감).

## PR 리뷰
- 리포 · 번호 두 번 확인: `CuriocityDevAi/storeport` #700 · 가지 M0-1219-BQ · head bcedc42f (시작 · 올리기 직전 같음)
- 리뷰 주소: https://github.com/CuriocityDevAi/storeport/pull/700#pullrequestreview-6432971703 (COMMENTED · 같은 계정이라 COMMENT · 첫 줄 `판정: APPROVE` · commit_id bcedc42f)

## 본 것 (REQ)
1. 지시문 ↔ 설계서: "숫자는 코드가 넣는다"(규칙 1·3·8, 말로 쓴 숫자 · 날짜 말 예 포함) · "같은 지식, 그리고 일반 상식"(Umumnya/Generally/일반적으로는 + general:true + 숫자·가게 규칙·잠긴 종류 금지) 일치.
2. 스위치: `chooseAi` 는 where≠"trial" 이면 늘 가짜. real-ai 밖에서 chooseAi · RealAi · anthropicConnector 를 쓰는 곳 0 (grep) → 웹 창구 · WhatsApp · 상담함 어디서도 켜질 길 없음.
3. 한도: 비었음(undefined·null·0·-1·NaN·Infinity·"10") 모두 막힘 · 80% 알림 1번 · 100% 막힘 · 같은 문에 동시 두 부름 → 하나만 · 단가표에 없는 모델 → send 0회.
4. 바깥: 진짜 주소 + 기본 fetch 임시 시험 → "바깥으로 나가려 했다 ['connect']" 로 실패.
5. 비용: prices.json Haiku 100/500 · Sonnet 2000/10000 나노달러/토큰 = 설계서 $0.10/$0.50 · $2/$10 per 백만. 3000+300 토큰 → $0.009 / $0.00045 설계서와 같음.

## nit 5
1. chooseAi 부를 때마다 BudgetGate 새로 생김 → 요청마다 부르면 동시 보호 깨짐(임시 시험으로 두 문 둘 다 통과 확인). 지금은 부르는 곳 없어 무해 · L8 뒷부분 리뷰 조건.
2. 이름 가리기는 "nama saya / my name is / 제 이름은" 뒤만 ("aku Budi Santoso" 는 AI 로 감).
3. 지시문 "or copy the whole line word for word" — 코드가 통째 복사만 받아 위험 없음 · 삭제 권장(한 줄).
4. 주소 가리기 "jalan" 이 "jalan kaki" 도 가림 → 답이 leaked 로 버려질 수 있음(안전한 쪽).
5. CI 미실행(#694 충돌 상속 · "no checks reported").

## 실제로 친 명령 (worktree ~/projects/storeport-wts/M1-1219-BS · detached bcedc42f · 코드 수정 · push 없음)
- `pnpm install --frozen-lockfile --prefer-offline --filter ./apps/careagent-brain... --filter ./packages/careagent-contracts` → exit 0 (첫 설치는 contracts 의 zod 빠져 typecheck exit 2 · 환경 문제 · 다시 설치 뒤 해결)
- `pnpm typecheck` (careagent-brain) → exit 0
- `npx vitest run` (careagent-brain) → exit 0 · Test Files 21 passed · Tests 1314 passed
- 임시 탐침 `tests/real-ai/zz-review-probe.test.ts` → exit 0 · 7 passed (지움)
- 임시 `tests/real-ai/zz-review-outbound.test.ts` → exit 1 · 바깥 통신 막힘으로 실패(의도대로 · 지움)
- `gh pr checks 700` → no checks reported
- `gh pr review 700 -R CuriocityDevAi/storeport --comment --body-file …` → 올라감(주소 위)
- 진짜 LLM · WhatsApp · 결제 · 바깥 호출 0 · 실채널 · 8094/8095 · relay 폴더 쓰기 0

## 이연 순증감
새로 미룬 것 2(nit 1 gate 를 앱마다 하나로 · nit 2 이름 가리기 넓히기) − 끝낸 미룬 것 0 = **+2**

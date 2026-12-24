exec(open('/home/claude/oke/lib.py').read())
import subprocess
REQ='🔴 **Kyu 12-24 22:43 JST "맥북으로 AI 키 넣기 … 이거 하자. 실제 AI 가 아니여서, 지금 하는 테스트는 별 의미가 없어 · 빨리 AI 를 붙여보고싶어"** · 12-22 18:12 "응 바꿔줘"(근거 있는 AI) · 계획서 storeport #751(M0-1219-DD) "G1 · G2 를 열쇠보다 먼저, 늦어도 같이" · 모델 선택 = 계획서 권장안(Haiku 먼저 · 못 하면 Sonnet, Kyu 미답 · 권장 적용)'
mk('M0-1219-DF','storeport','상담봇',REQ,'없음 — 계획서 #751 의 G1 그대로','계획서 `docs/plans/careagent-grounded-ai-20261222.md`(가지 M0-1219-DD · #751) 6절 G1 줄 · 2절 넘기기 대사표',
'G1 진짜 AI 연결 고치기','Kyu 가 AI 열쇠를 넣고 진짜 AI 답을 써 보려 한다. 지금 연결은 답이 중간에 잘리거나 생각에 토큰을 다 써서 열쇠를 넣어도 제대로 안 된다. 그 연결부터 고친다.',
'계획서 G1 그대로:\n1. brain `src/real-ai/{connector,client}.ts`: 생각(thinking) 끄거나 줄이기 — 모델마다 받는 값이 다르니 모델별로 · 출력 한도 올리기 · 잘린 답(stop_reason=max_tokens)을 따로 세고 넘기기로.\n2. 모델 = Haiku 먼저, 근거 검사에 걸리거나 잘리면 Sonnet 한 번(권장안) · 모델 이름은 설정 한 곳.\n3. `src/trial/batch.ts` 의 `MAX_OUT`.\n4. 가짜 AI 시험(같은 꼴 응답)으로 잘림 · 모델 바꿈 · 생각 끄기 확인. 기존 `must-go-human` · `wrong-ai` 초록.\n- 🔴 진짜 AI 호출 0(열쇠 없음) · 손님 길 스위치 손대지 않음(G10) · G2 파일(`facts.ts` · `ladder/`)은 M2 가 동시에 함 — 건드리지 않음 · 10분에 첫 push · 30분에 PR.',
'- PR 본문 = 계획서 G1 대사 · Kyu 가 열쇠 넣은 뒤 "시험해 보기"에서 볼 것 3줄.','brain `src/real-ai/**` · `src/trial/batch.ts` · 그 시험','M0-1219-DF · storeport #<번호> · G1 진짜 AI 연결',['열쇠가 없을 때 지금처럼 가짜 AI 로 조용히 돌아가는지'])
mk('M2-1219-DH','storeport','상담봇',REQ,'없음 — 계획서 #751 의 G2 그대로','계획서 `docs/plans/careagent-grounded-ai-20261222.md`(가지 M0-1219-DD · #751) 6절 G2 줄 · 1절 "AI 에게 상품 값 · 영업시간 · 주소가 전달되지 않음"',
'G2 가게 자료 묶음을 코드가 모아 AI 에게 넘기기','진짜 AI 가 답하려면 상품 값 · 영업시간 · 픽업 규칙 · 주소를 받아야 하는데 지금은 하나도 안 넘어간다. 코드가 이 자료를 모아 AI 에게 주게 한다.',
'계획서 G2 그대로:\n1. brain `src/facts.ts`: 상품(물어본 상품 우선 · #752 의 상품 읽기 재사용) · 옵션 · 크기 · 영업시간 · 픽업 규칙 · 주소 · FAQ 를 코드가 모은 자료 묶음. AI 의 `lookups` 에 기대지 않는다.\n2. `src/ladder/{answer,text}.ts`: "빠른 봇은 모든 빈칸을 써야 한다" 규칙 → "물어본 상품의 빈칸".\n3. 자료가 비면 비었다고 표시(지어내기 막기는 그대로 · 숫자는 코드가 넣는 지금 방식 유지).\n4. 시험: 자료 묶음 내용 · 크기 질문 · 영업시간 질문 · 자료 없음 → 넘기기. `must-go-human` · `wrong-ai` 초록.\n- 🔴 진짜 AI 호출 0 · `src/real-ai/**` 는 M0 가 동시에 함 — 건드리지 않음 · 가게 실제 값은 코드에 넣지 않음(상품 서버 · 설정에서 읽기) · 10분에 첫 push · 30분에 PR.',
'- PR 본문 = 계획서 G2 대사 · 자료 묶음 예시(시험 상품).','brain `src/facts.ts` · `src/ladder/{answer,text}.ts` · 그 시험','M2-1219-DH · storeport #<번호> · G2 가게 자료 묶음',['자료 묶음 크기가 질문당 비용(월 $10)에 맞는지 토큰 수 어림'])
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'Kyu 22:43 "빨리 AI 를 붙여보고싶어" · iPhone 진동 우회 안 씀 → G1 M0-1219-DF · G2 M2-1219-DH 동시 · Kyu 는 지금 맥북에서 ds careagent-admin key','빨리 AI 를 붙여보고싶어')
hand([(r'^- M0: .*$','- M0: **DF(G1 진짜 AI 연결)**'),(r'^- M2: .*$','- M2: **DH(G2 가게 자료 묶음)**'),(r'M0-1219-DF','M0-1219-DG'),(r'M2-1219-DH','M2-1219-DI')])

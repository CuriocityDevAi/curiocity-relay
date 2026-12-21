exec(open('/home/claude/oke/lib.py').read())
import subprocess
mk('M1-1219-CT','storeport','상담봇','🔴 **Kyu 12-21 21:23 JST "이정도의 말을 못알아듣는 수준이면 안되거든. 즉 수준을 높여야겠어"** · 23:57 폰 실기("I want to use English to chat" → 사람에게 넘김) · storeport PR #737 · R0-1219-DZ CHANGES blocker 2','#737 리뷰가 막은 두 곳을 고친다(나머지는 맞다고 함).','`r0/R0-1219-DZ-report.md` Blocker 절(고칠 곳과 방법이 적혀 있음) · PR #737 리뷰',
'#737 봇 언어 blocker 2 고침','"is this Korean?" · "I like Japanese" 처럼 물건 · 사람 이야기에서 대화 언어가 바뀌고, "그 언어를 못 한다"는 말을 사람에게 넘긴다.',
'1. blocker 1: 리뷰 문구대로 두 파일(`web-chat/words.ts` · Wing `words.mjs`)에 물건 · 사람 이야기 꼴을 거르는 규칙 · 시험.\n2. blocker 2: 리뷰 문구대로 "못 한다" 말을 언어 바꾸기로 처리 · "그만 보내세요" 류는 지금처럼 사람에게.\n3. 리뷰 재현 문장을 시험으로(4언어).\n- 🔴 기존 가지 `M1-1219-CO`(PR #737)에 커밋 · 새 PR 금지 · 실제 LLM 0 · 10분에 push · `--no-verify` 금지.',
'- PR 본문 전/후 표에 리뷰 문장 추가.','#737 이 건드린 파일과 그 시험','M1-1219-CT · #737 · head <sha> · blocker 2 고침 · CI',['is this Korean? 뒤 영어 질문','I don\'t speak Indonesian','그만 보내세요'])
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'머지 #738(L4) · #729 APPROVE(M0-CS · CI 대기) · #737 CHANGES(R0-DZ blocker 2) → M1-1219-CT · L5 #739 올라옴','계속 자동작업을 진행해줘')
hand([(r'^- M1: .*$','- M1: CS #738 L4 머지 → **CT(#737 blocker 2)**'),(r'^- M0: .*$','- M0: CS #729 APPROVE · 비었음 → #739 리뷰 예정'),(r'^- R0: .*$','- R0: DZ #737 CHANGES · 비었음'),(r'M0-1219-CT · M1-1219-CT','M0-1219-CT · M1-1219-CU')])

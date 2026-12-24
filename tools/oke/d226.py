exec(open('/home/claude/oke/lib.py').read())
import subprocess
mk('M0-1219-DI','storeport','상담봇','🔴 **Kyu 12-22 18:12 "응 바꿔줘"** · 12-24 22:43 **"빨리 AI 를 붙여보고싶어"** · R0-1219-EW: 계획서 #751 CHANGES (blocker 3 · nit 4)','없음','storeport PR #751 의 R0-1219-EW 리뷰 코멘트(넣을 문장이 그대로 적혀 있음) · r0/R0-1219-EW-report.md',
'#751 계획서 고침 — 리뷰 blocker 3개','G1 ~ G11 이 모두 이 계획서를 보고 만들어진다. 자료에 없는 말을 막는 일감과 일본어를 열 때의 구멍, 싼 AI 부터 시작하는 규칙이 빠져 있어 지금 채운다.',
'1. 가지 `M0-1219-DD`(#751)에서 blocker 1 · 2 · 3 을 리뷰에 적힌 문장대로 넣는다(G3 · G4 · G2 줄과 통과 조건).\n2. nit 4개 중 문장 고침인 것도 함께. #752 머지 뒤 달라진 크기 · 맛 줄, 생각 설정 값, 비용 표 줄.\n3. Kyu 결정 반영: 모델 = Haiku 먼저 · 못 하면 Sonnet / 가게 자료 = 질문 20개에 가게가 한 줄씩. 둘째 것은 Kyu 가 물어본 뒤 권장안으로 설명함(확정 답 아님)이라고 적는다. 셋째(어디부터 켜나)는 미정으로 둔다.\n- 🔴 문서만 · 코드 0줄 · G1 가지(M0-1219-DH)는 건드리지 않는다 · 10분에 push.',
'- PR 코멘트에 blocker 별 고친 줄.','`docs/plans/careagent-grounded-ai-20261222.md` 만','M0-1219-DI · storeport #751 · 계획서 고침',['고친 문장이 리뷰의 문장과 뜻이 같은지'])
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'R0-1219-EW #751 CHANGES(blocker 3) → M0-1219-DI 계획서 고침(DH 뒤 자동) · 보류: G1 PR 에서 모델별 생각 값 확인(R0-1219-EW 보고) · G2 PR 에 "Haiku 에서 시작" 한 줄 더하기(M2-1219-DJ 결과 뒤) · 비용 = Sonnet 만이면 월 $10 에 약 660건','빨리 AI 를 붙여보고싶어')
hand([(r'^- R0: .*$','- R0: 대기(#760 리뷰 예정)'),(r'M0-1219-DI','M0-1219-DJ')])

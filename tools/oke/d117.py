exec(open('/home/claude/oke/lib.py').read())
import subprocess
rv('M0-1219-BZ','storeport','POS',706,'M2-1219-BX','4c6a465d87b46c01ea20f2326dab26424030fa1e','M2-1219-BY','🔴 M0-1219-BW blocker 1(나눠 내기 20,000/60,000 이 "Paid") 고침 · storeport PR **#706** **재판정**',
'"일부 결제가 여전히 Paid · 다 낸 주문이 Partially · 환불 섞인 일부 결제가 틀림"','`apps/commerce-core/src/api/admin/pos/orders-list/**`','#706 재리뷰','지난 판정(M0-1219-BW)에서 내가 재현한 것만 다시 본다.',
'1. 지난 재현(20,000/60,000 draft)을 그대로 다시.\n2. POS `toPayState` 가 `partially_captured` 를 무엇으로 그리는지(M2 PR 본문 한 줄)가 맞는지.\n'+RT,'POS 주문 검색.')
mk('M1-1219-CB','storeport','상담봇',AI+' · M1-1219-CA 못 고친 것: 인사 답이 한국어가 아님 · 판 6 작별에 첫 인사','#708 값 · 시간 · 위치 · 메뉴 한국어 답(APPROVE) · 인사에 바로 답(CA).','`m1/M1-1219-CA-report.md` "못 고친 것"',
'인사를 손님 언어로 · 작별은 작별로','Kyu 가 한국어로 "안녕하세요" 치면 인니어 인사가 나온다. 첫 인상이다.',
'1. 파일 범위를 연다: `packages/careagent-contracts/src/easy-answers.ts` · `apps/careagent-brain/src/answer.ts`(+ 그 시험).\n2. 인사 답을 손님이 쓴 언어로(한국어 · 영어 · 인니어). 설정에 언어별 인사가 없으면 지금 인사 그대로(지어내지 않음).\n3. 판 6: "안녕히 계세요" · "bye" · "dadah" 는 작별 답 또는 매장 — 첫 인사로 답하지 않게.\n4. 판 5 · 판 6 둘 다 시험.\n- 🔴 `--no-verify` 금지 · 20분에 push.',
'- PR 본문에 세 언어 인사 · 작별 표.','위 두 파일 · #708 이 건드린 파일 · 그 시험만.','M1-1219-CB · #708 · head <sha> · 인사 손님 언어 · 작별 · CI',
['인사 설정이 한 언어만 있을 때','"halo kak" 처럼 존칭 붙은 인니어 인사'],
branch='기존 가지 `M1-1219-BZ`(PR #708)에 커밋을 더한다 · 새 PR 금지')
mk('M3-1219-BR','storeport','상담봇',AI+' · M3-1219-BO "다음 일감" 1 · 2 · 3','#707 머지됨(늦으면 봇 · 거절 · 한도 — 두뇌 안에서만 동작).','`m3/M3-1219-BO-report.md` "다음 일감으로"',
'늦으면 봇을 실제로 돌게 + Wing 창에 늦은 답 · 거절 · 한도 말 띄우기','지금은 1분마다 시간을 보는 서버가 없어 "늦으면 봇"이 Wing 에서 안 돈다. Kyu 가 Wing 에서 AI 와 대화할 때 이게 돌아야 한다.',
'1. 서버가 1분마다 `managerWatch.tick` 을 부르고 `late: answerLate` 를 넘긴다(설계심 · 시험에서는 시계를 주입).\n2. 웹 창구(`web-chat/inbox.ts` 의 `send`)가 `late:` 답을 띄운다. 거절 · 한도 말은 약속의 `notice` 모양으로.\n3. 늦은 답의 상태 넘어감을 허락 표에 더할지 — 권장안으로 진행하고 PR 본문에 선택지 · 채택 · 이유 3줄.\n4. 시험: 가짜 시계로 정각 1통 · 매니저가 먼저 답하면 0통 · Wing 창에 늦은 답이 뜸.\n- 🔴 `answer.ts` · `easy-answers.ts` 는 M1 이 쓰는 중 — 건드리지 않는다. 겹치면 멈추고 리포트.\n- 🔴 `--no-verify` 금지 · 25분에 push · 30분에 PR.',
'- PR 본문 확인 항목: Wing 창에서 매니저가 안 답하면 정한 시간 뒤 봇 답이 뜸.','`apps/careagent-brain/src/server*` · `managerWatch` 쪽 · `apps/careagent-brain/src/web-chat/**` · 약속(`packages/careagent-contracts`)의 notice/허락 표 · 그 시험. **`answer.ts` · `easy-answers.ts` 제외.**','M3-1219-BR · storeport #<번호> · head <sha> · 1분 tick · Wing 늦은 답 · notice · CI',
['서버가 꺼졌다 켜질 때 tick 이 두 번 돌지','번호표 장부가 메모리라 재시작 뒤 사라지는 것(전부터 · 손대지 말고 적기만)'],
branch='새 가지 `M3-1219-BR` 를 storeport main(#707 머지 뒤)에서 · PR 하나')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'머지 #707(L4) · 발부 M0-1219-BZ(#706 재리뷰) · M1-1219-CB(#708 인사 언어) · M3-1219-BR(1분 tick · Wing 늦은 답)','나는 wing 을 바뀐 디자인으로 빨리 써보고 싶고, 그 안에서 ai 와 대화도 해보고싶어')
hand([(r'^- M0: .*$','- M0: **BZ(#706 재리뷰)**'),(r'^- M1: .*$','- M1: **CB(#708 인사 손님 언어 · 작별 · 가지 M1-1219-BZ)**'),(r'^- M3: .*$','- M3: **BR(1분 tick · Wing 창 늦은 답 · notice)**'),(r'^- R0: .*$','- R0: DD #707 APPROVE → 머지 · 쉼'),(r'\*\*#703\(한 달 쓴 돈 기억\)\*\*','**#703(한 달 쓴 돈 기억)** · **#707(L4)**'),(r'M0-1219-BZ · M1-1219-CB · M2-1219-BZ · M3-1219-BR · R0-1219-DE','M0-1219-CA · M1-1219-CC · M2-1219-BZ · M3-1219-BS · R0-1219-DE')])

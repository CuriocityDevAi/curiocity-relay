exec(open('/home/claude/oke/lib.py').read())
import subprocess
rv('R0-1219-DG','storeport','상담봇',708,'M1-1219-BZ','1082686b68a06892c42b1c106cace100414c263d','M1-1219-CA · M3-1219-BT',AI+' · #708 인사 커밋(M1-1219-CA · M3-1219-BT) · storeport PR **#708** **재판정**(M0-1219-BY 가 5c092ad1 에 APPROVE)',
'"인사가 손님 언어가 아님 · 인사+질문에서 질문을 버림 · main 머지로 #707 · #709 동작이 깨짐 · 진짜 AI 호출"','`packages/careagent-contracts/src/easy-answers.ts` · `apps/careagent-brain/src/answer.ts`','#708 재리뷰','Kyu 가 지금 Wing 에서 한국어로 AI 와 대화하려 한다. 첫 인사가 이것이다.',
'1. 5c092ad1 이후 커밋만 본다(`git diff 5c092ad1 1082686b`).\n2. 한 · 영 · 인니 인사 · "안녕하세요 나스타 얼마예요?" · 작별(판 5 · 판 6 — 판 6 한국어 작별 미해결은 nit 로).\n3. main 머지 충돌 해결이 #707 · #709 동작을 살렸는지.\n'+RT,'Wing 안 대화.')
rv('M3-1219-BU','storeport','상담봇',712,'M1-1219-CC','9371a46f2bd20dfe2c2fc00935a9906955a8705b','M1-1219-CC',AI+' · CareAgent 설계 일감 T1 · storeport PR **#712** **첫 판정**',
'"예상 비용보다 많이 씀 · 한도에서 안 멈춤 · 진짜 AI 가 가짜 AI 자리에서 불림 · 결과가 손님 추세에 섞임"','`apps/careagent-brain/src/trial/**` · `src/admin-api/trial-batch.ts` · admin `src/pages/trial/batch/`','#712 T1 리뷰','Kyu 가 진짜 AI 를 켜고 단추 하나로 돈을 쓸 수 있는 곳이다.',
'1. 예상 비용 계산 · 한도 멈춤 · 스위치 끄면 멈춤.\n2. 결과가 `test` 표시로 남아 품질 추세에 안 섞이는지.\n3. migration 번호가 #711 · #714 와 겹치지 않는지.\n'+RT,'CareAgent 시험해 보기.')
rv('M1-1219-CD','storeport','상담봇',713,'M0-1219-CB','d0b236165312dd381559bd972e5d651269e6c79c','M0-1219-CB',AI+' · CareAgent 설계 일감 L6-1(계산) · storeport PR **#713** **첫 판정**',
'"설정과 다른 길을 그림 · 늦으면 시간이 틀림 · 빈 설정에서 깨짐"','`apps/careagent-admin/**` 흐름 그림 계산','#713 L6-1 리뷰','작은 계산 PR 이다.',
'1. 설계서 "흐름 그림"(103줄~) · 512줄 설정 표와 결과 표 대조. 15분 안에.\n'+RT,'CareAgent 관리자.')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'발부 R0-1219-DG(#708 재리뷰) · M3-1219-BU(#712 리뷰) · M1-1219-CD(#713 리뷰)','계속 작업 진행해줘.')
hand([(r'^- M1: .*$','- M1: CC #712(T1) 착지 → **CD(#713 리뷰)**'),(r'^- M3: .*$','- M3: BT #708 인사 착지 → **BU(#712 리뷰)**'),(r'^- R0: .*$','- R0: DF #711 APPROVE(heavy 대기) → **DG(#708 재리뷰)**'),(r'M1-1219-CD · M2-1219-CC · M3-1219-BU · R0-1219-DG','M1-1219-CE · M2-1219-CC · M3-1219-BV · R0-1219-DH')])

exec(open('/home/claude/oke/lib.py').read())
import subprocess
rv('R0-1219-DM','storeport','Wing',718,'M0-1219-CE','9a73b7a2','M0-1219-CE','🔴 **Kyu 12-21 15:11 JST Wing 로그인 승인** · 계획서 PR #715 일감 L1 · storeport PR **#718** **첫 판정**',
'"계획서 L1 재현이 그대로 · POS 포인트 적립이 깨짐 · 정상 가입이 막힘"','`apps/commerce-core/src/**` 해당 부분','#718 L1 리뷰','계획서(#715 · storeport)가 먼저 하라고 한 서버 쪽 일이다.',
'1. 계획서 2절 재현을 그대로 돌린다. POS 포인트 적립(번호 입력) 그대로인지.\n- 🔴 약점 자세한 설명은 relay 리포트에 쓰지 않는다(PR 안에만 · 리포트는 판정 · 개수만).\n'+RT,'주문 서버 고객.')
mk('M0-1219-CF','storeport','상담봇',AI+' · CareAgent 설계 일감 **L6-2**(화면)','L6-1 계산(#713 머지됨 · 설정 → 세 칸 길).','storeport `docs/plans/careagent-design-20261220.md` "### 흐름 그림"(103줄~) · 표 914줄 9번 · #713 의 계산 함수',
'L6-2 흐름 그림 화면을 세 칸으로','매니저가 지금 설정이 손님 질문을 어떤 길로 보내는지 한눈에 본다. 계산은 이미 머지됨 — 화면만.',
'1. 기존 흐름 그림 화면(봇 · 사람 두 길)을 #713 계산으로 세 칸(빠른 봇 → 똑똑한 봇 → 사람) + 화살표("늦으면 N분")로.\n2. 칸을 누르면 그 설정 화면으로.\n3. 폰 · 노트북 폭 스샷.\n- 🔴 **15분에 첫 push · 20분에 PR** · `--no-verify` 금지 · 색은 의미 변수.',
'- PR 본문 확인 항목: 설계심 상담봇 관리자 [흐름 그림] 세 칸.','`apps/careagent-admin/**` 흐름 그림 화면 파일과 그 시험만(품질 화면 `pages/quality/**` 는 M2 · 건드리지 않음).','M0-1219-CF · storeport #<번호> · head <sha> · 세 칸 화면 · 스샷 · CI',
['똑똑한 봇 꺼짐 · 늦으면 시간 빔'],branch='새 가지 `M0-1219-CF` 를 storeport main 에서 · PR 하나')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'머지 #716(MENU · 언어) · #714(C1) · 발부 R0-1219-DM(#718) · M0-1219-CF(L6-2)','언어 고르기는, 맨 위로 하자.')
hand([(r'^- M0: .*$','- M0: CE #718(L1) 착지 → **CF(L6-2 흐름 그림 화면)**'),(r'^- R0: .*$','- R0: DJ #716 · DK #717 · DL #714 APPROVE → **DM(#718)**'),(r'\*\*#713\(L6-1\)\*\*','**#713(L6-1)** · **#716(MENU · 언어)** · **#714(C1)**'),(r'M0-1219-CF · M1','M0-1219-CG · M1'),(r'R0-1219-DM$','R0-1219-DN')])

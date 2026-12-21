exec(open('/home/claude/oke/lib.py').read())
import subprocess
LG='🔴 **Kyu 12-21 15:08 JST "와츠앱같은 체널을 통해서 들어온 주문의 경우, 전화번호를 로그인 아이디로 쓰는 … (이 부분은 아주 중요해서 확인하는거야)"** · 15:11 "번호는 확인된 것만 계정에 잇기" · 22:02 결정 4개 권장안'
mk('M2-1219-CV','storeport','로그인',LG+' · L6 storeport PR #741(R0-1219-EB APPROVE)','#739(L5) squash 머지로 #741 이 main 과 부딪힘(dirty).','PR #741',
'#741 main 합치기','L6 가 리뷰는 통과했는데 L5 가 먼저 들어가면서 main 과 어긋났다.',
'1. 가지 `M2-1219-CT` 에 origin/main merge · 부딪히면 main(L5 squash · L11) 쪽을 살리고 L6 만 얹는다.\n2. 시험 · `pnpm check:pr` 초록 → push(force 금지) · PR 본문 첫 줄 "#739 머지 뒤" 지우기.\n- `--no-verify` 금지 · 새 PR 금지.',
'- PR 본문에 부딪힌 파일.','#741 이 건드린 파일만','M2-1219-CV · #741 · head <sha> · main 합침 · CI',['L6 경우 표 시험 다시'])
rv('R0-1219-ED','storeport','상담봇',742,'M2-1219-CU','dbeb37972fefc054130dfcbe4ef4bbf8f269bdbd','M2-1219-CU',LG+' · 계획서 #715 표 L13 · storeport PR **#742** 첫 판정','"확인 안 된 번호로 계정 정보를 줌 · 번호 바꾼 뒤 옛 번호로 계정 정보가 나옴 · 남의 번호를 자기 번호로 바꿈 · 실제 WhatsApp · LLM 호출 섞임"','상담봇 계정 길','#742 로그인 L13 리뷰','상담봇이 엉뚱한 사람에게 계정 정보를 말하면 안 된다.','1. PR 본문 경우 표 재현.\n'+RT,'상담봇 계정.')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'머지 #740(L11) · #741 APPROVE → M2-1219-CV(main 합침) · 발부 R0-1219-ED(#742 L13 리뷰) · L8 #743 · L7 #744 열림','계속 자동작업을 진행해줘')
hand([(r'^- M2: .*$','- M2: CU #742 L13 → **CV(#741 main 합침)**'),(r'^- R0: .*$','- R0: EB #741 · EC #740 APPROVE → **ED(#742 L13 리뷰)**'),(r'M1-1219-CV · M2-1219-CV','M1-1219-CV · M2-1219-CW'),(r'R0-1219-ED','R0-1219-EE')])

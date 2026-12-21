exec(open('/home/claude/oke/lib.py').read())
import subprocess
LG='🔴 **Kyu 12-21 15:08 JST "와츠앱같은 체널을 통해서 들어온 주문의 경우, 전화번호를 로그인 아이디로 쓰는 … (이 부분은 아주 중요해서 확인하는거야)"** · 22:02 결정 ① 확인된 번호 주문만 자동 · 손으로 친 번호는 손님이 "내 주문 맞나요?" · 결정 ③ 비로그인 주문 포인트는 "내 주문" 누를 때 · 계획서 #715 표 L5'
mk('M2-1219-CS','storeport','로그인',LG,'#738(L4)이 squash 로 머지되어 #739 가 main 과 부딪힘(dirty).','PR #739',
'#739 main 합치기','L4 가 먼저 들어가면서 그 위에 쌓은 L5 가 main 과 어긋났다. 합쳐서 머지할 수 있게 만든다.',
'1. 가지 `M2-1219-CR` 에 origin/main merge · 부딪히면 main(L4 squash) 쪽을 살리고 L5 만 얹는다.\n2. 시험 · `pnpm check:pr` 초록 → push(force 금지).\n3. PR 본문 첫 줄 "#738 머지 뒤" 지우기.\n- `--no-verify` 금지 · 새 PR 금지.',
'- PR 본문에 부딪힌 파일.','#739 가 건드린 파일만','M2-1219-CS · #739 · head <sha> · main 합침 · CI',['L5 경우 표 시험 다시'])
rv('M0-1219-CT','storeport','로그인',739,'M2-1219-CR','e4dab6d30a533a329e55fc0b50600e0065fea820','M2-1219-CR',LG+' · storeport PR **#739** 첫 판정(내용 판정 · main 합침은 M2-1219-CS 가 따로 · 합침 커밋은 보지 않아도 됨)','"손으로 친 번호 주문이 자동으로 붙음 · 번호 옮긴 뒤 옛 주문이 새 계정에 보임 · 포인트가 두 번 쌓임 · 다른 계정 주문을 \'내 주문\'으로 가져감"','옛 주문 가져오기','#739 로그인 L5 리뷰','남의 주문이 내 계정에 붙으면 안 되는 핵심 규칙이다.','1. PR 본문 경우 표 재현.\n'+RT,'로그인.')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'#739 L5 dirty → M2-1219-CS(main 합침) · M0-1219-CT(#739 리뷰) · #737 고침 push 됨(75d7ef66)','계속 자동작업을 진행해줘')
hand([(r'^- M2: .*$','- M2: CR #739 L5 → **CS(#739 main 합침)**'),(r'^- M0: .*$','- M0: **CT(#739 L5 리뷰)**'),(r'M0-1219-CT · M1-1219-CU · M2-1219-CS','M0-1219-CU · M1-1219-CU · M2-1219-CT')])

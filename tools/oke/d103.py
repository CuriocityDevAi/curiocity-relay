exec(open('/home/claude/oke/lib.py').read())
import subprocess
mk('M0-1219-BT','relay','설계심',AI+' · Wing 안 대화(W3 #696 머지 · W4 #698 머지 대기)를 **설계심에서 켜기**','`sim/core/**` · storeport · 상담봇 관리자 앱 설정의 기존 값.',
'storeport #698 · #696 본문의 켜는 값(`WING_ASK` · `WING_ASK_URL` · `WING_ASK_SECRET` · `WING_ASK_APP_ID`) · relay `sim/apps/wing/**` · `sim/apps/careagent-admin/**`(ds care on)',
'설계심 — `ds wing on` 에서 상담봇과 묶어 Wing 안 대화 켜기','Kyu 가 Wing 화면에서 묻기 칸에 글을 넣고 상담봇의 답(지금은 가짜 AI)을 받으려면, 설계심이 Wing 과 상담봇 서버를 같이 띄우고 서로 이어야 한다.',
'1. `ds wing on` 이 상담봇 서버(웹 창구 문 · 가짜 AI)도 같이 띄우고 Wing 에 켜는 값 넷을 넘긴다. 비밀값은 켤 때마다 새로 만들고 화면 · 로그 · relay 에 남기지 않는다. 앱은 시험 앱(Toko Kue Zuvelo 같은 가짜).\n2. 상담봇이 안 뜨면 Wing 은 묻기 칸 없이 전처럼 뜬다.\n3. 걷기 하나: 상품 화면 → 묻기 → 답 창 → 최소화 → 사람에게 넘김.\n4. #698 이 아직 main 에 없으면 그 가지로 시험하고 PR 본문에 적는다.\n5. Kyu 안내 5줄.\n'+five5,
'- PR 본문: 켜는 명령 · 시간 · 사진.','`sim/apps/wing/**` 의 설정 · 걷기 · 안내.','M0-1219-BT · relay #<번호> · head <sha> · Wing 안 대화 한 바퀴 · 상담봇 없을 때 칸 0 · 남는 것 0 · CI',
['끈 뒤 상담봇 프로세스 · 포트 · 임시 DB 0','`ds care on` 과 같이 켜도 포트가 안 겹치는지','비밀값이 프로세스 명령 줄에 안 보이는지'],branch='새 가지 `M0-1219-BT` 를 relay main 에서 · PR 하나')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'발부 M0-1219-BT(설계심 ds wing on 에서 Wing 안 대화 켜기)','그 안에서 ai 와 대화도 해보고싶어.')
hand([(r'^- M0: 비어 있음 / ','- M0: **BT(ds wing on 에서 Wing 안 대화 켜기)** / '),(r'M0-1219-BT · M1','M0-1219-BU · M1')])

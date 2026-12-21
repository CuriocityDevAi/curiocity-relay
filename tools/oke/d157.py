exec(open('/home/claude/oke/lib.py').read())
import subprocess
mk('M1-1219-CL','storeport','로그인','🔴 **Kyu 12-21 15:08 JST "전화번호를 로그인 아이디로 쓰는 … (이 부분은 아주 중요해서 확인하는거야)"** · 22:02 결정 4개 권장안 · storeport PR #715 · M0-1219-CJ CHANGES blocker 3','#715 계획서의 뒤쪽 규칙 세 곳을 Kyu 결정에 맞춘다.','`m0/M0-1219-CJ-report.md` Blocker 절(고칠 문구가 그대로 있음) · PR #715 리뷰 코멘트',
'#715 로그인 계획서 blocker 3 고침','앞부분 결정과 뒤쪽 세부 규칙이 어긋나 있다. 그대로 만들면 번호를 옮길 때 다른 사람 주문 · 포인트가 넘어갈 수 있다.',
'1. 리뷰가 적은 blocker 3개를 리뷰의 고칠 문구대로(B2 먼저).\n2. nit 6개는 한 줄로 끝나는 것만, 나머지는 PR 본문 "다음에" 에.\n- 🔴 **기존 가지 `M2-1219-CC`(PR #715) 에 커밋을 더한다 · 새 PR 금지** · 문서만 · 10분에 push · `--no-verify` 금지.',
'- PR 본문에 blocker 마다 고친 줄 위치.','`wing-login-20261221.md` 만 (리뷰 9절의 다른 문서 두 개는 건드리지 않음)','M1-1219-CL · #715 · head <sha> · blocker 3 고침',['결정 4개 문장과 고친 줄을 나란히 놓고 읽기'])
rv('M3-1219-CF','storeport','상담봇',725,'M1-1219-CK','97253dd7441d2e147d0336955882ab47978d453d','M1-1219-CK','🔴 **Kyu 12-21 21:23 JST "오타가 나서 안녕허세요 … 이정도의 말을 못알아듣는 수준이면 안되거든."** · storeport PR **#725** **재판정**(M3-1219-CD blocker 1 고친 뒤)','"한국어로 대화하다 ? · ok · nastar · 이모지만 보내면 영어 안내 · 대화 첫 글이 ? 일 때 · Wing 과 상담봇 안내 언어가 서로 다름"','상담봇 언어 고르기 · Wing 채팅 언어','#725 재리뷰','지난 리뷰의 blocker 1 이 정말 고쳐졌는지 · 나머지는 지난 판정 유지.','1. 지난 재현을 그대로 다시.\n'+RT,'상담봇 언어.')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'발부 M1-1219-CL(#715 blocker 3) · M3-1219-CF(#725 재리뷰) · #727 APPROVE(CI 대기)','응 권장안으로 진행해줘')
hand([(r'^- M1: .*$','- M1: CK #725 고침 → **CL(#715 blocker 3)**'),(r'^- M3: .*$','- M3: CE #727 APPROVE → **CF(#725 재리뷰)**'),(r'^- M0: .*$','- M0: CJ #715 CHANGES(blocker 3) · 비었음'),(r'M0-1219-CK · M1-1219-CL · M2-1219-CL · M3-1219-CF','M0-1219-CK · M1-1219-CM · M2-1219-CL · M3-1219-CG')])

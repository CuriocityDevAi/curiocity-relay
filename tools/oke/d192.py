exec(open('/home/claude/oke/lib.py').read())
import subprocess
mk('M0-1219-DB','storeport','Wing','🔴 **Kyu 12-21 15:08 JST "와츠앱같은 체널을 통해서 들어온 주문의 경우, 전화번호를 로그인 아이디로 쓰는 …"** · L12 storeport PR #746(APPROVE · CI 초록)','#747(L10) 머지로 #746 이 또 main 과 부딪힘(같은 Wing 로그인 화면 파일).','PR #746',
'#746 main 다시 합치기','L10 이 먼저 들어가면서 L12 가 또 어긋났다. 이번 합침 뒤에는 Wing 로그인 쪽에 열린 PR 이 없어 다시 부딪히지 않는다.',
'1. 가지 `M0-1219-CW` 에 origin/main merge · 부딪히면 main(L10 번호 확인 화면) 쪽을 살리고 L12 번호 로그인 길만 얹는다.\n2. Wing 시험 · `pnpm check:pr` 초록 → push(force 금지).\n- `--no-verify` 금지 · 새 PR 금지.',
'- PR 본문에 부딪힌 파일.','#746 이 건드린 파일만','M0-1219-DB · #746 · head <sha> · main 합침 · CI',['로그인 화면에 이메일 · 번호 길 둘 다'])
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'머지 #747(L10) · #746 또 충돌 → M0-1219-DB','계속 자동작업을 진행해줘')
hand([(r'^- M0: .*$','- M0: DA → **DB(#746 main 다시 합침)**'),(r'^- M1: .*$','- M1: CX #747 머지 · 비었음'),(r'M0-1219-DB','M0-1219-DC')])

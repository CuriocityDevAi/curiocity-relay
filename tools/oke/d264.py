exec(open('/home/claude/oke/lib.py').read())
import subprocess
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'🔴 Air 디스크 여유 2.2GB(25분에 1.6GB 줄음 · M2-1219-EJ 실측) → 새 발부 멈춤(도는 M2-1219-EK 만) · Kyu 에게 가) 16.9GB + 나) 28.1GB 지우기 물음 · #785 CHANGES(세 줄 고침) 은 디스크가 빈 뒤 M0-1219-EJ','air 디스크는 왜 다 차있지?')
hand([(r'^- M0: .*$','- M0: 비어 있음(#785 세 줄 고침 = 디스크 빈 뒤 M0-1219-EJ)'),(r'^- M2: .*$','- M2: **EK(#782 쉼표 · CI)**'),(r'^- R0: .*$','- R0: 비어 있음(지우기 = Kyu 답 뒤 R0-1219-GB)')])
f='ledger/handoff-20261225.md';s=open(f).read()
s=s.rstrip('\n')+'\n- 🔴 13:25 KST: Air 디스크 여유 2.2GB. **Kyu 답 전에는 새 발부를 멈춘다**(도는 M2-1219-EK 만). 물음 = 가)(다시 생기는 것 16.9GB) + 나)(커밋이 GitHub 에 다 있는 끝난 작업 폴더 426개 · 28.1GB) 지우기. 정본 = m2/M2-1219-EJ-report.md. 다) 와 켜진 개발 서버 23개 · 맥 다시 켜기(스왑 10GB)는 따로 묻는다.\n'
open(f,'w').write(s)

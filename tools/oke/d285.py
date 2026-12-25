exec(open('/home/claude/oke/lib.py').read())
import subprocess
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'🟢 #790 자연스러운 질문 128개 머지 → 🔴 Kyu 가 진짜 AI 로 한 번 잼(약 $1.16 · 순서 = m1/M1-1219-EL-report.md) → 결과 파일로 #791 길을 정함','응 진행해줘')
p='ledger/handoff-20261225.md'; s=open(p).read().rstrip()+'\n- 🔴 19:20 KST: #790 머지. Kyu 실기 대기 = 상담봇 관리자에서 진짜 AI 로 128개 한 번(약 $1.16) → [결과 파일 받기] → 채팅에 올리기. 결과 파일이 오면 `wrote` · `replies` 로 #791(잡아 둠)의 길을 정한다.\n'; open(p,'w').write(s)
hand([(r'^- M1: .*$','- M1: **EM(#793 리뷰)**')])

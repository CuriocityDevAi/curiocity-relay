exec(open('/home/claude/oke/lib.py').read())
import subprocess
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'원인 = 맥북 옛 러너 v8.11.7(22:36 기동 · tmux paste-buffer -S 미지원 · Air 러너와 claim 다툼) → Kyu 23:07 맥북 러너 제거(0개) → 같은 내용 재발부 M0-1219-DH(G1) · M1-1219-DF(Wing 접힘 위치 등) · M2-1219-DI(G2) Air 에서 진행 중','맥북 러너 제거')
hand([(r'^- M0: .*$','- M0: **DH(G1 재발부)**'),(r'^- M1: .*$','- M1: **DF(Wing 접힘 위치 재발부)**'),(r'M0-1219-DH','M0-1219-DI'),(r'M1-1219-DF','M1-1219-DG')])

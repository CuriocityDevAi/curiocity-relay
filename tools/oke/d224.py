exec(open('/home/claude/oke/lib.py').read())
import subprocess
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'M0-1219-DH · M1-1219-DF started(Air v8.11.14) · M2-1219-DI 은 맥북 러너 제거 전 다툼으로 blocked → M2-1219-DJ(G2) 재발부','맥북 러너 제거')
hand([(r'^- M2: .*$','- M2: **DJ(G2 재발부)**'),(r'M2-1219-DJ','M2-1219-DK')])

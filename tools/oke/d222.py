exec(open('/home/claude/oke/lib.py').read())
import subprocess
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'러너 막힘(v8.11.7 옛 러너 21:37 등장 · claim 다툼 · pane=shell) → 같은 내용 다음 ID 재발부: M0-1219-DG(G1) · M2-1219-DH→DI(G2) · M1-1219-DD→DE(Wing 접힘 위치 등) · Kyu 23:02 WhatsApp 직원 중계 결정 + Wing "WhatsApp 으로 묻기" 링크 동의(보류: 계획서)','응 권장안으로 whatsapp 으로 묻기')
hand([(r'^- M0: .*$','- M0: **DG(G1 재발부)**'),(r'^- M2: .*$','- M2: **DI(G2 재발부)**'),(r'^- M1: .*$','- M1: **DE(Wing 접힘 위치 재발부)**'),(r'M0-1219-DG','M0-1219-DH'),(r'M2-1219-DI','M2-1219-DJ'),(r'M1-1219-DE','M1-1219-DF')])

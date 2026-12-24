exec(open('/home/claude/oke/lib.py').read())
import subprocess
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'#759 데스크톱 두 번째 레이어 + 모바일 빈 자리 머지(R0 재리뷰 APPROVE) → Kyu 폰 + 노트북 실기 대기 · 진행 허브 없음 → 자동 틱 멈춤','진행')
hand([(r'^- R0: .*$','- R0: 대기'),(r'^- M1: .*$','- M1: 대기')])

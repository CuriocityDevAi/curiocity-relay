exec(open('/home/claude/oke/lib.py').read())
import subprocess
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'🔴 Kyu: 그만하라고 할 때까지 자동 작업 계속 · 주문 상태값 없음 확인 → 내 주문 어디까지 = 직원에게 · 오늘 픽업 = 새 주문이면 픽업 달력으로 답함 → R0-1219-GP · M0-1219-EV 발부문 고침','지금부터 내가 명시적으로 그만하라고 할때까지 계속 자동작업을 진행해줘.')

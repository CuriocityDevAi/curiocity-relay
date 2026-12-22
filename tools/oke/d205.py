exec(open('/home/claude/oke/lib.py').read())
import subprocess
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'relay #410 머지(R0 재리뷰 APPROVE) · 연기 판(#753) · 크기 답(#752 · #409 · #410) 모두 머지 → Kyu 폰 실기 대기 · #751 계획서 Kyu 3개 선택 대기 · 진행 허브 없음 → 자동 틱 멈춤','A안으로 하자')
hand([(r'^- R0: .*$','- R0: 대기(진행 없음)'),(r'^- M2: .*$','- M2: 대기')])

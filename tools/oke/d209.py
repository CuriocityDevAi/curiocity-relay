exec(open('/home/claude/oke/lib.py').read())
import subprocess
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'Kyu 12-24 11:13 상담봇 창 시안 확정(보류 · M2-1219-DF 뒤 발부): 안개 진하기 = 시안 1(바깥 0.5cm · 칸 쪽 진함) · 움직임 = 시안 2(같은 칸이 늘어나 아래 고정 팝업 · V 로 아래 한 줄 · 스크롤해도 고정) · X = 창+대화 삭제 + 5초 되돌리기 · 뒤 스크롤 잠금 · 접는 방법 V/쓸기/바깥 · 접힌 줄 새 답 반짝 · 입구 하나 · 답 아래 버튼 · 안드로이드 진동(누름 · 답) · iPhone 진동 우회는 Kyu 답 대기 · 뒤 어둡게 안 함(권장)','진함만 최초 세팅으로 다시 돌려줘')

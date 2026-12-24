exec(open('/home/claude/oke/lib.py').read())
import subprocess
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'#757 살아나는 창 머지(R0 APPROVE) · relay #413 설계심 영어 머지(M0 APPROVE) → Kyu 폰 실기 대기 · 진행 허브 없음 → 자동 틱 멈춤 · Kyu 답 대기: #751 3개 · iPhone 진동 우회 · ds on 상담봇+섞어 켜기 · Railway WING_DEFAULT_LOCALE · X 의 WhatsApp 이음 끊김(권장 유지)','코드 변경 부탁')
hand([(r'^- R0: .*$','- R0: 대기'),(r'^- M0: .*$','- M0: 대기'),(r'^- M1: .*$','- M1: 대기'),(r'^- M2: .*$','- M2: 대기')])

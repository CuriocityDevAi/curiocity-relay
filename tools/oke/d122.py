exec(open('/home/claude/oke/lib.py').read())
import subprocess
rv('R0-1219-DE','relay','설계심',404,'M1-1221-A','a12d217d97d0c90d78104410f30bf4736638b1fc','M1-1221-A','tower 검증(12-21 오전) · relay PR **#404** **첫 판정**',
'"오늘 끝난 일 수가 틀림 · 자정 · 시간대(WIB/JST) 경계 · 기존 tower 화면이 깨짐"','tower 관련 파일','relay #404 tower 오늘 완료 세기 리뷰','Kyu 가 보는 tower 숫자다. 맹신 금지 대상.',
'1. relay claims 의 실제 끝난 시각으로 오늘 완료 수를 직접 세어 tower 값과 비교.\n2. 자정 · 시간대 경계.\n'+RT,'tower.')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'발부 R0-1219-DE(relay #404 tower 리뷰)','계속 작업 진행해줘.')
hand([(r'^- R0: .*$','- R0: **DE(relay #404 tower 리뷰)**'),(r'R0-1219-DE','R0-1219-DF')])

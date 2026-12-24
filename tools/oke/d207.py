exec(open('/home/claude/oke/lib.py').read())
import subprocess
rv('R0-1219-ER','curiocity-relay','설계심',412,'M2-1219-DE','e865b59931ad6d23be2beb0ec2c11820de5cf710','M2-1219-DE','🔴 **Kyu 12-24 09:59 JST "ds pos on 이면 pos 만 켜야해 ds on 이면 다 켜지거나 …"** · 10:13 **"pos -> anchor customer > point 나머진 그대로."** · relay PR **#412** 첫 판정','"옛 이름이 조용히 무시됨 · point 가 anchor 를 안 켜 짝이 안 맞음 · tower · 러너 · 예약이 옛 ds on 에 기대어 깨짐 · ds on(전부)에 상담봇 빠짐(M2 리포트가 밝힘) · anchor 켜진 채 ds wing on 을 거절함(Kyu 는 섞어 켜기를 기대)"','ds 명령 처리 · 시험 · 안내 문서','#412 ds 명령 이름 정리 리뷰','Kyu 가 매번 쓰는 명령이다. 이름과 하는 일이 또 어긋나면 다시 헷갈린다.','1. 명령 표대로 시험이 각 명령의 켜지는 앱을 확인하는지.\n2. 옛 ds on 을 부르는 다른 스크립트 grep.\n3. 상담봇 빠짐 · 섞어 켜기 거절은 blocker 가 아니라 "다음 일감" 으로 적되 고칠 파일 · 크기를 한 줄씩.\n'+RT,'설계심.')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'M2-1219-DE 착지(relay #412 ds 명령 이름 · ds on 에 상담봇 빠짐 · anchor 와 wing 섞어 켜기 거절) → R0-1219-ER 리뷰','이름을 좀 정리하자')
hand([(r'^- R0: .*$','- R0: **ER(relay #412 ds 이름 리뷰)**'),(r'R0-1219-ER','R0-1219-ES')])

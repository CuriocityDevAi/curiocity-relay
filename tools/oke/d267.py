exec(open('/home/claude/oke/lib.py').read())
import subprocess
mk('M1-1219-EA','curiocity-relay','설계심','🔴 **Kyu 12-25 13:44 KST "webex 도 지워도 됨. 아이클라우드는 남겨두자 나중에 확인하고 지우자"** · 승인 범위 = **WebEx 자료 0.4GB 만** · iCloud 는 남김','R0-1219-GB(가 · 나 지우기)와 같은 때 돈다. 서로의 목록을 건드리지 않는다','m2/M2-1219-EJ-report.md 다) 표의 "WebEx 자료" · M1-1219-DZ 의 지운 법',
'WebEx 자료 지우기','Air 디스크를 비운다. Kyu 가 WebEx 자료도 지워도 된다고 했다. 되돌릴 수 없으므로 그 자료가 맞는지 보고 지운다.',
'1. EJ 가 잰 0.4GB 가 어느 폴더인지 찾아 적는다(절대 경로 · 큰 것 이름만 · 마지막 쓴 때). 이름이 WebEx 이거나 WebEx 가 만든 폴더만 대상이다. 크기가 많이 다르면 멈추고 적는다.\n2. WebEx 가 켜져 있거나 그 파일을 연 프로세스가 있으면 지우지 않고 적는다. 끄지 않는다.\n3. 지울 것 = 앱이 내려받은 자료 · 캐시 · 옛 설치 파일 · 로그.\n4. 🔴 남길 것 = 회의 녹화(`.arf` · `.wrf` · `.mp4`)와 받은 파일. 있으면 남기고 개수와 크기만 적는다. 앱 자체(`/Applications`)와 로그인 · 설정도 남긴다.\n5. 절대 경로를 하나씩, 링크가 아닌 진짜 폴더인지 보고 지운다. 별표나 변수로 만든 경로로 `rm -rf` 금지.\n6. 전후 여유 GB.\n- 🔴 **iCloud Drive (Archive) 는 열지도 지우지도 않는다** · 시험 DB · 워크트리는 손대지 않는다 · 설계심을 켜고 끄지 않는다 · 새 워크트리 없음 · 코드 0줄 · PR 없음 · 10분.','- 없음(리포트만).','없음','M1-1219-EA · WebEx 자료 <GB> 지움 · 여유 <전> → <후>',['회의 녹화나 받은 파일을 지움','WebEx 가 아닌 폴더를 지움'])
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'Kyu 승인: WebEx 자료 0.4GB 지우기 → M1-1219-EA(녹화 · 받은 파일 · 앱은 남김) · iCloud Drive (Archive) 10.3GB 는 남김, 나중에 Kyu 가 확인하고 정함','webex 도 지워도 됨. 아이클라우드는 남겨두자 나중에 확인하고 지우자')
hand([(r'^- M1: .*$','- M1: **DZ(Zwift 자료) → EA(WebEx 자료 · Kyu 승인 12-25 13:44 KST)**'),(r'· M1-1219-EA ·','· M1-1219-EB ·')])
f='ledger/handoff-20261225.md';s=open(f).read()
s=s.rstrip('\n')+'\n- 13:42 · 13:44 KST: Kyu 가 Zwift 자료(M1-1219-DZ) · WebEx 자료(M1-1219-EA) 지우기도 승인. 🔴 **iCloud Drive (Archive) 10.3GB 는 남긴다** — "나중에 확인하고 지우자". Kyu 가 먼저 꺼내거나 디스크가 다시 빠듯할 때만 다시 묻는다.\n'
open(f,'w').write(s)

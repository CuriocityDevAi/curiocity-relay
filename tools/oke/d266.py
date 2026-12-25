exec(open('/home/claude/oke/lib.py').read())
import subprocess
mk('M1-1219-DZ','curiocity-relay','설계심','🔴 **Kyu 12-25 13:42 KST "그리고 zwift 데이터도 지워도 됨"** ← 오케가 보인 목록 "iCloud Drive (Archive) 10.3GB, Zwift 3.4GB, WebEx 0.4GB" · 승인 범위 = **Zwift 앱 자료 3.4GB 만**','R0-1219-GB(가 · 나 지우기)가 같은 때 돈다. 서로의 목록을 건드리지 않는다','m2/M2-1219-EJ-report.md 다) 표의 "Zwift 앱 자료"',
'Zwift 자료 지우기','Air 디스크가 거의 찼다. Kyu 가 Zwift 자료도 지워도 된다고 했다. 되돌릴 수 없으므로 그 자료가 맞는지 보고 지운다.',
'1. EJ 가 잰 3.4GB 가 어느 폴더인지 먼저 찾아 적는다(절대 경로 · 안의 큰 것 이름만 · 마지막 쓴 때). 이름이 Zwift 인 폴더와 그 안의 것만 대상이다. EJ 의 크기와 많이 다르면 멈추고 적는다.\n2. Zwift 가 켜져 있거나 그 파일을 연 프로세스가 있으면 지우지 않고 적는다. 끄지 않는다.\n3. 지울 것 = 앱이 내려받은 자료(지도 · 그림 · 소리 · 옛 설치 파일 · 로그).\n4. 🔴 **남길 것 = 다시 못 받는 것**: 운동 기록 파일(`.fit` · Activities), 직접 만든 운동(Workouts), 스크린샷. 있으면 남기고 개수와 크기만 적는다. 앱 자체(`/Applications` 의 Zwift)와 로그인 · 설정도 남긴다(승인은 "데이터").\n5. 절대 경로를 하나씩, 링크가 아닌 진짜 폴더인지 보고 지운다. 별표나 변수로 만든 경로로 `rm -rf` 금지.\n6. 전후 여유 GB.\n- 🔴 iCloud · WebEx · 시험 DB · 워크트리는 손대지 않는다 · 설계심을 켜고 끄지 않는다 · 문서 폴더는 Zwift 이름의 폴더만 보고 다른 것은 열지 않는다 · 새 워크트리 없음 · 코드 0줄 · PR 없음 · 10분.','- 없음(리포트만).','없음','M1-1219-DZ · Zwift 자료 <GB> 지움 · 여유 <전> → <후>',['운동 기록이나 직접 만든 것을 지움','Zwift 가 아닌 폴더를 지움'])
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'Kyu 승인: Zwift 앱 자료 3.4GB 지우기 → M1-1219-DZ(운동 기록 · 직접 만든 운동 · 앱은 남김) · iCloud · WebEx 는 승인 밖','그리고 zwift 데이터도 지워도 됨')
hand([(r'^- M1: .*$','- M1: **DZ(Zwift 자료 지우기 · Kyu 승인 12-25 13:42 KST)**'),(r'· M1-1219-DZ ·','· M1-1219-EA ·')])

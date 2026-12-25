exec(open('/home/claude/oke/lib.py').read())
import subprocess
ME='- 이미 있는 자기 허브 워크트리를 쓴다 · 시험은 한 번에 하나만 · 켜져 있는 설계심(Kyu 가 쓰는 것)은 건드리지 않는다: 시험은 빈 포트에 따로 띄운다 · 남의 프로세스는 끄지 않는다.\n'
rv('M1-1219-EX','curiocity-relay','설계심',428,'M0-1219-EU','687bc61ce24c8561af0a21a91fb3ed192aadf011','M0-1219-EU','🔴 **Kyu 12-25 21:50 KST "결과 파일 받기를 눌렀는데, 설계심 안에서 어플이 있기때문에, 결과파일이 안받아지는것같아."** · relay PR **#428** 첫 판정','"설계심이 안 켜짐 · 다른 허락까지 넓어짐 · 한 번 눌러 여러 개"','sim/core','#428 설계심 안에서 파일 내려받기 리뷰','실제로 바뀐 줄은 둘(`allow-downloads`)이고 나머지는 시험이다. **짧게**: 15분이면 끝낸다.','1. 새 시험(`lane-download`)을 고치기 전과 뒤로 한 번씩.\n2. 빨강 하나(`lane-wrap` 타임라인)가 main 에서도 빨강인지 한 번 확인.\n3. 상담봇 관리자의 실제 `saveFile` 과 시험 화면의 꼴이 같은지 코드로만 대조.\n'+ME+RT,'설계심.')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'M0-1219-EU 착지(설계심 안 내려받기 = relay #428 · 바뀐 줄 둘) → 리뷰 M1-1219-EX · WhatsApp 시험은 Meta 시험 번호와 Kyu 폰으로만(가짜로 통과한 뒤)','응 계속진행해줘. 일단 현시점에서 고객에게 오픈하는것은 아니므로, 이미 연결된 +1 555 번호 으로 테스트하는것은 문제없지?')
hand([(r'^- M0: .*$','- M0: **🔴 EV(상품 · 주문 문 살리기) → EW(#799 main 에 맞추기)**'),(r'^- M1: .*$','- M1: **EW(#798 리뷰) → EX(relay #428 리뷰)**'),(r'M1-1219-EX · M2','M1-1219-EY · M2')])

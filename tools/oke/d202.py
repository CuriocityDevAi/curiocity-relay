exec(open('/home/claude/oke/lib.py').read())
import subprocess
rv('R0-1219-EP','curiocity-relay','설계심',410,'M2-1219-DC','82c06025719cf85b7e2579a1cf9671b9d564ab23','M2-1219-DC','🔴 **Kyu 12-21 23:57 JST "how big is the size?" 에 답 못 함** · relay PR **#410** 첫 판정','"옵션 값 바꿈이 장바구니 · 주문 · POS 시험을 깨뜨림 · sizes 단계가 실패하면 Wing 이 안 뜸 · 가게 실제 값이 들어감 · 같은 단계를 두 번 돌리면 값이 겹침"','설계심 시드 · boot.json','#410 시험 상품 크기 값 리뷰','Kyu 가 폰에서 크기 답을 보기 전 마지막 조각이다. 설계심이 안 뜨면 실기가 막힌다.','1. sizes 단계 실패 · 재실행 시 Wing 이 그대로 뜨는지(boot.json 셸 문법 · 순서).\n2. 값이 지어낸 시험 값인지 · 가게 이름 · 실제 값 없음.\n3. sim-unit · wing-ask 시험 초록.\n'+RT,'설계심.')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'#752 크기 답 머지(R0 재리뷰 APPROVE) · M2-1219-DC 착지(relay #410) → R0-1219-EP 리뷰','A안으로 하자')
hand([(r'^- R0: .*$','- R0: **EP(relay #410 리뷰)**'),(r'R0-1219-EP','R0-1219-EQ')])

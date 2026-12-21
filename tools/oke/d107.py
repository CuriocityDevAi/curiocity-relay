exec(open('/home/claude/oke/lib.py').read())
import subprocess
mk('R0-1219-CZ','storeport','POS',DB+'**9b** · relay #401 "아직 안 됨"(POS 에 픽업 날짜 없음)','POS 의 결제 · 주문 만들기 · 다른 화면.',
'relay `docs/plans/sim-pos-wing-one-db-plan-20261220.md` 의 9b 줄 · storeport #690(POS 주문 목록 픽업 칸 · 서버 쪽은 이미 머지)',
'POS 주문 목록에 Wing 픽업 날짜 보이기','Wing 에서 들어온 주문이 POS 목록에 "Takeaway" 로만 보인다. 서버는 이미 픽업 날짜를 준다(#690). POS 화면이 읽게 한다.',
'1. POS 저장소(`CuriocityDevAi/agilo-medusa-pos-fork`)의 `components/orders/OrderTypeChip.tsx` · `lib/pos-order-adapter.ts` 가 `pickup_date` · `pickup_window`(또는 #690 이 주는 칸)를 읽어 "픽업 12/23 13:00–15:00" 으로.\n2. 손님 이름 · 전화는 더 보이지 않는다(마스킹 그대로).\n3. Wing 주문이 아닌 주문은 전과 같다.\n4. 🔴 리포는 **POS fork**(storeport 아님) · `--no-verify` 금지 · 30분에 push.',
'- PR 본문: 앞뒤 사진.','POS fork 의 그 두 파일 · 그 시험.','R0-1219-CZ · fork #<번호> · head <sha> · 픽업 날짜 보임 · 다른 주문 그대로 · CI',
['날짜가 없거나 틀린 꼴일 때 화면이 안 깨지는지','좁은 POS 화면에서 칩이 안 넘치는지'],branch='POS fork 저장소에 새 가지 `R0-1219-CZ`(기본 가지 최신에서) · PR 하나')
f='queue/r0/R0-1219-CZ.md';s=open(f).read().replace('리포 **storeport**','리포 **agilo-medusa-pos-fork**',1);open(f,'w').write(s)
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'발부 R0-1219-CZ(POS 주문 목록 픽업 날짜 9b)','계획서대로, DB 맞추도록 하자구.')
hand([(r'^- R0: .*$','- R0: **CZ(POS 주문 목록 픽업 날짜 · fork)**'),(r'R0-1219-CZ$','R0-1219-DA')])

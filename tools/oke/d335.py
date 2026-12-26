exec(open('/home/claude/oke/lib.py').read())
import subprocess
ME='- 🔴 Air 부하가 높다: 시험은 한 번에 하나만(`VITEST_MAX_FORKS=1 VITEST_MIN_FORKS=1`) · 관련 시험만 · **상시 설계심은 켜고 끄지 않는다**(시험 서버는 빈 포트에 따로) · 남의 프로세스는 끄지 않고 네가 켠 것만 끈다 · 진짜 AI · 진짜 WhatsApp · 진짜 결제 0.\n- `check:pr` 는 돌리지 않고 관련 시험 + 타입 검사 + lint 뒤 push(전체는 CI). 첫 push 30분 안. 계획서 표는 고치지 않는다.\n- 🔴 relay 는 공개 저장소다: 구멍을 뚫는 법은 storeport PR 에만.\n'
YES='🔴 **Kyu 12-25 22:22 KST "너가 권장한거 전부 YES"** · 계획서 일감 '
ME2=ME
F='6a5217795871615e59eb082601c5074ce73a9633'
BASE='\n- 🔴 바탕 = `origin/OKE-1226-G-bundle`(지금까지 만든 것이 모두 든 묶음). **PR 의 base 도 그 가지로 연다**(main 이 아니다).'
K7='🔴🔴 **Kyu 12-26 07:03 KST "결제를 하고 나면 … 감사합니다. xx 내용으로 주문이 완료되었습니다. … 그 다음메세지로, 주문 상세내역 보기, 물품 준비상태 보기 버튼이 있어서, 고객이 원할때마다 언제든 클릭을 하면 상태를 알려줄 수 있도록"**'
GN='\n- 🔴 바탕 = `origin/OKE-1226-G-next`(12ae8c3d 뒤). **PR 의 base 도 그 가지로 연다**(main 이 아니다).'
mk('M2-1219-FX','storeport','Wing',YES+'C12','M1-1219-FZ(order/custom*.ts) · M0-1219-FN(brain.ts)','relay `r0/R0-1219-HX-report.md` 의 nit 과 "진짜 직원 WhatsApp 을 잇기 전에는" · `apps/commerce-core/src/lib/wing/store-check.ts` · 사진 문(`api/care-agent/photos/**` · Wing 의 사진 붙이기)','매장이 확인한 뒤 사진을 바꾸면 다시 확인받게 하기','매장은 사진을 보고 값을 정한다. 지금은 매장이 [돼요] 한 뒤 손님이 사진을 다른 것으로 바꿔도 확인이 그대로 남아, 어려운 디자인이 싼 값에 결제될 수 있다.'+GN,'1. 매장 확인의 지문에 케이크 사진(어느 사진이 붙었나 · 순서는 상관없음)을 넣는다. 사진을 더하거나 빼거나 바꾸면 확인이 풀리고 다시 매장이 본다.\n2. 봇이 링크를 주기 앞에 사진을 붙이는 차례 때문에 처음부터 확인이 풀린 채로 시작하지 않는지 본다. 직원 카드에 사진 장수가 보이는지.\n3. 사진이 없는 보통 주문은 전과 같다. 이미 확인된 옛 장바구니는 한 번 다시 확인받게 되는지, 그대로 두는지 정하고 까닭을 적는다.\n4. commerce-core 통합 시험: 확인 → 사진 바꿈 → 결제 거절 → 다시 확인 → 결제.\n'+ME,'- 손님에게 보이는 문장이 바뀌면 ko 로 적는다.','`apps/commerce-core/src/lib/wing/store-check.ts` · 사진을 붙이고 떼는 서버 문 · 통합 시험 하나','M2-1219-FX · storeport #<번호> · head · 사진 바꾸면 다시 확인 · 보통 주문 그대로',['사진을 바꿨는데 옛 값으로 결제됨','링크를 받자마자 늘 확인이 풀려 있음','사진 정리(지우기)가 확인을 푼다'])
rv('R0-1219-HY','storeport','상담봇',850,'M0-1219-FM','3175b594','M0-1219-FM',YES+'**알림 앞에 이 주문의 장바구니를 다 묻기** · storeport PR **#850** 의 고친 줄(오케 · 12ae8c3d)','"낸 손님에게 내라고 함"','brain','G-next 의 끝 커밋','M2-1219-FW 가 찾은 blocker 를 오케가 고쳤다. 만든 사람이 아닌 눈으로 그 줄만 본다. 10분.','1. 가지 `OKE-1226-G-next` 의 끝 커밋 `12ae8c3d` 하나: `remind.ts` 두 곳 · `remind-walk.test.ts` 시험 하나. M2 가 #850 리뷰에 적은 줄 그대로인가. 고침을 빼면 새 시험이 빨강인 것은 오케가 봤다.\n2. 주문서의 장바구니가 많을 때(20개 상한) 어떻게 되나.\n3. 판정은 #850 에 코멘트.\n'+ME+RT,'상담봇.')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'🎉 #846 머지(5bd09dc2) · 알림 blocker 고침 · 사진도 매장 확인에 M2-1219-FX','계속 진행해줘')
hand([(r'^- M2: .*$','- M2: **FX(사진도 매장 확인에)**'),(r'^- R0: .*$','- R0: **HY(알림 고친 줄)**'),(r'다음 ID: .*$','다음 ID: M0-1219-FO · M1-1219-GA · M2-1219-FY · M3-1219-CM · R0-1219-HZ')])

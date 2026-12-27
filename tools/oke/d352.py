exec(open('/home/claude/oke/lib.py').read())
import subprocess
ME='- 🔴 Air 부하가 높다: 시험은 한 번에 하나만(`VITEST_MAX_FORKS=1 VITEST_MIN_FORKS=1`) · 관련 시험만 · **상시 설계심은 켜고 끄지 않는다**(시험 서버는 빈 포트에 따로) · 남의 프로세스는 끄지 않고 네가 켠 것만 끈다 · 진짜 AI · 진짜 WhatsApp · 진짜 결제 0.\n- `check:pr` 는 돌리지 않고 관련 시험 + 타입 검사 + lint 뒤 push(전체는 CI). 첫 push 30분 안. 계획서 표는 고치지 않는다.\n- 🔴 relay 는 공개 저장소다: 구멍을 뚫는 법은 storeport PR 에만.\n'
YES='🔴 **Kyu 12-25 22:22 KST "너가 권장한거 전부 YES"** · 계획서 일감 '
ME2=ME
F='6a5217795871615e59eb082601c5074ce73a9633'
BASE='\n- 🔴 바탕 = `origin/OKE-1226-G-bundle`(지금까지 만든 것이 모두 든 묶음). **PR 의 base 도 그 가지로 연다**(main 이 아니다).'
K7='🔴🔴 **Kyu 12-26 07:03 KST "결제를 하고 나면 … 감사합니다. xx 내용으로 주문이 완료되었습니다. … 그 다음메세지로, 주문 상세내역 보기, 물품 준비상태 보기 버튼이 있어서, 고객이 원할때마다 언제든 클릭을 하면 상태를 알려줄 수 있도록"**'
IN='0. 이 PR 은 이미 G-next 에 쌓였다. **main 에는 네 판정 뒤에만 간다.** 오케가 기다린다: 25분 안에 판정부터.\n'
IN='0. 이 PR 은 이미 G-next 에 쌓였다. **main 에는 네 판정 뒤에만 간다.** 25분 안에 판정부터.\n'
IN='0. 이 PR 은 이미 G-next 에 쌓였다. **main 에는 네 판정 뒤에만 간다.** 25분 안에 판정부터.\n'
IN='0. 이 PR 은 이미 G-next 에 쌓였다. **main 에는 네 판정 뒤에만 간다.** 25분 안에 판정부터.\n'
IN='0. 이 PR 은 이미 G-next 에 쌓였다. **main 에는 네 판정 뒤에만 간다.** 25분 안에 판정부터.\n'
IN='0. 이 PR 은 이미 G-next 에 쌓였다. **main 에는 네 판정 뒤에만 간다.** 25분 안에 판정부터.\n'
GN='\n- 🔴 바탕 = `origin/OKE-1226-G-next`(608ed12241ed872c9ba83cd716a37ef0174e71e0). **PR 의 base 도 그 가지로 연다**.'
IN='0. 이 PR 은 이미 G-next 에 쌓였다. **main 에는 네 판정 뒤에만 간다.** 25분 안에 판정부터.\n'
BAR='- **판정의 자**: 막는 것 = main 보다 나빠진 것 · 돈이 틀림 · 손님이 풀 길 없이 갇힘 · 안전. 새 말투는 nit 로 모아 준다. 자세한 것은 storeport PR 에만 적는다.\n'
rv('M1-1219-GQ','storeport','상담봇',885,'M0-1219-FZ','c4bad477fb50b36b46df4ebe669f3a1457952c3d','M0-1219-FZ',YES+'**폰 시험 총연습** · storeport PR **#885**','"단추가 글자로 보임 · 두 번 보냄"','brain','#885','곧 폰으로 시험하는 길이다.',IN+BAR+'1. PR 이 "틀리게 알던 것" 이라고 적은 넷을 공개 소스의 그 줄에서 다시 확인한다(받아서 읽기만 · 실행 금지).\n2. 네 언어의 단추가 한도를 넘지 않나.\n3. PR 본문의 나머지 항목.\n'+ME+RT,'상담봇.')
rv('R0-1219-IN','storeport','상담봇',884,'M2-1219-GH','2665163470001e3b5b87efeb37bb9203650af947','M2-1219-GH',YES+'**손님 문장 한 장** · storeport PR **#884**','"빠진 문장"','도구 · 문서','#884','Kyu 가 켜기 전에 읽을 자료다. 가볍게.',IN+BAR+'1. 코드에서 무작위로 30개를 골라 이 장에 있나 견준다.\n2. "언제" 설명 20개 확인.\n3. 어색한 것 가운데 켜기 전에 꼭 정할 것만 열다섯 이하로 추린다. **표는 storeport PR 에 올리고** 여기에는 수만 적는다.\n'+ME+RT,'상담봇.')
mk('M0-1219-GA','storeport','상담봇',YES+'C9 · C18','M1-1219-GQ(#885 리뷰) · M2-1219-GI(결제 소식)','storeport PR #879 의 리뷰 둘(nit 목록) · 네 #885 리포트의 "못 고친 것" 1','모인 말투 한꺼번에 · 폰 시험은 등록된 상품으로','리뷰들이 모아 준 말투를 한 번에 넣는다. 그리고 폰 시험 문서의 상품이 등록되지 않은 것이다. Kyu 는 commerce core 에 등록된 상품으로만 시험하라고 했다.'+GN,'1. 🔴 폰 시험 문서 D 의 열 줄을 storeport 의 가게 시드에 등록된 상품으로 바꾸고, 그 상품으로 총연습을 다시 돌린다. **상품 이름과 열 줄은 storeport 문서와 PR 에만 적는다**(relay 에 올리지 않는다).\n2. 멈춰 달라는 분명한 문장(네 언어)을 거절로 듣는다. 비슷한 보통 말은 아니다.\n3. #879 리뷰의 nit 목록을 한꺼번에. 자세한 것은 PR 참조.\n4. 표: 리뷰들의 글 모두 + 새 글 40. 앞 → 뒤.\n'+ME,'- 숫자만. 글의 보기는 PR 에.','`apps/careagent-brain/src/{brain.ts,handoff/reveal.ts,handoff/asks.ts,order/split.ts}` · 멈춤 문장 목록(contracts) · `docs/careagent/whatsapp-test.md` 의 D · 그 시험','M0-1219-GA · storeport #<번호> · head · 앞 → 뒤 숫자',['보통 말을 멈춤으로 들음','등록 안 된 상품이 문서에 남음'])
mk('M2-1219-GI','storeport','상담봇',YES+'C15 · C5','M0-1219-GA(brain.ts · contracts)','M0-1219-FZ 리포트의 "못 고친 것" 2 · storeport PR #879 의 R0-1219-IM 리뷰 nit 4','결제 소식이 손님에게 못 갔을 때','손님은 돈을 냈는데 완료 글이 안 오면 가장 불안하다.'+GN,'1. 나중에 "못 갔다" 는 소식이 오면 장부에 적고 한 번 더 보낸다. 보낼 수 없는 때면 직원에게 알린다.\n2. 두 번 안 되면 직원 메모 하나.\n3. 간 글이 두 번 가지 않는다. 껐다 켜도.\n4. 리뷰 nit 4 (PR 참조).\n5. 진짜 Postgres 시험.\n'+ME,'- 직원이 보는 메모를 ko 로.','`apps/careagent-brain/src/order/paid.ts` · `src/chatwoot/**` · `src/handoff/verdict.ts` · 장부 파일 · 그 시험. `src/brain.ts` 는 M0 가 주인이다.','M2-1219-GI · storeport #<번호> · head · 못 간 결제 소식이 남고 직원이 앎',['결제 소식이 두 번 감','그만 한 손님에게 감'])
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'#879 판정 APPROVE 둘 · CI 다시 도는 중 · M0-1219-GA · M2-1219-GI','전부 YES')
hand([(r'^- M0: .*$','- M0: **GA(말투 한꺼번에 · 폰 시험 문서)**'),(r'^- M1: .*$','- M1: **GQ(#885 리뷰)**'),(r'^- M2: .*$','- M2: **GI(결제 소식 못 감)**'),(r'^- R0: .*$','- R0: **IN(#884 리뷰)**'),(r'다음 ID: .*$','다음 ID: M0-1219-GB · M1-1219-GR · M2-1219-GJ · M3-1219-CM · R0-1219-IO')])

exec(open('/home/claude/oke/lib.py').read())
import subprocess
ME='- 🔴 Air 부하가 높다: 시험은 한 번에 하나만(`VITEST_MAX_FORKS=1 VITEST_MIN_FORKS=1`) · 관련 시험만 · **상시 설계심은 켜고 끄지 않는다**(시험 서버는 빈 포트에 따로) · 남의 프로세스는 끄지 않고 네가 켠 것만 끈다 · 진짜 AI · 진짜 WhatsApp · 진짜 결제 0.\n- `check:pr` 는 돌리지 않고 관련 시험 + 타입 검사 + lint 뒤 push(전체는 CI). 첫 push 30분 안. 계획서 표는 고치지 않는다.\n- 🔴 relay 는 공개 저장소다: 구멍을 뚫는 법은 storeport PR 에만.\n'
YES='🔴 **Kyu 12-25 22:22 KST "너가 권장한거 전부 YES"** · 계획서 일감 '
ME2=ME
F='6a5217795871615e59eb082601c5074ce73a9633'
BASE='\n- 🔴 바탕 = `origin/OKE-1226-G-bundle`(지금까지 만든 것이 모두 든 묶음). **PR 의 base 도 그 가지로 연다**(main 이 아니다).'
K7='🔴🔴 **Kyu 12-26 07:03 KST "결제를 하고 나면 … 감사합니다. xx 내용으로 주문이 완료되었습니다. … 그 다음메세지로, 주문 상세내역 보기, 물품 준비상태 보기 버튼이 있어서, 고객이 원할때마다 언제든 클릭을 하면 상태를 알려줄 수 있도록"**'
IN='0. 이 PR 은 이미 묶음 #888 에 쌓였다. **main 에는 네 판정 뒤에만 간다.** 25분 안에 판정부터.\n'
BAR='- **판정의 자**: 막는 것 = main 보다 나빠진 것 · 돈이 틀림 · 손님이 풀 길 없이 갇힘 · 안전. 자세한 것과 글의 보기는 storeport PR 에만 적는다.\n'
NB='- **판정의 자**: 막는 것 = main 보다 나빠진 것 · 돈이 틀림 · 손님이 풀 길 없이 갇힘 · 안전. 자세한 것은 storeport PR 에만 적는다.\n'
N='7ff443e1e286ab55a806caf15d4b146aa6a992b1'
GN='\n- 🔴 바탕 = `origin/OKE-1226-G-next`('+N[:8]+'). **PR 의 base 도 그 가지로 연다**(main 이 아니다).'
G='cba72119a00848135c55d9715c7e6feef2c8e6db'
GN3='\n- 🔴 바탕 = `origin/OKE-1226-G-next`('+G[:8]+'). **PR 의 base 도 그 가지로 연다**(main 이 아니다).'
DV='🔴 **Kyu 12-28 00:27 KST "고객에게 주소를 입력받아서, 직원이 배송을 시켜서 배달앱에 넘길수 있도록 …" · 00:45 "원해."** · 계획서 `docs/plans/wing-delivery-handoff-20261228.md` 일감 '
G='10686a4e2d3e6e7491c37380e81e02b978e3ccf3'
GN4='\n- 🔴 바탕 = `origin/OKE-1226-G-next`('+G[:8]+'). **PR 의 base 도 그 가지로 연다**(main 이 아니다).'
ON='🔴 **Kyu 12-28 00:15 KST "더 해야하는데 중간에 그만두어서 남겨뒀던 일들을 찾아봐줘. 그런것들 마무리할수있도록"** · '
S919='83eae8aed833452ec46c895c8af2cb4b81e37f97'
DV='🔴 **Kyu 12-28 00:27 KST "고객에게 주소를 입력받아서, 직원이 배송을 시켜서 배달앱에 넘길수 있도록 …" · 00:45 "원해."** · 계획서 `docs/plans/wing-delivery-handoff-20261228.md` 일감 '
S147='{"message":"GitHub access to this repository is not enabled for this session. If this is the new name of a repository that this session has, use the old name. For any other repository: If this session has an add_repo tool (it may be a deferred tool that has to be loaded first), use it to request access to the repository you need, then retry. If add_repo answers that read access is already available and you need GitHub API or write access, call add_repo again with access:\"push\" to attach the repository with credentials. If this session has no add_repo tool, it cannot add a repository itself: use another way your instructions give to reach the repository if there is one, and otherwise say so in your answer and go on with whatever does not need'; B147='access to this repository is not enabled for this session. If this is the new name of a repository that this session has, use the old name. For any other repository: If this session has an add_repo tool (it may be a deferred tool that has to be loaded first), use it to request access to the repository you need, then retry. If add_repo answers that read access is already available and you need GitHub API or write access, call add_repo again with access:\"push\" to attach the repository with credentials. If this session has no add_repo tool, it cannot add a repository itself: use another way your instructions give to reach the repository if there is one, and otherwise say so in your answer and go on with whatever does not need it.","documentation_url":"https://docs.anthropic.com/en/docs/claude-code/github-actions"}'
G='6e441f6af4721438935e58ebb11be5ffe271174b'
GN5='\n- 🔴 바탕 = `origin/OKE-1226-G-next`('+G[:8]+' · S1 ~ S4 가 다 들어 있다). **PR 의 base 도 그 가지로 연다**(main 이 아니다).'
TM='0. 🔴 **시간 규칙**: 무거운 걷기 시험(e2e)과 서버 띄우기는 꼭 필요한 하나만. **20분에 첫 push(되는 만큼) · 45분에 PR 과 리포트.** 다 못 하면 남은 것을 PR 본문에 적는다.\n'
mk('M0-1219-GV','storeport','Wing',DV+'**S5**','R0-1219-JM(S6 · 관리 화면의 스위치와 목록) — 파일이 겹치지 않는다(계획서 7절). M2-1219-GW 는 Wing 쪽','계획서 6절 표의 **S5** 줄(파일 · 받아들이는 기준) · 4-3절 "직원이 하는 차례" · 네가 고친 #916 의 `lib/wing/delivery.ts`(추적 칸 읽기 규칙은 그것을 그대로 쓴다)','Wing 배달 S5 — 직원이 추적 번호 · 링크를 고치는 길과 관리 화면 배달 칸','직원이 배달 앱에서 받은 추적 번호나 링크를 잘못 적었거나 나중에 받았을 때 고칠 곳이 필요하다. 주문을 보낸 뒤에도 그 한 칸만 고칠 수 있게 하고, 관리 화면의 주문에 배달 칸(주소 · 받는 사람 · 추적)을 보여 준다.',TM+'1. 계획서 S5 줄 그대로: 새 `api/admin/pos/orders/[id]/delivery-tracking/route.ts` — 보낸 배달 주문만 · 취소된 주문은 거절 · 건넨 시각과 재고는 그대로 · `withOrderLock` 안에서 `fulfillment.tracking_ref` 한 칸만 · 고친 직원과 시각을 남김.\n2. 새 `admin/widgets/order-delivery.tsx` — 배달 주문에만 나온다. 픽업 주문의 화면은 그대로.\n3. 적는 값은 #916 의 읽기 규칙으로 걸러 손님에게 보일 것과 가려질 것을 직원에게 바로 알려 준다(전화번호 · https 아님 등).\n4. 시험: 픽업 주문 거절 · 안 보낸 주문 거절 · 취소 거절 · 고친 뒤 재고와 건넨 시각 그대로.'+GN5+'\n'+ME,'- 직원이 추적 번호 · 링크를 나중에 고칠 수 있다(배달 스위치는 꺼져 있어 아직 쓰이지 않는다).','새 route 하나 · 새 widget 하나 · 그 시험','M0-1219-GV · storeport #<번호> · head · S5 · 거절 넷 · 남은 것 N',['보낸 주문의 재고나 건넨 시각이 바뀜','픽업 주문의 관리 화면이 바뀜','직원 아닌 사람이 이 길을 부름'])
mk('R0-1219-JM','storeport','Wing',DV+'**S6**','M0-1219-GV(S5 · 새 route 와 새 widget) — 파일이 겹치지 않는다(계획서 7절)','계획서 6절 표의 **S6** 줄(파일 · 받아들이는 기준) · 네가 리뷰한 #916 · #907(매장 설정의 배달 스위치)','Wing 배달 S6 — 관리 화면의 배달 스위치와 목록 표시','직원이 주문 목록에서 어느 것이 배달인지 한눈에 알아야 하고, 매장마다 배달을 받을지 켜고 끌 곳이 있어야 한다. 날이 지났는데 아직 안 보낸 배달은 눈에 띄어야 한다.',TM+'1. 계획서 S6 줄 그대로. 파일: `admin/routes/pickup/`(page · lib/pickup) · `admin/routes/pos-orders/page.tsx` · `api/admin/pos/orders-list/route.ts` · `admin/routes/store-check/page.tsx` · `workflows/pickup/list-store-checks.ts` · `decide-store-check.ts`.\n2. 배달 주문은 Delivery 로, 픽업 주문은 **전과 한 글자도 같게**. Store check 에도 배달 표시. 날이 지났는데 안 보낸 배달이 목록에서 눈에 띈다.\n3. 스위치는 기본 꺼짐 그대로. 이 일감은 어느 매장에도 켜지 않는다.\n4. 많으면 차례: 목록 표시 → 스위치 → Store check. 못 한 것은 PR 본문에.'+GN5+'\n'+ME,'- 직원 관리 화면에 배달 표시와 스위치가 생긴다(꺼진 채).','계획서 S6 줄의 파일들과 그 시험','R0-1219-JM · storeport #<번호> · head · S6 · 픽업 목록 그대로 · 남은 것 N',['픽업 주문 목록의 표시나 차례가 바뀜','스위치가 켜진 채로 나감'])
rv('M0-1219-GW','test-portal','도구',147,B147,S147,'R0-1219-JK','🔴 **Kyu 12-28 00:36 KST "응 다해봐도 됨."**(relay 비공개 **준비**) · 준비 2번 = 포털 · test-portal PR **#147**','"오늘 포털의 relay 화면이 깨짐 · 열쇠가 브라우저나 로그로 나감 · 실패를 조용히 숨김"','`queue/r0/R0-1219-JK.md` · `r0/R0-1219-JK-report.md`("먼저 알 것" = CI 에 전부터 있던 빨강) · PR #147 본문','test-portal #147','relay 를 나중에 비공개로 바꿔도 포털이 읽게 미리 고친 것이다. relay 는 지금 공개 그대로다. **25분 안에.**','0. 판정만. 배포 설정과 열쇠 값은 건드리지 않는다.\n'+NB+'1. 열쇠 없음 = 오늘 동작과 같은가(공개 주소로 읽음). 열쇠 있음 · 잘못된 열쇠 · 실패 셋을 돌려 본다.\n2. 열쇠가 브라우저로 가는 코드나 로그 줄이 없는가.\n3. CI 의 빨강이 정말 전부터 있던 것인가(main 과 견줌).\n'+ME+RT,'도구.')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'배달 S5 M0-1219-GV · S6 R0-1219-JM · test-portal #147 리뷰 M0-1219-GW','원해.')
hand([(r'^- M0: .*$','- M0: **GV(배달 S5 · 추적 고치기)** → GW(test-portal #147 리뷰)'),(r'^- R0: .*$','- R0: **JM(배달 S6 · 관리 화면 스위치와 목록)**'),(r'다음 ID: .*$','다음 ID: M0-1219-GX · M1-1219-HJ · M2-1219-GX · M3-1219-CM · R0-1219-JN')])
open('ledger/handoff-20261228.md','a').write('''
## 12-28 06:32 KST
- APPROVE: #916(R0-1219-JL 재리뷰 · nit 1) · #919(M0-1219-GU · nit 3).
- **G-next = `6e441f6a`** = 10686a4e + #916 + #919. 🟡 **묶음 P = storeport #920**(OKE-1226-P-bundle → main · 76 파일 · #910 #911 #912 #915 #914 #913 #916 #917 #918 #919) CI 도는 중. 초록이면 squash → G-next 에 `merge -s ours origin/main` → 낱개 PR 닫기(#916 · #919 는 base 가 G-next 라 열려 있음).
- 발부: M0-1219-GV(S5) → GW(test-portal #147 리뷰) · R0-1219-JM(S6).
- 도는 중: M1-1219-HI(운영 G2 · 20:55Z) · M2-1219-GW(W1 다시 · 21:03Z).
- 다음: HI 착지 → 리뷰(M1 아닌 곳) · W1 착지 → 리뷰 → W2 · relay 비공개 준비 3 · B2 는 묶음 P 가 켜진 뒤.
''')

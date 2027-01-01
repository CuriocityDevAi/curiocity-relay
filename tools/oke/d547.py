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
DV='🔴 **Kyu 12-28 00:27 KST "고객에게 주소를 입력받아서, 직원이 배송을 시켜서 배달앱에 넘길수 있도록 …" · 00:45 "원해."** · 계획서 `docs/plans/wing-delivery-handoff-20261228.md` 일감 '
ON='🔴 **Kyu 12-28 00:15 KST "더 해야하는데 중간에 그만두어서 남겨뒀던 일들을 찾아봐줘. 그런것들 마무리할수있도록"** · '
FIX='🔴 push 를 막던 `apps/careagent-admin/tests/server.test.ts` 는 고쳐졌다(storeport #927 · `origin/OKE-1226-G-next` = a1826ea5 에 들어 있음 · 고치기 전 168 ~ 264초 실패 → 뒤 1 ~ 3초 통과). **먼저 `git fetch` 하고 `origin/OKE-1226-G-next` 를 네 가지에 합친 뒤 push 한다.**'
G='eaf696a7326ca6092752777d1e3013b6543d75fe'
GND='\n- 🔴 바탕 = `origin/OKE-1226-G-next`('+G[:8]+'). **PR 의 base 도 그 가지로 연다**(main 이 아니다).'
TM='0. 🔴 **시간 규칙**: **20분에 첫 push(되는 만큼) · 45분에 PR 과 리포트.** push 가 막히면 막은 시험의 이름을 리포트 첫머리에(`--no-verify` 는 쓰지 않는다).\n'
C0='0. CI 는 묶음이 main 으로 갈 때 돈다. 여기서는 판정만. **20분 안에.**\n'
KB='🔴 **Kyu 12-28 10:10 KST "wing 의 진행률이 궁금한데, 기본기(medusa에서제공하는 기능들) 를 더 추가한다고 했었는데" · 10:32 "올려줘"**(오케가 낸 7줄: 검색 → 주문 상세 → 내 정보 고치기 → 포인트 보기 → 주문 상태 → 결제 칸 미리 채우기 → 종류 · 사이트맵) · 근거 = relay `r0/R0-1219-IW-report.md` 대사표 '
COMMON='- 🔴 **있는 것을 쓴다**(Kyu 09-18 "코어 · 스타터에 이미 있는 기능은 최대한 활용하고 새로 만들지 않는다"): 코드 전에 PR 본문 맨 위에 "코어에 있음 / 스타터에 있음(막아 둠) / 새로 필요" 세 줄 대사표를 적는다. Medusa 는 2.17.2 다 — `.claude/skills/building-storefronts` 와 `MEDUSA-UPSTREAM.md` 를 읽고 `node_modules/@medusajs/*` 로 확인한다.\n- 네 언어(ID · EN · KR · JP)의 글 열쇠가 같다. 🔴 다른 허브도 `wing/i18n/messages/` 에 글을 더한다 — **새 열쇠는 이 일감의 이름으로 된 묶음 하나 아래에만 넣고 기존 줄의 차례를 바꾸지 않는다.**\n- 색은 뜻 이름 변수만(`--accent` 등 · 날 hex 금지). 폰 화면만 본다. 숫자만 넣는 칸은 숫자패드.\n- 착지 전에 진짜 브라우저(Playwright)로 폰 크기 스샷을 PR 에. 못 했으면 "미검증".\n'
G='564f0c22e67fcbe4d58f7443e2cac6325ec1b448'
C0='0. CI 는 묶음이 main 으로 갈 때 돈다. 여기서는 판정만. **20분 안에.**\n'
C0='0. CI 는 묶음이 main 으로 갈 때 돈다. 여기서는 판정만. **20분 안에.**\n'
C0='0. CI 는 묶음이 main 으로 갈 때 돈다. 여기서는 판정만. **20분 안에.**\n'
C0='0. CI 는 묶음이 main 으로 갈 때 돈다. 여기서는 판정만. **20분 안에.**\n'
C0='0. CI 는 묶음이 main 으로 갈 때 돈다. 여기서는 판정만. **20분 안에.**\n'
C0='0. CI 는 묶음이 main 으로 갈 때 돈다. 여기서는 판정만. **20분 안에.**\n'
C0='0. CI 는 묶음이 main 으로 갈 때 돈다. 여기서는 판정만. **20분 안에.**\n'
C0='0. CI 는 묶음이 main 으로 갈 때 돈다. 여기서는 판정만. **20분 안에.**\n'
C0='0. CI 는 묶음이 main 으로 갈 때 돈다. 여기서는 판정만. **20분 안에.**\n'
C0='0. CI 는 묶음이 main 으로 갈 때 돈다. 여기서는 판정만. **20분 안에.**\n'
C0='0. CI 는 묶음이 main 으로 갈 때 돈다. 여기서는 판정만. **20분 안에.**\n'
C0='0. CI 는 묶음이 main 으로 갈 때 돈다. 여기서는 판정만. **20분 안에.**\n'
C0='0. CI 는 묶음이 main 으로 갈 때 돈다. 여기서는 판정만. **20분 안에.**\n'
C0='0. CI 는 묶음이 main 으로 갈 때 돈다. 여기서는 판정만. **20분 안에.**\n'
C0='0. CI 는 묶음이 main 으로 갈 때 돈다. 여기서는 판정만. **20분 안에.**\n'
C0='0. CI 는 묶음이 main 으로 갈 때 돈다. 여기서는 판정만. **20분 안에.**\n'
C0='0. CI 는 묶음이 main 으로 갈 때 돈다. 여기서는 판정만. **20분 안에.**\n'
C0='0. CI 는 묶음이 main 으로 갈 때 돈다. 여기서는 판정만. **20분 안에.**\n'
C0='0. CI 는 묶음이 main 으로 갈 때 돈다. 여기서는 판정만. **20분 안에.**\n'
C0='0. CI 는 묶음이 main 으로 갈 때 돈다. 여기서는 판정만. **20분 안에.**\n'
C0='0. CI 는 묶음이 main 으로 갈 때 돈다. 여기서는 판정만. **20분 안에.**\n'
C0='0. CI 는 묶음이 main 으로 갈 때 돈다. 여기서는 판정만. **20분 안에.**\n'
C0='0. CI 는 묶음이 main 으로 갈 때 돈다. 여기서는 판정만. **20분 안에.**\n'
C0='0. CI 는 묶음이 main 으로 갈 때 돈다. 여기서는 판정만. **20분 안에.**\n'
C0='0. CI 는 묶음이 main 으로 갈 때 돈다. 여기서는 판정만. **20분 안에.**\n'
C0='0. CI 는 묶음이 main 으로 갈 때 돈다. 여기서는 판정만. **20분 안에.**\n'
C0='0. CI 는 묶음이 main 으로 갈 때 돈다. 여기서는 판정만. **20분 안에.**\n'
C0='0. CI 는 묶음이 main 으로 갈 때 돈다. 여기서는 판정만. **20분 안에.**\n'
C0='0. CI 는 묶음이 main 으로 갈 때 돈다. 여기서는 판정만. **20분 안에.**\n'
C0='0. CI 는 묶음이 main 으로 갈 때 돈다. 여기서는 판정만. **20분 안에.**\n'
C0='0. CI 는 묶음이 main 으로 갈 때 돈다. 여기서는 판정만. **20분 안에.**\n'
C0='0. CI 는 묶음이 main 으로 갈 때 돈다. 여기서는 판정만. **20분 안에.**\n'
C0='0. CI 는 묶음이 main 으로 갈 때 돈다. 여기서는 판정만. **20분 안에.**\n'
C0='0. CI 는 묶음이 main 으로 갈 때 돈다. 여기서는 판정만. **20분 안에.**\n'
C0='0. CI 는 묶음이 main 으로 갈 때 돈다. 여기서는 판정만. **20분 안에.**\n'
C0='0. CI 는 묶음이 main 으로 갈 때 돈다. 여기서는 판정만. **20분 안에.**\n'
C0='0. CI 는 묶음이 main 으로 갈 때 돈다. 여기서는 판정만. **20분 안에.**\n'
C0='0. CI 는 묶음이 main 으로 갈 때 돈다. 여기서는 판정만. **20분 안에.**\n'
C0='0. CI 는 묶음이 main 으로 갈 때 돈다. 여기서는 판정만. **20분 안에.**\n'
C0='0. CI 는 묶음이 main 으로 갈 때 돈다. 여기서는 판정만. **20분 안에.**\n'
C0='0. CI 는 묶음이 main 으로 갈 때 돈다. 여기서는 판정만. **20분 안에.**\n'
C0='0. CI 는 묶음이 main 으로 갈 때 돈다. 여기서는 판정만. **20분 안에.**\n'
C0='0. CI 는 묶음이 main 으로 갈 때 돈다. 여기서는 판정만. **20분 안에.**\n'
C0='0. CI 는 묶음이 main 으로 갈 때 돈다. 여기서는 판정만. **20분 안에.**\n'
C0='0. CI 는 묶음이 main 으로 갈 때 돈다. 여기서는 판정만. **20분 안에.**\n'
C0='0. CI 는 묶음이 main 으로 갈 때 돈다. 여기서는 판정만. **20분 안에.**\n'
C0='0. CI 는 묶음이 main 으로 갈 때 돈다. 여기서는 판정만. **20분 안에.**\n'
GNF='\n- 🔴 바탕 = `origin/OKE-1226-G-next`('+G[:8]+' · 주문 상세 #939 · 검색 #940 · 운영 G1 ~ G7 · G11 이 들어 있다). **PR 의 base 도 그 가지로 연다**(main 이 아니다). 일을 시작하기 전에 바탕에서 관련 단위 시험이 초록인지 한 번 돌리고, 빨강이면 고치지 말고 리포트 첫머리에 적는다.'
C0='0. CI 는 묶음이 main 으로 갈 때 돈다. 여기서는 판정만. **25분 안에.**\n'
def note(text):
    p='ledger/handoff-20261228.md'; s=open(p).read(); k='\n## 아침 보고 메모'
    assert k in s
    open(p,'w').write(s.replace(k,'\n'+text.strip('\n')+'\n'+k,1))























BASE='바탕 = storeport OKE-1226-G-next. '
PB='storeport `origin/OKE-1226-G-next` 에서 새 가지 · PR 하나(**base = OKE-1226-G-next** — 무거운 CI 가 안 붙으니 네가 닿는 시험을 직접 돌린다). '
Z='0. CI 가 붙지 않은 PR 이다(base 가 main 아님) — 이 파일에 닿는 시험을 네가 돌린다.\n'
rv('M1-1219-JT','storeport','POS',1069,'M3-1219-EY','1441ce0cd16942629535f18297bc383bdba8c137','M3-1219-EY','🔴🔴 Kyu 01-01 13:58 "1. 추천대로"(계산대 할인 흠 · 이미 더 받은 주문을 찾는 조회 포함) — storeport PR **#1069 좁은 다시 리뷰**(네 M1-1219-JQ 의 blocker 2: ① 더 받은 선주문이 잔금 뒤 질의에서 사라짐 ② `void-refund-restock` 5/6 → M3-1219-EY 가 고침: 잔금 뒤에도 1줄 · 6/6 · nit 1/4(3 은 문서에 까닭) · 통합 27파일 27/27 · 새 head 1441ce0c)','"네 blocker 둘이 풀렸는가(선주문: 잔금 전 1줄 · 뒤 1줄 — 네 시험 DB 의 그 주문으로 · 더 받지 않은 선주문이 잘못 나오지 않는가 · void-refund-restock 6/6) · 금액의 셈을 건드리지 않았는가(앞 head 9a3a9259 와의 차이만) · 문서의 \\"0줄 = 더 받은 주문 없음\\" 이 이제 참인가 · 안 고친 nit 3 의 까닭이 마땅한가 · G-next 를 합친 뒤 #1077(환불 알림) · #1076(자동 환불 실행 · POS Refund 문지기)과 같이 돌려도 초록인가"','`m3/M3-1219-EY-report.md` · PR #1069(9a3a9259 와의 diff) · 네 `m1/M1-1219-JQ-report.md`','#1069','네가 찾은 둘(놓치는 조회 · 깨진 시험)을 M3 가 고쳤다. 가장 급한 돈의 고침이라, 고친 줄만 다시 보고 가게에 넣을 수 있는지 정한다.',C0+NB+Z+'1. 앞 head 와의 diff 만.\n2. 선주문 질의를 네 손으로.\n3. #1076 · #1077 과 합쳐 시험.\n'+ME+RT,'POS.')
mk('M2-1219-JS','storeport','상담봇',
'🔴 오케가 #1080(매장 방송 2 · M1) · #1081(매장 방송 12 · 네 것)을 G-next 에 쌓은 뒤 **확인 둘이 빨강**(hub PR 에는 CI 가 안 붙어 리뷰에서도 안 잡힘): ① `node --test scripts/one-road.test.mjs` 35/36 — "상담봇 · Wing · POS 에 지름길이 없다": `apps/careagent-brain/src/staff-telegram/api.ts: 모르는 바깥 주소 api.telegram.org` · `api.ts: 모르는 바깥 부름` · `index.ts: 모르는 바깥 부름` ② `node scripts/feature-map-check.mjs` unmatched 14 — #1080 의 `apps/commerce-core/src/api/admin/pos/inquiries/**` · `src/modules/store_inquiry/**` 가 `docs/feature-map.yaml` 에 없음. 이대로면 묶음이 main 에서 빨강이다 (Kyu 01-01 13:58 "기본은 텔레그램이야" 의 길)',
PB+'작은 고침 PR 하나. 🔴 one-road 는 "바깥으로 나가는 길은 등록된 것만" 이라는 **지킴이**다 — 시험을 느슨하게 하지 않는다: 텔레그램으로 나가는 길을 그 시험이 요구하는 방식대로 **등록**한다(지금 WhatsApp · Xendit · Resend 가 등록된 꼴을 그대로 따른다 · 스위치가 꺼져 있으면 부름 0 이라는 것이 등록에 드러나게). 제품의 동작은 바꾸지 않는다',
'`scripts/one-road.test.mjs` 와 그것이 읽는 등록 파일(바깥 주소 · 바깥 부름의 목록) · `docs/feature-map.yaml`(care-agent · commerce-core 의 지금 프로세스들) · #1080 · #1081 의 파일 목록',
'매장 방송: 쌓은 뒤 빨간 확인 둘 고치기',
'매장 방송의 두 조각을 쌓았더니 지킴이 확인 둘이 빨갛다. 하나는 "텔레그램으로 나가는 새 길이 등록되지 않았다", 하나는 "새 파일들이 기능 지도에 없다" 다. 등록하고 지도에 올려 다음 묶음이 초록으로 가게 한다.',
TM+'1. one-road: 텔레그램 길을 등록(주소 · 부르는 파일 · 왜 · 어떤 스위치 뒤에 있는지) → 36/36.\n2. feature-map: `store_inquiry` 모듈과 POS 문의 문을 맞는 프로세스에(없으면 새 프로세스 — 이름과 까닭) · `node scripts/feature-map-check.mjs --json --diff $(git diff --name-only origin/main HEAD)` 의 unmatched `[]`.\n3. 같은 확인을 매장 방송의 남은 일감도 걸리지 않게: 계획서 일감 표 아래에 "PR 을 내기 전에 이 두 명령을 돌린다" 한 줄.\n4. `bash scripts/naming-check.sh` · `.github/scripts` 의 시험 둘도 같이 돌려 결과를.\n'+ME,
'- (화면은 바뀌지 않는다) 다음 묶음이 지킴이 확인에서 빨갛지 않게 된다.',
'`scripts/one-road.test.mjs` 가 읽는 등록 파일 · `docs/feature-map.yaml` · `docs/plans/careagent-handoff-broadcast-plan.md`(한 줄)',
'M2-1219-JS · storeport #<번호>(base G-next) · one-road 36/36 ✅ · feature-map unmatched [] ✅ · 시험을 느슨하게 함 0 · naming ✅',
['one-road 시험을 느슨하게 함(예외로 빼기)','제품의 동작을 바꿈'])
mk('M3-1219-EZ','storeport','상담봇',
'🔴 Kyu 01-01 13:58 "텔레그램으로도 받을수 있게 옵션을 **매장별로 선택**하게 하자. 기본은 텔레그램이야. 매장이 원하면 매장이 비용부담하는 스킴으로 와츠앱을 선택할수 있게 한다." · 01:27 "language 를 업체마다 admin 에서 설정" · 영어 기본 문장 "Customer ending in <끝 네 자리> is <용건>. Please check." · 00:59 "매장이름을 말할 필욘없지" — storeport 계획서 `docs/plans/careagent-handoff-broadcast-plan.md` 일감 표의 **일감 6**(Admin: 방송 설정 칸 · [Play sample] · "울리는 태블릿 없음"). 약속(#1072 · #1079)은 G-next 에 쌓였다',
PB+'🔴 **처음 값이 꺼짐** — 업체가 켜기 전에는 아무것도 달라지지 않는다. 한 업체를 바꿔도 다른 업체는 그대로. 직원 폰 화면(길 고르기 · QR · 대수 — 일감 15)은 **따로** — 여기서는 방송 자체의 설정만. 지킴이 둘을 PR 내기 전에 돌린다: `node --test scripts/one-road.test.mjs` · `node scripts/feature-map-check.mjs --json --diff $(git diff --name-only origin/main HEAD)`(unmatched `[]`). 글은 쉬운 영어 · 네 언어 열쇠',
'계획서 7절(설정의 표) · 5절(소리 · 문장) · `docs/plans/M2-1219-JH/` 의 설정 화면 그림 · `packages/careagent-contracts/src/store-broadcast.ts` · `apps/careagent-admin/src/pages/people/**`(네 #1044 아침 요약 설정이 쓴 방식) · 주문 서버 #1080 이 "울리는 태블릿" 을 알 수 있는 문',
'매장 방송 6: 업체가 방송을 켜고 고르는 설정 화면',
'매장 방송을 쓸지, 어떤 말로 읽을지, 끝 네 자리를 소리 내어 말할지는 업체마다 다르다. 업체가 상담봇 설정 화면에서 직접 켜고 고르게 한다. 미리 들어 보는 단추도 둔다.',
TM+'1. 설정 칸: 켬/끔 · 말의 언어(en · id · ko · ja) · 문장 틀(기본 문장 · 틀린 틀은 저장 안 됨) · 끝 네 자리 말하기 끔 · 되풀이(계획서의 값) · 한 번에 보내는 답의 문장.\n2. [Play sample]: 지금 설정대로 브라우저가 한 번 읽어 준다(가짜 끝 네 자리) — 매장 태블릿이 아니라 이 화면에서.\n3. "울리는 태블릿 없음": 켰는데 그 매장에 방송을 받는 태블릿이 없으면 알림 줄(주문 서버에 물어서 · 그 문이 아직 없으면 자리를 남기고 리포트에).\n4. 통과 기준: 한 업체를 바꿔도 다른 업체는 그대로 · 옛 설정 그대로 · 꺼짐이 처음 값.\n5. Playwright 로 화면 사진(꺼짐 · 켬 · 틀린 틀 · 알림 줄) · 시험.\n6. Kyu 가 `ds care on` 으로 볼 차례를 쉬운 말로 PR 본문에.\n'+ME,
'- 상담봇 설정 화면에 "Store broadcast" 칸이 생긴다(처음에는 꺼짐): 켬/끔 · 언어 · 문장 · 끝 네 자리 · 미리 듣기.',
'`apps/careagent-admin/src/pages/people/**`(방송 설정 칸) · 그 API · i18n 네 파일 · 시험',
'M3-1219-EZ · storeport #<번호>(base G-next) · 설정 칸 N ✅ · Play sample ✅ · 태블릿 없음 알림 ✅/자리만 · 처음 값 꺼짐 ✅ · 다른 업체 그대로 ✅ · one-road 36/36 · feature-map [] · 화면 사진 N장 · Kyu 실기 차례 N줄',
['처음 값이 켜짐','다른 업체의 설정이 바뀜','직원 폰 화면까지 만듦'])
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'틱: relay #454 머지(관리 화면(폰) 주소 줄) · #1080 · #1081 APPROVE → 쌓음 → 🔴 one-road 35/36 · feature-map unmatched 14 → M2 JS 고침 · #1069 새 head → M1 JT 다시 리뷰 · fork #374 APPROVE → Kyu 가 머지 · M3 EZ(매장 방송 6)','지금은 폰밖에 없어서 폰용 관리 화면을 테스트만 가능하니, 일감을 내줘')
hand([(r'^- M1: .*$','- M1: **JT(🔴🔴 #1069 좁은 다시 리뷰)**'),(r'^- M2: .*$','- M2: **JS(🔴 쌓은 뒤 빨간 확인 둘: one-road 텔레그램 등록 · feature-map)**'),(r'^- M3: .*$','- M3: **EZ(🔴 매장 방송 6: Admin 방송 설정 칸)**'),(r'^- R0: .*$','- R0: (빔 — JS · JH 가 끝나면 리뷰)'),(r'다음 ID: .*$','다음 ID: M0-1219-JI · M1-1219-JU · M2-1219-JT · M3-1219-FA · R0-1219-MV')])
note("""
## 01-01 22:55 KST (자동 틱)
- ✅ R0 MU = relay #454 머지: 폰의 문은 이미 `/app` · `/admin` · `/auth` 를 넘기고 있었음 — 켠 결과에 주소 줄이 없었을 뿐 → `ds wing on` 결과에 "관리 화면(폰)" = `<Wing 의 폰 주소>/app/analytics`. 진짜 폰 · 진짜 Tailscale 은 미검증(로그인 쿠키가 https 표시에 달림). 좁은 화면에서 어긋난 곳 1: Custom 날짜에서 막대 밑 날짜 글자가 잘리거나 붙음.
- APPROVE → 쌓음: #1080(R0 MT nit 4) · #1081(M1 JS nit 5). 🔴 쌓은 뒤 one-road 35/36(텔레그램 바깥 길 미등록) · feature-map unmatched 14(#1080 의 파일) → M2-1219-JS 고침. **이게 끝나기 전에는 묶음 AH 를 열지 않는다.** 교훈: 쌓기 스크립트에서 확인이 빨강이면 push 하지 않게(이번에 push 됨 — G-next 는 CI 가 없어 해는 없음).
- #1069 새 head 1441ce0c(M3 EY: 선주문 1줄 · 6/6 · 통합 27/27) → M1 JT 좁은 리뷰.
- fork #374(태블릿 소리) = M2 JR APPROVE(nit 5) → Kyu 가 GitHub 에서 머지.
- M3 EZ = 매장 방송 6(Admin 방송 설정 칸). M0 JH 진행 중. main(54aaea77): cd ✅ · shard 2 ✅ · shard 1 도는 중.
""")

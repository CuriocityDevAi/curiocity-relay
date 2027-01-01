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
G='591a0e8845a5c121d6931e433c9bb9a108ee8251'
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
PB='storeport `origin/OKE-1226-G-next` 에서 새 가지 · PR 하나(**base = OKE-1226-G-next** — 무거운 CI 가 안 붙으니 네가 닿는 시험을 직접 돌린다). 🔴 PR 을 내기 전에 지킴이를 돌려 결과를 리포트에: `node --test scripts/one-road.test.mjs`(fail 0) · `node scripts/feature-map-check.mjs --json --diff $(git diff --name-only origin/main HEAD)`(unmatched `[]`) · `node --test .github/scripts/careagent-filter.test.mjs .github/scripts/tested-tree.test.mjs`(fail 0). '
mk('M2-1219-KA','storeport','Admin',
'🔴 Kyu 01-01 23:22(폰 실기 · 관리 화면 Analytics) "Store 을 눌러보면, (매장 둘)도 있지만, Online 도 있고, (첫 설치 견본 창고)도 있어. 이게 WING 의 Analytics 야? 아님 POS 의 Analytics 야? **헛갈리기시작함..**" · 23:27 "영어로만 표기해주면 될듯." · "commerce core 에서 쓰는 데이터를 이 Analytics 에서 써야 … 실제 db데이터를 분석한 의미있는 데이터가 되어야, 나중에 다시 안고치지" · 23:31 "**Online  E-Com / Offline  POS(<매장>)** 이런 방식이 더 낫지않을까?"',
PB+'Admin 의 Analytics 화면만(영어만 — 다른 말의 글은 만들지 않는다). **셈은 바꾸지 않는다**(지금도 commerce core 의 DB 를 직접 읽는다 — 숫자가 앞뒤로 같음을 시험으로). 시험 자료를 가게 것처럼 꾸미지 않는다(Kyu 가 하지 말라고 함). 매장 이름을 코드에 박지 않는다 — 이름표는 DB 의 매장 이름에서 만든다. 가게의 실제 자료를 읽지 않는다 · 리포트와 relay 에 실제 매장 이름을 적지 않는다',
'`apps/commerce-core/src/admin/routes/analytics/page.tsx` · `apps/commerce-core/src/lib/analytics/read.ts`(store = all · online · 매장 id) · `apps/commerce-core/src/api/admin/pos/analytics/route.ts` · `apps/commerce-core/src/migration-scripts/initial-data-seed.ts`(첫 설치 견본 창고가 생기는 곳) · 매장이 무엇으로 "매장" 인지(계산대 · POS 설정 · 픽업 매장 가운데 지금 코드가 쓰는 기준)',
'판매 분석 화면: 온라인과 매장을 이름으로 가르기 · 견본 창고 빼기',
'Kyu 가 폰으로 판매 분석을 보다가 이 화면이 Wing 것인지 POS 것인지 헛갈렸다. 이 화면은 매장(POS)과 온라인(Wing)을 함께 세는 하나의 화면인데 이름표가 그걸 말해 주지 않는다. 고르는 칸의 이름을 Kyu 가 정한 꼴로 바꾸고, 첫 설치 때 딸려 온 견본 창고가 매장처럼 보이는 것을 없앤다.',
TM+'1. Store 고르는 칸의 이름표를 Kyu 의 꼴로: `All`(모두) · `Online · E-Com` · `Offline · POS (<매장 이름>)` — 온라인이 먼저, 그다음 매장들. 좁은 폰 화면에서 잘리지 않게(가운뎃점이나 두 줄 — 네가 가장 읽기 좋은 것으로 고르고 사진으로 보임).\n2. 제목 아래 한 줄(영어): 이 화면이 매장과 온라인을 합친 매출임을 말하는 짧은 글.\n3. 목록에는 **진짜 매장만**: 첫 설치 견본 창고(그리고 매장이 아닌 창고)는 목록에서 빠진다 — 무엇으로 가르는지 까닭과 함께. 견본 창고에 걸린 주문이 있으면 All 의 합에서 사라지지 않게(합은 그대로).\n4. Export CSV 의 매장 칸도 같은 이름표.\n5. 시험: 이름표 · 견본 창고가 목록에 없음 · 숫자가 앞뒤로 같음. 좁은 화면(390) 사진 둘(목록을 연 모습 · 고른 뒤).\n'+ME,
'- 판매 분석의 Store 칸이 `Online · E-Com` 과 `Offline · POS (매장)` 으로 보이고, 견본 창고가 사라진다.',
'`apps/commerce-core/src/admin/routes/analytics/**` · `apps/commerce-core/src/lib/analytics/read.ts`(매장 목록만) · 그 시험',
'M2-1219-KA · storeport #<번호>(base G-next) · 이름표 Online · E-Com / Offline · POS (매장) ✅ · 견본 창고 목록에 없음 ✅(가르는 기준) · 숫자 앞뒤 같음 ✅ · CSV ✅ · 좁은 화면 사진 2 · 시험 N/N · 지킴이 ✅',
['셈이 달라짐','매장 이름을 코드에 박음','시험 자료를 가게 것처럼 꾸밈'])
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'Kyu 23:27 ~ 23:31 KST: 시험 자료를 진짜처럼 꾸미는 일은 하지 않음(분석은 이미 DB 를 직접 읽음 — 코드로 확인) · 이름표는 영어로 Online E-Com / Offline POS(매장) · 견본 창고 빼기 → M2 KA','Online  E-Com / Offline  POS(<매장>) 이런 방식이 더 낫지않을까?')
hand([(r'^- M2: .*$','- M2: **KA(판매 분석: Online · E-Com / Offline · POS (매장) 이름표 · 견본 창고 빼기)** — FF(#1099)의 리뷰는 R0 나 빈 허브에'),(r'다음 ID: .*$','다음 ID: M0-1219-JO · M1-1219-KC · M2-1219-KB · M3-1219-FH · R0-1219-NE')])
note("""
## 01-02 04:35 KST (Kyu 23:27 ~ 23:31 KST)
- Kyu: "commerce core 에서 쓰는 데이터를 이 Analytics 에서 써야 … 진짜처럼 보이는것은 … 2번 고치는거라 그렇게 할필요가 없다" → **시험 서버 상품을 가게 것처럼 바꾸는 일은 하지 않음**. 확인: 분석은 `lib/analytics/read.ts` 가 DB(주문 · 결제 · 환불 · 현금 기록)를 직접 읽음 — 박아 둔 숫자 없음. 시험 서버라서 시험 주문이 보인 것.
- Kyu: 가게 태블릿에 진짜 메뉴는 아직 안 들어가 있음(= 실제 매출이 쌓이는 곳이 아직 없음).
- 이름표 결정(Kyu 안): `Online  E-Com` / `Offline  POS(<매장>)` · 영어로만 → M2-1219-KA(견본 창고 빼기와 같이). M2 가 바빠졌으니 #1099(FF)의 리뷰는 R0 나 그때 빈 허브에.
""")

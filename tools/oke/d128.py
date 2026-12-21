exec(open('/home/claude/oke/lib.py').read())
import subprocess
Q='🔴 **Kyu 12-21 15:08 JST "menu 를 눌면, 가장 상단 화면으로 가는데 이 화면은 필요없어보여. 그냥menu 버튼을 누르면, products 리스트가 보이도록 하면 될듯."** · **15:11 "언어 고르기는, 맨 위로 하자."**'
mk('M1-1219-CE','storeport','Wing',Q+' · 요구 R095','Wing 새 디자인(Kyu 승인 12-20 "좋아.") · 위쪽 CART(n) · 폰과 노트북 폭 둘 다.','`apps/wing/**` 머리줄(MENU · 로고 · CART) · 메뉴판 화면(Home/Products/Cart · Language · Shipping to)',
'MENU → 바로 상품 목록 · 언어 고르기는 맨 위','🔴 이미 승인된 디자인을 Kyu 가 바꾼 것이다(메뉴판 화면 없앰). 폰에서 직접 써 보고 정했다.',
'1. MENU 를 누르면 큰 메뉴판 대신 상품 목록(Products) 화면으로.\n2. 메뉴판 화면을 없애고, 그 안의 **언어 고르기를 맨 위(머리줄)** 로 — 작은 버튼(예: ID / EN). Shipping to 는 지금 인도네시아 하나라 화면에서 뺀다(지어낸 판단이면 PR 본문 3줄).\n3. 폰 · 노트북 폭 스샷 전과 후.\n4. 설계 화면(relay `docs/design/wing-20261220/`)과 달라지는 곳은 PR 본문에 적기.\n- 🔴 **15분에 첫 push · 20분에 PR** · `--no-verify` 금지.',
'- PR 본문 확인 항목: 폰에서 MENU → 상품 목록 · 맨 위 언어 버튼으로 ID ↔ EN.','`apps/wing/**` 의 머리줄 · 메뉴 · 언어 고르기 파일과 그 시험만.','M1-1219-CE · storeport #<번호> · head <sha> · MENU → 상품 · 언어 맨 위 · 스샷 · CI',
['언어 바꾼 뒤 보던 화면에 그대로 머무는지','장바구니 수(CART n)가 머리줄에 그대로'],
branch='새 가지 `M1-1219-CE` 를 storeport main 에서 · PR 하나')
P='🔴 **Kyu 12-21 15:11 JST "그리고 wing 에서 상품의 사진이 없는 이유는 뭐지? 전부 흰색으로 비어있어."**'
mk('M3-1219-BV','storeport','Wing',P,'설계심 상품은 지어낸 시험 상품이다(`apps/commerce-core/src/scripts/seed-soopsok.ts` + relay `sim/apps/wing/seed/names.json`). 시드에 사진이 없다(오케 확인).','`apps/commerce-core/src/scripts/seed-soopsok.ts` · Wing 상품 카드 · 상품 화면 이미지 부분',
'Wing 상품 사진 — 시험 상품에 사진 + 사진 없을 때 모양','Kyu 가 폰에서 Wing 상품이 전부 흰 칸이라 상품을 알아볼 수 없었다.',
'1. 시험 시드 상품마다 사진 1~2장: **지어낸 일반 사진**(과자 · 빵 · 음료 그림)으로. 🔴 실제 가게 사진 · 로고는 쓰지 않는다. 파일은 storeport 안(relay 에는 올리지 않음). 라이선스 문제 없는 것만(직접 만든 그림 등).\n2. 사진이 없는 상품은 흰 칸 대신 의도한 모양(이름 첫 글자 · 은은한 배경 등 디자인 토큰 색).\n3. 설계심이 새로 켜질 때 사진이 Medusa 에 올라가는지(시드 경로).\n4. 폰 스샷.\n- 🔴 **15분에 첫 push · 20분에 PR** · `--no-verify` 금지 · 색은 의미 변수로.',
'- PR 본문 확인 항목: `ds wing on` 뒤 상품 목록 · 상품 화면에 사진.','`seed-soopsok.ts` · 새 시험 이미지 폴더 · Wing 상품 카드 · 상품 화면의 이미지 대체 모양 · 그 시험. (머리줄 · 메뉴 파일은 M1 이 쓰는 중 — 건드리지 않음)','M3-1219-BV · storeport #<번호> · head <sha> · 시험 상품 사진 · 빈 사진 모양 · 스샷 · CI',
['사진 파일 크기(폰에서 느려지지 않게 · 조작감 R096)','실서버 상품은 매니저가 올린 사진을 쓰는지'],
branch='새 가지 `M3-1219-BV` 를 storeport main 에서 · PR 하나')
L='🔴 **Kyu 12-21 15:08 JST "왜 로그인 버튼이 없지? … 독립된 전자상거래 싸이트로, 일반 로그인(이메일등)도 되고, 와츠앱같은 체널을 통해서 들어온 주문의 경우, 전화번호를 로그인 아이디로 쓰는 그런것을 상상했거든. 만약 기존에 이메일로그인 했던 사람이고, 전화번호를 입력해두었다면, 와츠앱을 통해서 들어온 주문의 경우, 전화번호로 이메일 아이디를 알아내서, 해당 유저 아이디로 주문내역을 쌓도록 그렇게 설계하고 싶었어. (이 부분은 아주 중요해서 확인하는거야)"** · **15:11 "응 그렇게 하자."**(오케 조건: 번호는 확인된 것만 계정에 잇기 — WhatsApp 번호는 확인됨 · Wing 에 손으로 적은 번호는 확인 코드 뒤에만)'
mk('M2-1219-CC','storeport','Wing',L+' · 요구 R094','🔴 **충돌**: `docs/plans/wing-careagent-plan.md` §10 Q1 "전화번호 입력 1회 → Guest customer. 비회원 주문 허용" · 60줄 "로그인·회원가입 화면 없음"(허브가 기술 선택으로 닫음 · Kyu 결정 아님) → **Kyu 원문이 이긴다**. Medusa 기본 쇼핑몰의 계정 화면(`apps/wing/src/app/[countryCode]/(main)/account/**`)은 코드에 있다. CareAgent 설계 "같은 사람인지 아는 세 길"(careagent-design 315줄~) · 너의 C1(#714).',
'`docs/plans/wing-careagent-plan.md` · `docs/plans/careagent-design-20261220.md` 315~345줄 · `apps/wing/src/app/[countryCode]/(main)/account/**` · Medusa 고객 인증(`node_modules/@medusajs/*` 2.17.2) · PR #714',
'Wing 로그인 계획서(코딩 전 · 문서만)','큰 설계 변경이라 계획서 먼저 Kyu 승인 뒤 코딩한다. 원래 "로그인 없음"이던 Wing 을 독립 쇼핑몰(이메일 로그인 + 전화번호 ID)로 바꾼다.',
'1. 계획서 `docs/plans/wing-login-20261221.md`: ① 손님 흐름 4개(이메일 가입 · 이메일 로그인 · WhatsApp 링크로 들어온 손님 · 비회원 주문) ② 전화번호 → 계정 잇기 규칙(WhatsApp 번호 = 확인됨 · Wing 에 적은 번호 = 확인 코드 뒤에만 · 확인 전엔 남의 계정에 주문이 붙지 않음) ③ 확인 코드 수단(문자 · WhatsApp — 비용 · 바깥 발송은 Kyu 결정으로 표시) ④ "코어에 있음 / 우회 / 신규 필요" 대사표(Medusa 고객 · 인증 · 계정 화면) ⑤ C1(#714) · careagent "세 길"과 맞추기 ⑥ 일감 나누기(30분 크기) ⑦ 기존 문서와 부딪히는 줄 목록(§10 Q1 · 60줄 등) 과 고칠 문구.\n2. 코드는 쓰지 않는다. 문서 커밋 `docs(spec):`.\n- 🔴 **20분에 push · 25분에 PR(docs-only)**.',
'- PR 본문 맨 위에 Kyu 가 정할 것 목록(쉬운 말).','`docs/plans/wing-login-20261221.md`(새로) 하나. 다른 문서 수정은 계획서 안에 "고칠 문구"로만.','M2-1219-CC · storeport #<번호> · 로그인 계획서 · Kyu 결정 n개 · 대사표 · 충돌 줄',
['이미 비회원으로 주문한 손님이 나중에 가입하면 옛 주문을 잇는지','한 번호가 두 계정에 적혀 있을 때'],
branch='새 가지 `M2-1219-CC` 를 storeport main 에서 · docs-only PR 하나')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'발부(큐) M1-1219-CE(MENU→상품 · 언어 맨 위) · M3-1219-BV(상품 사진) · M2-1219-CC(Wing 로그인 계획서)','응 그렇게 하자. 언어 고르기는, 맨 위로 하자.')
hand([(r'^- M1: .*$','- M1: CD(#713 리뷰) → 큐 **CE(MENU→상품 · 언어 맨 위 · R095)**'),(r'^- M2: .*$','- M2: CB(C1 · #714) → 큐 **CC(Wing 로그인 계획서 · R094 · Kyu 승인 15:11)**'),(r'^- M3: .*$','- M3: BU(#712 리뷰) → 큐 **BV(Wing 상품 사진)**'),(r'M1-1219-CE · M2-1219-CC · M3-1219-BV','M1-1219-CF · M2-1219-CD · M3-1219-BW')])

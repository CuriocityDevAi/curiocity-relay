exec(open('/home/claude/oke/wing.py').read())
KW=KW+' · 🔴 **Kyu 12-20 22:51 JST "디자인은 훌륭해. 이것으로 확정"** · 23:25 "남은 화면 3장 디자인 : 좋아" · 🔴 **23:53 "나는 wing 을 바뀐 디자인으로 빨리 써보고 싶고, 그 안에서 ai 와 대화도 해보고싶어."**'
wing('M2-1219-BD','S17(디자인 1)','🔴 Wing 에 확정 디자인 입히기 1 — 색 · 글씨 · 머리줄 · 단추 · 첫 화면 · 메뉴 목록',
'Kyu 가 Wing 디자인 12화면을 확정했고 "바뀐 디자인으로 빨리 써 보고 싶다" 고 했다. 지금 Wing 은 Medusa 스타터 기본 모습이라 Kyu 가 "완성도가 낮아 보인다" 고 했다. 정본은 storeport 가지 `wing-design-20261220` 의 `docs/design/wing-20261220/`(README 규칙 + 시안 HTML 12장 + 사진)이다. 이 일감이 바탕(색 · 글씨 · 공용 부품)과 첫 두 화면을 입히고, 나머지 화면은 다음 일감이 그 위에 입힌다.',
'''0. 🔴 **먼저 읽기**: `origin/wing-design-20261220` 의 `docs/design/wing-20261220/README.md` 전부 · `screens/FHome.dc.html` · `screens/FMenu.dc.html`(시안이지 쓸 코드가 아니다 — 치수 · 색 · 글씨를 읽는다). 가지는 origin/main 에서 새로 따고, 그 디자인 폴더를 이 PR 에 같이 들여온다(문서 폴더 그대로).
1. **색**: `apps/wing/src/wing/theme/tokens.css` 의 값을 README 의 표로 바꾼다. 화면 코드에 색 값을 직접 적지 않는다(이름만). 대비 시험(`contrast.test.mjs`)이 초록이어야 한다 — 빨강이면 값을 지어내지 말고 리포트에 적는다.
2. **글씨**: Cormorant Garamond(500 · 이탤릭 500 · 600) · Inter(400 · 500 · 600)를 **서버에서 같이 내려보낸다**(`next/font` 로 빌드 때 받아 넣기 — 손님 브라우저가 바깥 글꼴 서버를 부르지 않게). 새 부품은 사용권과 판 번호를 PR 본문에.
3. **공용 부품**(`apps/wing/src/wing/ui/` 새 폴더): 머리줄(MENU · 로고 자리 · BAG) · 주 단추(짙게 채움 + 화살표) · 보조 단추(테두리) · 이름표 · 번호 줄 · 아래 고정 묶음. 둥글기 0 · 그림자 0. 로고 파일은 아직 없다 — 가게 이름 글자(세리프 · 강조 색)로 두고, 로고가 들어올 자리를 한 곳으로.
4. **첫 화면**(FHome) · **메뉴 목록**(FMenu)을 시안대로. 사진은 상품에 등록된 사진을 쓴다(없으면 빈 패널 색). 품절 · 남은 수량 표시는 지금 동작 그대로.
5. 두 언어(인니어 · 영어) 글은 글 모음에. 시안의 영어 문장은 예시다 — 지금 글 모음의 뜻을 바꾸지 않는다.
6. 폭 375 · 390 · 1280 에서 가로 스크롤 0. 1280 에서는 가운데 정렬된 폰 폭 칸으로 둔다(넓은 화면 디자인은 다음).
7. 확인: 걷기 4/4 초록 · 실 브라우저(WebKit 도) 스샷 4장(첫 화면 · 메뉴 × 375 · 1280) · 시안과 나란히 놓은 사진을 PR 본문에.
8. **Kyu 실기 안내 5줄**(`ds wing on` 뒤 무엇이 달라 보이는지).
- 🔴 묻기 칸(ASK)과 채팅 창은 이 일감에서 만들지 않는다(상담봇 일감). 아래 고정 묶음에 자리만 남긴다.
- 🔴 주문 · 결제 · 픽업 · 취소의 동작은 한 줄도 바꾸지 않는다(모양만).
- 🔴 push 는 끝에 한 번. 45분 안에 PR 본문과 리포트까지. 모자라면 메뉴 목록을 "다음 일감으로".''',
'`apps/wing/src/wing/theme/**` · 새 폴더 `apps/wing/src/wing/ui/**` · `apps/wing/src/wing/home/**` · 스타터의 머리줄 · 목록 템플릿에서 모양을 잇는 줄(`upstream.json` 에 한 줄씩) · 글 모음의 이 화면 몫 · `docs/design/wing-20261220/**`(들여오기).',
'`apps/wing/src/lib/data/**`(M3-1219-AW 가 고친다) · 가게 이름을 읽는 코드(한 DB 11b) · 결제 · 픽업 · 취소 동작은 건드리지 않는다.',
'M2-1219-BD · storeport #<번호> · head <sha> · 색 값 직접 적기 0 · 글꼴 바깥 호출 0 · 첫 화면 · 메뉴 입힘 · 걷기 4/4 · 스샷 4 · CI')
import json,re
f='ledger/plan.json';p=json.load(open(f));T="2026-12-20T22:03:00+07:00";p['updated_at']=T;p['basis']['at']=T
q="나는 wing 을 바뀐 디자인으로 빨리 써보고 싶고, 그 안에서 ai 와 대화도 해보고싶어. 어느정도 수준인지 알고싶거든."
p['basis']['kyu_quote']=q
p['changes'].append({"at":T,"hub":"oke","item":"🔴 Kyu 우선순위: **Wing 을 새 디자인으로 빨리 + 그 안에서 AI 와 대화** → 디자인 정본을 storeport 가지 `wing-design-20261220`(docs/design/wing-20261220 · 규칙 README + 시안 12장 + 사진)에 올림 · M2-1219-BD(디자인 입히기 1) 발부 · Kyu 가 Console 에서 Ultra 크레딧 200달러를 연결함(열쇠 만들기 진행 중 · 카드 없이)","from":"대기","to":"발부","kind":"dispatch","kyu_quote":q,"origin":"kyu"})
open(f,'w').write(json.dumps(p,ensure_ascii=False,indent=2)+'\n')
f='ledger/handoff-20261220.md';s=open(f).read()
s=re.sub(r'- 다음 ID: .*','- 🔴🔴 **Kyu 23:53 JST 우선순위: "wing 을 바뀐 디자인으로 빨리 써보고 싶고, 그 안에서 ai 와 대화도 해보고싶어"** → 가장 먼저: ① 디자인 입히기 — 정본 = storeport 가지 `wing-design-20261220` 의 `docs/design/wing-20261220/`(오케가 올림 · 오케의 storeport clone = /home/claude/storeport) · **M2-1219-BD**(바탕 + 첫 화면 + 메뉴) → 리뷰 → 다음 = 디자인 2(상품 상세 · 장바구니 · 완료 · 매장 고르기 · QR · 취소 — 둘로 나눠 두 허브에) · 로고 원본 파일이 저장소에 없음(Kyu 에게 파일을 부탁할 것 · 캔버스 자산 543a98da… 은 오케가 파일로 못 꺼냄) ② Wing 안 AI 대화 — #672(M0-1219-BB 고침) 머지 뒤 L 일감 중 "Kyu 가 진짜 AI 를 써 보는 길" + Wing 채팅 화면을 맨 앞에 · Kyu 는 Console(platform.claude.com)에서 Individual · Ultra 크레딧 200달러 연결 · 카드 없이 · 작업 공간 `careagent-test` 만드는 중(6-1) → 6-2 한도 10달러 → 6-3 열쇠(채팅에 붙이지 않게)\n- 다음 ID: M0-1219-BC · M1-1219-AZ · M2-1219-BE · M3-1219-AX · R0-1219-BQ',s,count=1)
open(f,'w').write(s)

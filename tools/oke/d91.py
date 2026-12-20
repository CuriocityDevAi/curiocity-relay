exec(open('/home/claude/oke/lib.py').read())
import subprocess
D='relay `docs/plans/sim-pos-wing-one-db-plan-20261220.md` 의 4b 줄'
mk('M1-1219-BP','relay','설계심',DB+'**4b**','`sim/core/**` 는 읽기만 · storeport 는 고치지 않는다 · 가게 사실 값 · 진짜 사진은 relay 에 올리지 않는다.',
D+' · `r0/R0-1219-BX-report.md` 의 "4b 가 알아야 할 것"(POS QR 길에 돈 단위 없음 · 낸 뒤 빈칸 · `key_from` · `adapters.test.mjs` 를 주인 파일에) · `sim/apps/one-shop/**`(4a · 방금 머지)',
'한 DB 4b — 나머지 씨앗과 견주는 시험, POS QR 을 가짜 은행에','세금 · 포인트 · 재고 세는 케이크 · 두 언어 이름 · 손님을 한 DB 에 넣고, POS 에서 케이크를 팔면 Wing 쪽 재고도 주는지 시험한다. POS 의 QR 도 가짜 은행 칸에 같이 뜨게 한다.',
'1. 계획서 4b 줄의 파일과 통과 기준(PIM 3 세금이 양쪽 10% · POS 에서 팔면 Wing 재고 줄어듦 · 상품이 `idr-seed.ts` 와 같은지 보는 시험 초록). 경로는 이제 `sim/apps/one-shop/**`.\n2. POS QR: R0-1219-BX 의 세 가지를 지킨다 — 돈 단위가 나오는 길이나 설정 칸 · 낸 뒤 빈칸 · 지금 주문 번호를 먼저 묻는 `key_from`.\n3. `sim/core/fakes/__tests__/adapters.test.mjs` 가 출처 여럿을 알게 하는 한 줄(코어 시험 — **오케 허락** · 시험만).\n4. 되는 것만 초록. 제품이 아직 안 되는 것은 "아직 안 됨" 으로 적고 꾸미지 않는다.',
'- PR 본문: 켜는 명령 · 견준 것 표.','`sim/apps/one-shop/**` · `sim/verify/store-seed.test.mjs` · 그 시험 한 줄.','M1-1219-BP · relay #<번호> · head <sha> · 세금 양쪽 10% · POS 판매 → Wing 재고 줄어듦 · QR 두 곳 · CI',
['POS 에서 판 뒤 Wing 화면을 새로고침하지 않아도 줄어드는지 · 몇 초 뒤인지','QR 금액 단위가 틀리면 돈 냈어요가 막히는지','다른 앱(care · wing 하나짜리)이 전과 같이 뜨는지'],
branch='새 가지 `M1-1219-BP` 를 relay main 에서 · PR 하나')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip(); H=T[11:16]
plan(T,f'12-21 {H} WIB — 🔴 **머지: 한 DB 4a(relay #396)** — `ds store on` 한 번에 POS · 손님 화면 · Wing · 가짜 은행 · 관리 화면 다섯 칸이 한 서버 · 한 DB 로 뜬다(같은 상품 4 · 같은 사진 · Soopsok Sweets). 다음 = 4b(POS 에서 팔면 Wing 재고가 주는지 · POS QR).','머지 relay #396 · 발부 M1-1219-BP(한 DB 4b)','계획서대로, DB 맞추도록 하자구.')
f='ledger/plan.json';p=json.load(open(f)); k=p['kyu_todo']
if not any(t['id']=='K-1221-04' for t in k):
    i=[n for n,t in enumerate(k) if t['id']=='K-1221-03'][0]; n=dict(k[i]); n['id']='K-1221-04'
    n['title']='POS + Wing 한 화면(한 DB) — `ds store on` 한 번 보기'
    n['what']='relay #396 머지: 명령 하나로 POS · 손님 화면 · Wing · 가짜 은행 · 관리 화면 다섯 칸이 같은 가게 자료 하나로 뜬다. 상품 4개와 사진이 POS 와 Wing 에서 같고 가게 이름은 Soopsok Sweets. 아직 안 되는 것: 처음 크게 보이는 두 칸이 POS 와 Wing 이 아님(다음 일감) · POS 에서 판 것이 Wing 재고에 반영되는지는 4b 에서 시험.'
    n['how']='① 맥북 터미널 `ds off`(상시 설계심이 켜져 있으면) → `ds store on`(처음 3분쯤, 다음부터 30초 안) ② 다섯 칸이 다 뜨는지 ③ POS 와 Wing 의 상품 이름 · 사진 · 값이 같은지 ④ 칸 크기를 끌어 POS 와 Wing 을 크게 ⑤ 다 봤으면 `ds store off`'
    k.insert(i+1,n)
open(f,'w').write(json.dumps(p,ensure_ascii=False,indent=2)+'\n')
hand([(r'^허브\(진행 → 큐\) · .*$',f'허브(진행 → 큐) · {H} WIB:'),(r'^- M1: .*$','- M1: **BP(한 DB 4b)**'),(r'^- M2: .*$','- M2: 비어 있음 → 다음 = 장바구니에 고른 픽업 보이기(#697 리뷰 뒤)'),
(r'^- 한 DB: .*$','- 한 DB: 1 · 2(relay #394) · 3a · 3b(relay #395) · **4a(relay #396 · 78d6b43)** · 5 · 11a 머지됨 · 남음 4b(M1-1219-BP) · 6 · 9b · 11b(디자인 뒤 · 머리 파일) · "처음 크게 보이는 두 칸"(코어 일감)'),
(r'M1-1219-BP · M2','M1-1219-BQ · M2')])

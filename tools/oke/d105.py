exec(open('/home/claude/oke/lib.py').read())
import subprocess
NV='\n- 🔴 `--no-verify` 금지.'
rv('M1-1219-BV','storeport','Wing',702,'M2-1219-BU','28be4bc4','M2-1219-BU','relay #401 "아직 안 됨" · storeport PR **#702**(Wing 남은 수 · 0 막힘 · 장바구니 픽업) **첫 판정**',
'"재고를 안 세는 상품에 숫자 · 지어낸 숫자 · 0 인데 담김 · 장바구니 픽업이 결제 칸 값과 다름 · 폰이나 노트북에서 깨짐 · 두 언어 빠짐 · CI 빨강"','`apps/wing/src/modules/products/**` · 장바구니','Wing 남은 수 리뷰 — 숫자가 진짜인가','POS 에서 팔면 Wing 의 남은 수가 줄어야 한다.',
'1. 시험 서버에서 재고를 바꾸고 Wing 메뉴 · 상세의 숫자 · 0 일 때.\n2. `bag.spec.ts:85` 빨강(PR 리포트 첫머리)이 이 PR 탓인지 main 도 그런지.\n3. 25분 안에.\n'+RT,'메뉴와 상품 화면의 "남은 N".')
mk('M2-1219-BV','storeport','Wing','M3-1219-BM 이 찾은 제품 문제 — **상품 화면을 열고 1초 안에 담기를 누르면 오류 글 없이 담기가 씹힘**(진짜 손님도)','픽업 규칙 · 결제.','`m3/M3-1219-BM-report.md` · `apps/wing/src/wing/pickup/product-picker.tsx`(#697)',
'Wing — 상품 화면에서 담기가 조용히 씹히지 않게','픽업 달력을 읽는 사이에 담기를 누르면 아무 일도 없이 끝난다. 손님은 담긴 줄 안다.',
'1. 달력을 읽는 동안 담기 단추는 "불러오는 중" 으로 막거나, 누르면 다 읽은 뒤 이어서 담는다(권장안을 고르고 선택 3줄).\n2. 실패하면 늘 까닭 글.\n3. 시험: 열자마자 누르기(느린 서버 흉내).'+NV,'- PR 본문 선택 3줄.','`apps/wing/src/modules/products/components/product-actions/**` · `src/wing/pickup/product-picker.tsx` · 그 시험.','M2-1219-BV · storeport #<번호> · head <sha> · 열자마자 누르기 · 씹힘 0 · CI',
['느린 3G 흉내에서','두 번 누르기에 두 개가 담기지 않는지'],branch='새 가지 `M2-1219-BV` 를 storeport main 에서 · PR 하나')
rv('R0-1219-CY','relay','설계심',401,'M3-1219-BK',subprocess.check_output("gh api repos/CuriocityDevAi/curiocity-relay/pulls/401 --jq .head.sha",shell=True,text=True).strip(),'M3-1219-BM','네 R0-1219-CV 의 **blocker 1** · relay PR **#401** **재판정(좁게)**','"새 스택에서 걷기가 5/5 가 아님 · 기다리기가 시간 고정 · 아직 안 됨을 초록으로 꾸밈 · CI 빨강"','`sim/apps/one-shop/e2e/**`','한 DB 걷기 재확인','기다리기만 본다.','1. 새 스택으로 한 번 5/5. [BUILD] 밖 두 파일이 안전한지. 15분 안에.\n'+five5,'없음.')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip(); H=T[11:16]
plan(T,f'12-21 {H} WIB — 🔴 **머지: Wing 채팅 답 창(W4 #698) · 시험해 보기 단 · 까닭 · 비용(L7 #699)**. Wing 안 대화 화면은 다 들어감(꺼짐이 기본 · 설계심에서 켜기는 M0 만드는 중). 진짜 AI: #700 · #701 · #703(한 달 쓴 돈 기억) 무거운 검사 대기 → 머지되면 열쇠 안내. Wing 남은 수(#702) 리뷰.','머지 #698 · #699 · 발부 M1-1219-BV(#702 리뷰) · M2-1219-BV(담기 씹힘) · R0-1219-CY(relay #401 재확인)','그 안에서 ai 와 대화도 해보고싶어.')
hand([(r'^허브\(진행 → 큐\) · .*$',f'허브(진행 → 큐) · {H} WIB:'),(r'^- M1: .*$','- M1: **BV(#702 Wing 남은 수 리뷰)**'),(r'^- M2: .*$','- M2: **BV(상품 화면 담기 씹힘)**'),(r'^- M3: .*$','- M3: 비어 있음 / BM = relay #401'),(r'^- R0: .*$','- R0: **CY(relay #401 재확인)** / CX = #703(한 달 쓴 돈 · #701 위)'),
(r'^- 머지됨: .*$','- 머지됨: #696 · #694 · #693 · **#698(W4)** · **#699(L7)**. 대기(heavy): #700 → #701 → #703(차례 · 쌓음) · #702.'),(r'M1-1219-BV · M2-1219-BV','M1-1219-BW · M2-1219-BW'),(r'R0-1219-CY$','R0-1219-CZ')])

exec(open('/home/claude/oke/lib.py').read())
import subprocess
W='🔴 **Kyu 12-20 23:53 JST "wing 을 바뀐 디자인으로 빨리 써보고 싶고"** · relay #401 걷기가 찾은 "아직 안 됨"'
NV='\n- 🔴 `--no-verify` · 훅 끄기는 중간 커밋에도 쓰지 않는다.'
mk('M2-1219-BU','storeport','Wing',W,'결제 · QR · 묻기 칸 · 픽업 규칙(서버).','`m3/M3-1219-BK-report.md` 의 "아직 안 됨" · 시안 `docs/design/wing-20261220/README.md` 의 FProduct · FMenu(남은 수) · `apps/wing/src/wing/pickup/**`(#697)',
'Wing — 상품 화면 · 메뉴에 남은 수, 장바구니에 고른 픽업','POS 에서 팔면 재고는 줄어드는데 Wing 화면에 남은 수가 안 보인다. 시안에는 있다. 장바구니에도 상품 화면에서 고른 날 · 시간을 보인다.',
'1. 재고를 세는 상품만 "남은 N" (매장 · 날짜를 고르면 그 기준, 안 고르면 표시 규칙을 PR 본문에). 자료가 없으면 안 보인다 — 지어내지 않는다.\n2. 0 이면 담기 막기와 까닭.\n3. 장바구니(FBag)의 픽업 줄에 고른 매장 · 날 · 시간(지금은 일반 안내).\n4. 폰 · 1280 사진 · 두 언어.'+NV,
'- PR 본문: 사진 · Kyu 실기 안내.','`apps/wing/src/modules/products/**` 의 남은 수 · 메뉴 칸 · 장바구니 픽업 줄 · 글 모음 · 그 시험.','M2-1219-BU · storeport #<번호> · head <sha> · 남은 수 · 0 막힘 · 장바구니 픽업 · CI',
['POS 에서 판 뒤 Wing 을 다시 열면 숫자가 바뀌는지(직접)','재고를 안 세는 상품에 0 이 나오지 않는지'],branch='새 가지 `M2-1219-BU` 를 storeport main 에서 · PR 하나')
mk('M3-1219-BL','storeport','진단',DB+'· relay #401 "아직 안 됨" 둘','**진단만 — 코드를 고치지 않는다.**','`m3/M3-1219-BK-report.md` · relay `sim/apps/one-shop/**`',
'진단 — 관리 화면 변경이 Wing 에 안 나옴 · 손님 요약 500','한 DB 로 켠 가게에서 두 가지가 안 된다. 고치기 전에 까닭부터 찾는다(Kyu 선호: 큰 수정 전 딥다이브).',
'1. `ds store on`(다른 세션이 쓰면 기다림)으로 재현. 관리 화면에서 값 · 이름을 바꾼 뒤 Wing — 캐시 · 다른 판매 채널 · 다른 지역 중 무엇인지.\n2. 손님 요약 500: 어느 길 · 서버 로그 줄.\n3. 각각 고칠 자리(파일:줄) · 크기 · 위험을 표로. 다음 일감 두 줄을 그대로 쓸 수 있게.',
'- 리포트만(PR 없음).','없음.','M3-1219-BL · 원인 둘 · 고칠 자리 · 다음 일감 두 줄',branch='PR 없음 · 리포트만')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip(); H=T[11:16]
plan(T,None,'발부 M2-1219-BU(Wing 남은 수 · 장바구니 픽업) · M3-1219-BL(진단: 관리 변경이 Wing 에 안 나옴 · 손님 요약 500)','나는 wing 을 바뀐 디자인으로 빨리 써보고 싶고')
hand([(r'^- M2: .*$','- M2: **BU(Wing 남은 수 · 장바구니 픽업)**'),(r'^- M3: .*$','- M3: **BL(진단 · 관리 변경 → Wing · 손님 요약 500)** / relay #401 리뷰 중'),(r'M2-1219-BU · M3-1219-BK','M2-1219-BV · M3-1219-BM'),(r'M2-1219-BU · M3','M2-1219-BV · M3')])

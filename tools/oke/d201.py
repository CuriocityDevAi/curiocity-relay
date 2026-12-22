exec(open('/home/claude/oke/lib.py').read())
import subprocess
rv('R0-1219-EO','storeport','상담봇',752,'M1-1219-CZ','e99fbc98398280165f75ff1324224a6ce879f7d4','M1-1219-CY','🔴 **Kyu 12-21 23:57 JST "how big is the size?" 에 답 못 함** · storeport PR **#752** 재판정 (R0-1219-EM blocker 1 고침 확인)','"카드 · 초 등 다른 옵션의 cm 를 케이크 크기로 답함(R0-1219-EM blocker)"','careagent 크기 답','#752 재리뷰 — blocker 고친 줄만','고친 줄이 맞으면 머지해서 크기 답을 폰에서 볼 준비가 끝난다.','1. R0-1219-EM 에 적은 blocker 줄이 그대로 고쳐졌는지 · 추가 시험(카드 10 x 15 cm → 크기 답 아님)이 있고 초록인지.\n2. 고친 줄 밖은 다시 보지 않는다.\n'+RT,'상담봇.')
mk('M2-1219-DC','curiocity-relay','Wing','🔴 **Kyu 12-21 23:57 JST "how big is the size?" 에 답 못 함** · M2-1219-DB · R0-1219-EN: 설계심 시험 상품에 cm 크기 값이 없어 봇이 사람에게 넘김','없음 — 시험 상품의 가짜 값만 · 가게 실제 크기 · 사진 · 이름은 넣지 않는다','설계심 시드(상품 · 옵션 · 메타데이터) · storeport #752 리포트의 "크기를 어디에 넣나"(옵션 `Size` 값에 단위 · 메타데이터 `size` · `serves`)',
'설계심 시험 상품에 크기 값 넣기','폰에서 "how big is the size?" 에 상담봇이 답하는 것을 보려면 시험 상품에 크기 값이 있어야 한다. 가짜 시험 값을 넣는다.',
'1. 설계심 시드의 케이크 시험 상품 2~3개에 크기 값: 고를 수 있는 크기는 옵션 `Size` 값에 단위(예 `16 cm` · `20 cm`) · 하나뿐이면 메타데이터 `size` · `serves`.\n2. 하나는 일부러 크기 값 없이 둔다(사람에게 넘김 확인용) · 리포트에 어느 상품이 어느 쪽인지.\n3. 시드가 Wing 상품 화면 · POS 시험을 깨뜨리지 않는지 · sim-unit 초록.\n- 🔴 Air 설계심을 켜거나 끄지 않는다 · 가게 실제 값 금지 · 10분에 첫 push · 20분에 PR.',
'- PR 본문 = 상품별 넣은 값 표 · Kyu 폰 확인용 질문 예시(4언어).','설계심 시드 파일만 (시작 전 파일 이름을 리포트에)','M2-1219-DC · relay #<번호> · 시험 상품 크기 값',['옵션 Size 값 바꿈이 기존 주문 · 장바구니 시험을 깨지 않는지'])
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'relay #409 머지(R0 APPROVE) · M1-1219-CZ 착지(#752 고침) → R0-1219-EO 재리뷰 · M2-1219-DC 시험 상품 크기 값','A안으로 하자')
hand([(r'^- R0: .*$','- R0: **EO(#752 재리뷰)**'),(r'^- M2: .*$','- M2: **DC(시험 상품 크기 값)**'),(r'R0-1219-EO','R0-1219-EP'),(r'M2-1219-DC','M2-1219-DD')])

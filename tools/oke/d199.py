exec(open('/home/claude/oke/lib.py').read())
import subprocess
rv('R0-1219-EM','storeport','상담봇',752,'M1-1219-CY','e929c6f3d8a03dd83fd8baf43f0d5ede86caa4ca','M1-1219-CY','🔴 **Kyu 12-21 23:57 JST 폰 실기 "how big is the size?" 에 답 못 함** · 12-22 18:09 "이렇게 답답한걸 원하지않아" · storeport PR **#752** 첫 판정','"상품에 없는 크기를 지어냄 · 다른 상품 값으로 답함 · 상품 서버가 꺼지면 대화가 멈춤 · 공개 열쇠가 아닌 값이 쓰임 · 네 언어 중 하나가 안 됨"','careagent 상품 읽기 · 크기 의도','#752 상담봇 상품 크기 답 리뷰','손님이 크기를 물었을 때 틀린 값을 말하면 주문이 틀린다.','1. 값 있는 상품 · 값 없는 상품(Chocolate Cake) · 없는 상품 id · 상품 서버 꺼짐 각각에서 답이 어떻게 나오는지 시험 또는 직접 실행.\n2. 4언어 크기 질문이 모두 크기 의도로 잡히는지.\n3. 읽는 열쇠가 공개(publishable) 키뿐인지.\n'+RT,'상담봇.')
mk('M2-1219-DB','curiocity-relay','Wing','🔴 **Kyu 12-21 23:57 JST 폰 실기 "how big is the size?" 에 답 못 함** · M1-1219-CY(storeport #752): 상담봇이 진짜 상품을 읽으려면 설계심 설정에 두 줄 필요','없음 (#752 머지 전이어도 두 줄은 무해해야 함 — 모르는 환경 변수는 무시됨을 확인)','relay `sim/apps/wing/boot.json` (`ask` 칸 · `pk` 가 만들어지는 순서) · m1/M1-1219-CY-report.md "다음 일감으로" 1번',
'설계심 상담봇에 상품 서버 주소 · 공개 열쇠 넘기기','상담봇이 Wing 상품의 크기를 답하려면 Air 설계심이 상담봇에게 상품 서버 주소와 공개 열쇠를 알려줘야 한다. 그 두 줄을 넣는다.',
'1. `ask` 칸에 `"CAREAGENT_PRODUCT_URL": "${backend}"` · `"CAREAGENT_PRODUCT_KEY": "${pk}"` (실제 변수 이름은 boot.json 안에서 확인).\n2. `pk` 가 상담봇 시작보다 먼저 정해지는지 확인 · 아니면 순서를 맞춘다.\n3. boot.json 형식 검사 · 기존 설계심 시험 초록.\n- 🔴 Air 에서 설계심을 켜거나 끄지 않는다(Kyu 가 Telegram 으로) · 비밀값을 파일에 적지 않는다 · 10분에 첫 push · 20분에 PR.',
'- PR 본문 = 바뀐 두 줄 + pk 순서 확인 결과.','relay `sim/apps/wing/boot.json` 만','M2-1219-DB · relay #<번호> · 상담봇 상품 읽기 설정',['pk 가 비어 있을 때 상담봇이 죽지 않고 사람에게 넘기는지'])
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'#753 스모크 글래스 머지(R0 APPROVE · CI 초록) · M1-1219-CY 착지(#752) → R0-1219-EM 리뷰 · M2-1219-DB 설계심 상품 읽기 두 줄','A안으로 하자')
hand([(r'^- R0: .*$','- R0: **EM(#752 크기 답 리뷰)**'),(r'^- M2: .*$','- M2: **DB(설계심 상품 읽기 두 줄)**'),(r'R0-1219-EM','R0-1219-EN'),(r'M2-1219-DB','M2-1219-DC')])

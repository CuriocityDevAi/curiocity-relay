exec(open('/home/claude/oke/lib.py').read())
import subprocess
H399=subprocess.check_output("gh api repos/CuriocityDevAi/curiocity-relay/pulls/399 --jq .head.sha",shell=True,text=True).strip()
rv('R0-1219-CS','relay','설계심',399,'M1-1219-BR',H399,'M1-1219-BR','오케 허락 코어 둘 · relay PR **#399** **첫 판정** — 🔴 만든 허브가 `ds store on` 으로 은행 칸을 실제로 못 봤다(네 스택이 같은 포트에 떠 있었음)',
'"하나짜리 앱(care · wing · pos)의 화면이나 동작이 달라짐 · 처음 크게 보일 칸이 POS · Wing 이 아님 · 은행 칸에 POS 청구서가 안 뜸(직접 켜서) · 코어에 앱 이름이 박힘(charter 늘어남) · CI 빨강"',
'`sim/core/**` 의 구성 · 칸 · 단계 · `sim/apps/one-shop/manifest.json`','설계심 코어 리뷰 — 한 화면에서 POS 와 Wing 이 크고, POS QR 도 은행 칸에','네 4a 가 막혔던 두 가지를 코어에서 풀었다. **직접 `ds store on`** 으로 본다.',
'1. 네 one-shop 스택을 먼저 끄고 이 가지로 `ds store on` → 첫 줄이 POS · Wing 인지 · POS 에서 QRIS 주문 → 은행 칸에 POS 청구서 → [돈 냈어요] → POS 가 결제됨으로.\n2. `ds wing on` · `ds care on` 하나짜리가 전과 같은지(사진 나란히).\n3. 30분 안에.\n'+five5,'`ds store on` · 첫 줄 POS · Wing · 은행 칸에 POS QR.')
rv('M1-1219-BS','storeport','상담봇',700,'M0-1219-BQ','bcedc42f','M0-1219-BQ',AI+' · 상담봇 **L8 앞부분**(진짜 AI 잇는 자리) · storeport PR **#700** **첫 판정** — CI 는 #694 가 main 을 받은 뒤 돈다',
'"시험에서 진짜 바깥 부름이 나감 · 손님 길에서 진짜 AI 가 켜질 수 있음 · 열쇠나 손님 원문이 로그 · 오류 · 장부에 남음 · 한도가 비었는데 부름 · 한도를 넘어 부름 · 숫자나 날짜를 AI 에게 쓰게 하는 지시문 · 가린 전화번호가 되살아남"',
'`apps/careagent-brain/src/real-ai/**` · 지시문 파일','진짜 AI 연결 리뷰 — 돈 · 열쇠 · 손님 자료가 안전한가','Kyu 가 곧 진짜 열쇠를 넣고 시험해 보기에서 처음 진짜 AI 를 부른다. 돈이 나가는 첫 코드라 안전부터 본다.',
'1. 지시문 전문을 설계서 "숫자는 코드가 넣는다" · "같은 지식, 그리고 일반 상식" 과 나란히.\n2. 스위치가 시험해 보기 말고 다른 길(웹 창구 · WhatsApp · 상담함)에서 켜지는 길이 있는지 코드로 모두.\n3. 한도: 비었음 · 80% · 100% · 동시에 두 부름 · 단가표에 없는 모델.\n4. 시험이 바깥으로 나가면 정말 실패하는지 일부러.\n5. 비용 어림이 설계서 단가와 맞는지.\n6. 30분 안에.\n'+RT,'없음(화면 스위치는 다음 일감).')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip(); H=T[11:16]
plan(T,f'12-21 {H} WIB — **머지: 한 DB 4b(relay #398)** — POS 에서 케이크 통을 팔면 약 1초 뒤 같은 DB 재고가 줄어든다(직접 재 봄) · PIM 3 세금 양쪽 10%. 코어 둘(relay #399 · 처음 크게 POS · Wing · 은행 칸에 POS QR) 리뷰로. 진짜 AI 잇는 자리(L8 앞 · #700) 착지 → 리뷰. 두뇌(#694)는 main 맞추는 중.','머지 relay #398 · #399 base main · 발부 R0-1219-CS(relay #399 리뷰 · 직접 켬) · M1-1219-BS(#700 리뷰)','계획서대로, DB 맞추도록 하자구.')
hand([(r'^허브\(진행 → 큐\) · .*$',f'허브(진행 → 큐) · {H} WIB:'),
(r'^- M0: .*$','- M0: 비어 있음 / BQ = storeport #700(L8 앞 · base #694)'),
(r'^- M1: .*$','- M1: **BS(L8 앞 #700 리뷰)** / BR = relay #399(코어 둘)'),
(r'^- R0: .*$','- R0: **CS(relay #399 리뷰 · ds store on 직접)**'),
(r'^- 한 DB: .*$','- 한 DB: 1 · 2 · 3a · 3b · 4a · **4b(relay #398 · POS 판매 → 1초 뒤 재고 줄어듦 · 직접 잼)** · 5 · 11a 머지됨 · relay #399(코어 둘) 리뷰 · 남음 6(걷기 시험 + Kyu 안내) · 9b(POS 목록에 픽업) · 11b · Wing 상품 화면에 남은 수 안 보임(제품 일)'),
(r'^- 다음 ID.*$','- 다음 ID: M0-1219-BR · M1-1219-BT · M2-1219-BT · M3-1219-BK · R0-1219-CT')])

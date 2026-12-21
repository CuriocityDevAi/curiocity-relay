exec(open('/home/claude/oke/lib.py').read())
import subprocess
NV='\n- 🔴 `--no-verify` 금지.'
mk('M0-1219-BU','storeport','상담봇','#700 머지됨(9b8f8ce) · **#701(스위치) · #703(한 달 쓴 돈 · #701 위)이 main 과 부딪힘** · 둘 다 리뷰는 받았거나 받는 중',
'리뷰가 본 것 말고 새 기능을 더하지 않는다.','#701 · #703 의 리뷰 · `git diff origin/main...origin/M0-1219-BS`',
'상담봇 #701 · #703 을 main 에 맞추기','진짜 AI 스위치와 한 달 한도 기억이 main 에 들어가야 Kyu 가 열쇠를 넣는다.',
'1. `M0-1219-BS`(#701)에 origin/main 을 합친다. 부딪힘은 main 쪽(이미 머지된 #700)을 바탕으로 #701 의 변경만. push.\n2. `R0-1219-CX`(#703)에 새 #701 head 를 합친다. push.\n3. 각각 `git diff origin/main --stat` 이 그 PR 의 파일뿐인지(#703 은 #701 의 파일 + 자기 커밋) · 두뇌 · 관리자 시험 전부.\n4. 🔴 25분 안에.'+NV,'- 각 PR 본문에 "main 맞춤" 한 줄.','부딪힌 파일 · 머지 커밋 둘.','M0-1219-BU · #701 head <sha> · #703 head <sha> · 시험 · CI',branch='가지 `M0-1219-BS` 와 `R0-1219-CX` 에 각각 이어서(새 PR 없음)')
mk('M3-1219-BN','storeport','상담봇',AI+' · M0-1219-BT: **Wing 안 상담봇이 무엇을 물어도 "매장이 확인해 답한다" 만** — 웹 창구 서버의 가짜 AI 가 모든 글을 "모름" 으로 읽게 적혀 있음','진짜 AI 를 손님 길에 켜지 않는다(설계서 · Kyu 결정). 시험해 보기 · 스위치 파일.',
'`m0/M0-1219-BT-report.md` · `apps/careagent-brain/src/web-chat/serve.ts` · 시험해 보기가 쓰는 가짜 AI(`src/trial/sample-ai.ts` 등)',
'Wing 안 상담봇 — 시험해 보기와 같은 가짜 AI · 같은 앱 지식으로 답하게','지금 Wing 에서 물으면 늘 사람에게 넘긴다. 시험해 보기처럼 가격 · 영업시간 · 위치 같은 쉬운 질문에는 답하게 해서, Kyu 가 Wing 안 대화의 모양을 볼 수 있게 한다(AI 는 여전히 가짜).',
'1. 웹 창구의 시험 서버가 시험해 보기와 **같은 가짜 AI 와 같은 앱 설정 · 지식**을 쓴다. 답은 두뇌(사다리 · 막는 문)를 그대로 지난다.\n2. 쉬운 질문 셋(값 · 영업시간 · 위치) 답 · 잠긴 질문은 사람에게 · 관련 없는 질문은 거절.\n3. 🔴 진짜 AI 는 이 길에서 여전히 못 켠다 — 시험으로 못박기.\n4. 설계심 `ds wing on` 걷기 `8-ask` 가 답을 보게(relay 는 다음 일감 · 바꿀 줄만 PR 본문에).'+NV,
'- PR 본문: 세 언어 예시 대화 셋.','`apps/careagent-brain/src/web-chat/serve.ts` · 가짜 AI 를 고르는 한 곳 · 그 시험.','M3-1219-BN · storeport #<번호> · head <sha> · 쉬운 질문 3/3 답 · 잠긴 것 사람 · 진짜 AI 못 켬 · CI',
['손님 길에서 진짜 AI 스위치를 켠 상태여도 가짜인지','앱 설정이 판 5 면 전처럼'],branch='새 가지 `M3-1219-BN` 을 storeport main 에서 · PR 하나')
rv('M1-1219-BW','relay','설계심',402,'M0-1219-BT',subprocess.check_output("gh api repos/CuriocityDevAi/curiocity-relay/pulls/402 --jq .head.sha",shell=True,text=True).strip(),'M0-1219-BT',AI+' · relay PR **#402**(`ds wing on` 에서 상담봇 같이 켜기) **첫 판정**',
'"상담봇이 안 뜰 때 Wing 이 안 뜸 · 비밀값이 relay · 로그 · 명령 줄에 · 끈 뒤 남는 것 · 하나짜리 앱(care · store)이 달라짐 · CI 빨강"','`sim/apps/wing/**`','설계심 Wing 안 대화 리뷰','이것과 storeport #698(머지됨)으로 Kyu 가 `ds wing on` 에서 Wing 안 대화를 본다.',
'1. main(#698 포함) storeport 로 `ds wing on` → 묻기 → 답 창 → 넘김 → 최소화 · 끄기.\n2. `1-indonesian` 걷기 빨강(담기)이 이 PR 탓인지 · M2 가 고치는 담기 씹힘과 같은지.\n3. 25분 안에.\n'+five5,'`ds wing on` · 상품 화면 묻기 칸.')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip(); H=T[11:16]
plan(T,f'12-21 {H} WIB — **머지: 진짜 AI 연결(#700) · Wing 남은 수 · 장바구니 픽업(#702) · 한 DB 걷기 · 안내(relay #401)**. `ds wing on` 에서 상담봇 같이 켜기(relay #402) 착지 — 단 Wing 안 상담봇이 늘 "매장이 확인" 만 → 시험해 보기와 같은 가짜 AI 로(M3). #701 · #703 main 맞춤(M0).','머지 #700 · #702 · relay #401 · 발부 M0-1219-BU(#701 · #703 main 맞춤) · M3-1219-BN(Wing 안 상담봇 가짜 AI) · M1-1219-BW(relay #402 리뷰)','그 안에서 ai 와 대화도 해보고싶어.')
f='ledger/oke-decisions-20261220.md';s=open(f).read().rstrip('\n')
s+='\n| 12-21 09:46 JST | Wing 안 대화(설계심)에서도 진짜 AI 를 켤지 | **켜지 않음(설계서 · Kyu 12-20 "진짜 AI 는 시험해 보기에서만")** — Wing 안은 시험해 보기와 같은 가짜 AI 로 모양만. 설계심 Wing 에서 진짜 AI 를 보고 싶으면 Kyu 결정 필요 | 질문으로 남김 |\n'
open(f,'w').write(s)
hand([(r'^허브\(진행 → 큐\) · .*$',f'허브(진행 → 큐) · {H} WIB:'),(r'^- M0: .*$','- M0: **BU(#701 · #703 main 맞춤)** / BT = relay #402'),(r'^- M1: .*$','- M1: **BW(relay #402 리뷰)**'),(r'^- M3: .*$','- M3: **BN(Wing 안 상담봇 = 시험해 보기와 같은 가짜 AI)**'),
(r'^- 머지됨: .*$','- 머지됨: #696 · #694 · #693 · #698 · #699 · **#700(L8 앞)** · **#702(Wing 남은 수)** · relay **#401**. 대기: #701 → #703(main 맞춤 M0-1219-BU) · relay #402(리뷰).'),(r'M0-1219-BU · M1-1219-BW · M2-1219-BW · M3-1219-BN','M0-1219-BV · M1-1219-BX · M2-1219-BW · M3-1219-BO')])

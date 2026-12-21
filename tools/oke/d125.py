exec(open('/home/claude/oke/lib.py').read())
import subprocess
rv('R0-1219-DF','storeport','상담봇',711,'M2-1219-CA','442e49da','M2-1219-CA',AI+' · CareAgent 설계 일감 Q1 · storeport PR **#711** **첫 판정**',
'"지표 숫자를 지어냄 · 시험해 보기 글이 추세에 섞임 · 손님 개인정보가 표본에 그대로 · 진짜 AI 호출"','`apps/careagent-brain/src/quality/**` · `src/admin-api/quality.ts`','#711 Q1 품질 서버 리뷰','손님에게 켤지 판단하는 숫자다. 틀리면 판단이 틀린다.',
'1. 설계서 "품질 화면"(552줄~) 지표 7개와 정의가 코드와 같은지.\n2. 시험해 보기 글(`test` 표시)이 추세에 안 섞이는지(579줄).\n3. 기록 0건 · 표본보다 적은 주.\n'+RT,'CareAgent 품질.')
mk('M2-1219-CB','storeport','상담봇',AI+' · CareAgent 설계 일감 **C1**(Kyu 확정 12-20 00:22 JST 설계)','웹 창구 서버 문(W2 · 방문자 확인 · Wing 서명 확인).','storeport `docs/plans/careagent-design-20261220.md` "### 같은 사람인지 아는 세 길"(315줄~) · 일감 표 C1(946줄)',
'C1 손님 기록 잇기 — 세 길과 안전 규칙 (첫 반: 계산과 규칙)','Wing 에서 대화한 손님과 WhatsApp 손님이 같은 사람인지 알아야 이전 대화를 이어 본다. 잘못 이으면 남의 기록이 보이므로 안전 규칙이 먼저.',
'1. 설계서 "세 길" 그대로. 이번은 **이을지 말지 판단하는 규칙 + 저장 모양(마이그레이션)** 까지. 서버 문 · 화면은 다음 일감.\n2. 안전 규칙: 확신이 없으면 잇지 않는다 · 시험으로 남의 기록이 붙는 경우 0.\n3. migration 번호는 main 과 열린 PR(#711 · #712)을 보고 겹치지 않게.\n4. 설계와 다르게 해야 하면 권장안 + PR 본문 3줄.\n- 🔴 **15분에 첫 push · 20분에 PR**(초안이어도) · `--no-verify` 금지.\n- 🔴 `answer.ts` · `easy-answers.ts`(M3) · `src/quality/**`(#711) · `src/trial/**`(M1) 는 건드리지 않는다.',
'- PR 본문에 이음/안 이음 예 표.','`apps/careagent-brain/src/customer/**`(새로) · 새 마이그레이션 · 그 시험.','M2-1219-CB · storeport #<번호> · head <sha> · 세 길 규칙 · 남의 기록 0 · CI',
['같은 전화번호 다른 이름','Wing 방문자 번호만 있고 주문 없음'],
branch='새 가지 `M2-1219-CB` 를 storeport main 에서 · PR 하나')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'발부 R0-1219-DF(#711 리뷰) · M2-1219-CB(C1 손님 기록 잇기 규칙)','계속 작업 진행해줘.')
hand([(r'^- M2: .*$','- M2: CA #711(Q1) 착지 → **CB(C1 손님 기록 잇기 규칙)**'),(r'^- R0: .*$','- R0: **DF(#711 Q1 리뷰)**'),(r'M2-1219-CB · M3-1219-BU · R0-1219-DF','M2-1219-CC · M3-1219-BU · R0-1219-DG')])

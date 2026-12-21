exec(open('/home/claude/oke/lib.py').read())
import subprocess
K='🔴 **Kyu 12-21 11:23 JST "air 에서 wing 설계심 켜는건 telegram 에서 명령어로 켤수 있도록 해줘."**'
mk('M2-1219-BY','storeport','POS','🔴 M0-1219-BW #706 **blocker 1**: 나눠 내기로 60,000 중 20,000 만 받은 draft 주문이 검색에서 "Paid" — 직원이 나머지를 안 받고 물건을 내줄 위험','기본 목록 결제 상태 · 다 낸 주문 Paid(이미 맞음).','`m0/M0-1219-BW-report.md` · PR #706 리뷰 6434118954',
'#706 일부 결제 draft 주문 = Partially paid','돈 문제. 리뷰가 고칠 줄까지 돌려 봤다.',
'1. draft 주문이고 받은 돈 < 총액이면 `partially_captured`(리뷰 제안 그대로).\n2. POS `toPayState` 가 `partially_captured` 를 무엇으로 그리는지 확인해 PR 본문에 한 줄(fork 는 건드리지 않음).\n3. 시험: 20,000/60,000 draft → partially_captured · 다 낸 draft → captured · 나머지 줄 전과 같음.\n4. nit: 비교 시험이 draft 줄도 실패하게.\n- 🔴 `--no-verify` 금지 · 20분에 push.',
'- PR 본문에 고친 뒤 값 표.','`apps/commerce-core/src/api/admin/pos/orders-list/**` 와 그 시험만.','M2-1219-BY · #706 · head <sha> · 일부 결제 partially_captured · CI',
['draft 가 아닌 일반 주문에서 결제 묶음 합이 총액보다 작은 경우','환불이 섞인 일부 결제'],
branch='기존 가지 `M2-1219-BX`(PR #706)에 커밋을 더한다 · 새 PR 금지')
rv('R0-1219-DC','storeport','상담봇',707,'M3-1219-BO','404b15ee','M3-1219-BO',AI+' · CareAgent L4 · storeport PR **#707** **첫 판정**',
'"늦은 답 봇이 사람이 답한 뒤에도 끼어듦 · 거절이 가게 질문도 막음 · 한도 넘어도 계속 · 진짜 AI 호출"','`apps/careagent-brain/**`','#707 늦으면 봇 · 거절 · 한도 리뷰','손님에게 켜기 전 단계지만 돈(한도)과 닿는다.',
'1. 사람이 먼저 답하면 봇이 안 끼는지 · 시간 경계.\n2. 거절 문장과 가게 질문 경계 예시 10개.\n3. 한도 넘으면 멈추는지(#703 지출 기억과 같은 장부인지).\n'+RT,'CareAgent 답 흐름.')
rv('M3-1219-BP','relay','설계심',403,'M0-1219-BX','8c1c012c5e8c9000ab0f3a3e94c68834e4484618','M0-1219-BX',K+' · relay PR **#403** **첫 판정**',
'"열쇠가 텔레그램으로 들어감 · 허용 밖 사람이 켬 · 앱 이름에 셸 문자 · 켜는 중 허브 정리에 죽음"','`scripts/ds.sh` · `scripts/ds-core.mjs` · `scripts/cmds/**`','#403 텔레그램 앱 켜기 리뷰','Kyu 가 폰으로 Wing 을 켜는 길이다.',
'1. `ds wing on` · `ds care key`(거절) · 허용 밖 · `ds wing; rm` 을 가짜로 돌려 본다.\n2. `ds on` 켜진 채 `ds wing on`.\n'+RT,'설계심 켜기.')
rv('M0-1219-BY','storeport','상담봇',708,'M1-1219-BZ','5c092ad1','M1-1219-BZ',AI+' · Wing 안 AI 한국어 쉬운 질문 · storeport PR **#708** **첫 판정**',
'"한국어가 여전히 매장 확인 · 영어/인니어가 깨짐 · 진짜 AI 호출"','`apps/careagent-brain/**` · `apps/wing/**` 대화 부분','#708 한국어 쉬운 질문 리뷰','Kyu 가 Wing 에서 AI 와 대화할 때 첫 인상이다.',
'1. 한국어 · 영어 · 인니어 쉬운 질문 각 5개(영업시간 · 픽업 · 가격 · 재료 · 인사).\n'+RT,'Wing 안 대화.')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'머지 fork #372 · 발부 M2-1219-BY(#706 고침) · R0-1219-DC(#707) · M3-1219-BP(relay #403) · M0-1219-BY(#708)','응 자동작업을 쭉 진행해줘')

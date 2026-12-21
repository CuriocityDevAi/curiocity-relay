exec(open('/home/claude/oke/lib.py').read())
import subprocess
NV='\n- 🔴 `--no-verify` 금지.'
D='storeport `docs/plans/careagent-design-20261220.md` (**찾기로 그 절만**)'
mk('M3-1219-BO','storeport','상담봇',AI+' · 상담봇 일감 **L4**','웹 창구 · 스위치 · 시험해 보기 화면.',D+'의 "관련 없는 질문과 길어지는 대화" · "\\"사람 먼저\\"에서 시간이 지났을 때" · L4 줄 · W1 의 하루 한도 · 마무리 문장 칸(#691)',
'상담봇 사다리 3 — 늦으면 똑똑한 봇 · 관련 없는 질문 · 길이와 하루 한도(가짜 AI)','"사람 먼저" 질문에 매니저가 정한 시간 안에 답이 없으면 똑똑한 봇이 답하고, 가게와 상관없는 질문은 정중히 거절하고, 너무 길거나 많은 대화는 멈춘다.',
'1. 설계서 표 그대로: 늦으면 똑똑한 봇("봇이 먼저 답함" 으로 매니저 목록에 남음 · [내가 직접 맡기]면 안 나섬) · 관련 없는 질문 = 거절 한 줄 · 매니저에게 안 감(설정: 거절하고 끝 / 매니저에게도) · 못 답한 글 목록에 따로 묶음 · 대화 한도 · 하루 한도는 한 번만 말함.\n2. 한도 숫자는 지어내지 않는다 — 설정이 비면 그 동작을 켜지 않는다.\n3. 판 5 판정 0 바뀜.'+NV,
'- PR 본문: 동작 표 · 선택 3줄.','`apps/careagent-brain/src/handoff/remind/**` · `src/limits/**` · `src/brain.ts` 의 그 줄 · 그 시험.','M3-1219-BO · storeport #<번호> · head <sha> · 늦으면 봇 · 거절 · 한도 · 판 5 다름 0 · CI',
['[내가 직접 맡기] 뒤 시간이 지나도 봇이 안 나서는지','하루 한도에 닿아도 "사람 바꿔 주세요" · 사람만 질문은 매니저에게 가는지','서버를 껐다 켜도 기다리던 시간이 이어지는지'],branch='새 가지 `M3-1219-BO` 를 storeport main 에서 · PR 하나')
mk('M1-1219-BZ','storeport','상담봇','M1-1219-BY nit · M3-1219-BN: **한국어로 물으면 전부 사람에게** — 시험 앱 설정에 한국어 말이 없음','두뇌 코드 · 진짜 AI.','`m1/M1-1219-BY-report.md` · 시험 앱 설정(시험해 보기 · 웹 창구가 같이 쓰는 것)',
'상담봇 시험 앱 — 한국어 쉬운 질문도 알아듣게','Kyu 가 한국어로 물어보면 가짜 AI 가 다 사람에게 넘겨 모양을 볼 수 없다. 시험 앱의 말 목록에 한국어를 더한다(설정 · 지식만).',
'1. 값 · 영업시간 · 위치 · 메뉴의 한국어 말과 답 틀을 시험 앱 설정에.\n2. 잠긴 네 종류 한국어는 이미 두뇌가 막는지 시험으로 확인.\n3. 인니어 · 영어 결과는 그대로.'+NV,'- PR 본문: 한국어 예시 다섯.','시험 앱 설정 파일 · 그 시험.','M1-1219-BZ · storeport #<번호> · head <sha> · 한국어 쉬운 질문 답 · 잠긴 것 사람 · CI',['반말 · 존댓말 · 띄어쓰기 없음'],branch='새 가지 `M1-1219-BZ` 를 storeport main 에서 · PR 하나')
mk('M0-1219-BV','agilo-medusa-pos-fork','POS','M2-1219-BW nit 1 · 2(fork #371)','결제 · 주문 만들기.','`m2/M2-1219-BW-report.md`',
'POS — 픽업 날짜를 "5 Dec" 꼴로 · 결제된 픽업 주문은 "Awaiting pickup"','"12/05" 를 직원이 5월 12일로 읽을 수 있다. 결제된 Wing 픽업 주문이 "Pending" 으로 보인다.',
'1. 픽업 칩 날짜를 "5 Dec 13:00–15:00" 꼴로(인니어 화면이면 "5 Des").\n2. `lib/order-status-label.ts` 가 픽업을 알게 — 결제됨 + 픽업 = "Awaiting pickup".\n3. 다른 주문은 그대로 · `npm run check:pr` 초록 요약을 PR 본문에.'+NV,'- PR 본문 앞뒤 사진.','`components/orders/OrderTypeChip.tsx` · `lib/order-status-label.ts` · 그 시험.','M0-1219-BV · fork #<번호> · head <sha> · 날짜 꼴 · 상태 칩 · CI',branch='POS fork 에 새 가지 `M0-1219-BV`(master 최신에서) · PR 하나')
s=open('queue/m0/M0-1219-BV.md').read().replace('리포 **storeport**','리포 **agilo-medusa-pos-fork**',1); open('queue/m0/M0-1219-BV.md','w').write(s)
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'발부 M3-1219-BO(L4) · M1-1219-BZ(한국어 쉬운 질문) · M0-1219-BV(POS 날짜 꼴 · 상태 칩)','그 안에서 ai 와 대화도 해보고싶어.')
hand([(r'^- M0: .*$','- M0: **BV(POS 날짜 꼴 · Awaiting pickup · fork)**'),(r'^- M1: .*$','- M1: **BZ(시험 앱 한국어 쉬운 질문)**'),(r'^- M3: .*$','- M3: **BO(L4 늦으면 봇 · 관련 없는 질문 · 한도)**'),(r'M0-1219-BV · M1-1219-BZ · M2-1219-BY · M3-1219-BO','M0-1219-BW · M1-1219-CA · M2-1219-BY · M3-1219-BP')])

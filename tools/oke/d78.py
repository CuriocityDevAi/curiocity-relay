exec(open('/home/claude/oke/lib.py').read())
import subprocess
D='storeport `docs/plans/careagent-design-20261220.md` (**찾기로 그 절만**)'
mk('M3-1219-BE','storeport','상담봇',AI+' · 상담봇 일감 **L3**','약속 묶음(W1 이 고치는 중 · M0-1219-BJ)은 읽기만 · `src/serve-admin.ts` · 늦으면 답하기 · 관련 없는 질문 · 길이 한도(L4).',
D+'의 "숫자는 코드가 넣는다" · "같은 지식, 그리고 일반 상식" · 네 L2 · `r0/R0-1219-CC-report.md` nit 1',
'상담봇 답 사다리 두뇌 2 — AI 가 쓴 글에 값을 코드가 넣고, 지어낸 숫자와 날짜를 막기','AI 가 글을 쓰되 값 · 시간 · 주소는 코드가 가게 자료에서 넣는다. AI 가 숫자나 날짜를 지어내면 손님에게 가지 않는다. 진짜 AI 를 잇기 전 마지막 안전문이다.',
'1. 손님 답 글의 빈칸(값 · 매장 · 시간 · 날짜)을 코드가 채운다. 자료에 없는 빈칸이면 그 글은 버리고 다음 단으로.\n2. AI 가 직접 쓴 숫자 · 날짜 말("besok" · "tomorrow" · "내일" · 글로 쓴 수)은 막는다. 한 번 막히면 다음 단으로 올라가고 까닭을 남긴다.\n3. 일반 상식으로 답할 때는 설계서의 "일반적으로는" 말을 붙이고, 가게 사실처럼 보이는 말은 막는다. 끄면 아예 안 쓴다.\n4. 환불을 뜻하는 말 5개(`kembaliin uang` 등 · R0-1219-CC nit 1)를 두뇌의 낱말 목록에 더해 어느 설정에서도 사람에게 가게.\n5. 판 5 설정의 판정은 한 건도 안 바뀐다(4번의 글은 빼고).',
'- PR 본문: 막는 것의 표(막힌 예 · 지나간 예) · 선택 3줄.','`apps/careagent-brain/src/gates/out-gate.ts` · `src/answer.ts` · 낱말 목록 한 곳 · 그 시험.',
'M3-1219-BE · storeport #<번호> · head <sha> · 지어낸 숫자 막음 N/N · 정상 글 잘못 막음 0/N · 환불 말 5/5 · CI',
['정상 글(주문 번호 · 상품 이름에 든 숫자 · "1 kotak" · "24 jam")을 잘못 막지 않는지 — 잘못 막으면 봇이 쓸모없다','세 언어의 글로 쓴 수("dua ratus ribu" · "두 시" · "half past three")','빈칸이 다른 상품의 값으로 채워지는 길이 있는지','손님이 글에 빈칸 모양을 적어 넣었을 때 값이 새지 않는지','막힌 글이 로그 말고 손님 쪽으로 한 글자도 안 가는지'],
branch='가지 `M3-1219-BE` 를 **네 `M3-1219-BD`(L2)의 최신 head 에서** 딴다(L2 가 main 에 들어갔으면 main 에서) · PR 하나')
rv('M1-1219-BI','relay','워크플로',392,'R0-1219-BY','08c665acd7d1e1e8d50f9bf94653bf029e65ecbd','R0-1219-CD','M2-1219-BI 의 **blocker 1** · **R0-1219-CD 가 고침** relay PR **#392** **재판정(좁게)**',
'"러너에 든 사람 이름이 공개되는 자료에 남음 · iMac 을 못 알아봄 · CI 빨강"','`scripts/tower.mjs` · `scripts/watch/ci-runners.mjs`','tower 이름 떼기 재확인 — 공개 자료에 사람 이름이 없나','한 번 되돌아온 것이라 그 하나만 본다.',
'1. `collectData()` 결과와 `state.json` 에서 러너의 사람 이름 0건. 다른 길(내보내기 · 경보 글)도.\n2. 10분 안에. 새 흠은 nit 로만.\n'+five5,'없음.')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip(); H=T[11:16]
plan(T,None,'발부 M3-1219-BE(L3) · M1-1219-BI(relay #392 재확인)','그 안에서 ai 와 대화도 해보고싶어.')
hand([(r'^허브\(진행 → 큐\) · .*$',f'허브(진행 → 큐) · {H} WIB:'),
(r'^- M1: .*$','- M1: BG(작은 구멍 모음 · #676 을 품음) → **BH(L5)** → BI(relay #392 좁은 재확인) / #683 · #687 CI 초록 — R0-1219-CF 판정 뒤 머지'),
(r'^- M2: .*$','- M2: **BJ(넓은 화면 가 · storeport #688 · main 과 부딪힘)** → **BK(넓은 화면 나)** → BL(relay #395 리뷰)'),
(r'^- M3: .*$','- M3: **BD(L2)** → **BE(L3 · 환불 말 5개도)**'),
(r'^- R0: .*$','- R0: **CE(storeport #685 리뷰)** → **CF(storeport #687 · #683 · relay #390 좁게)** → CG(relay #394 리뷰)'),
(r'M1-1219-BI · M2-1219-BM · M3-1219-BE','M1-1219-BJ · M2-1219-BM · M3-1219-BF')])

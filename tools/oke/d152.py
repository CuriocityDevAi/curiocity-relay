exec(open('/home/claude/oke/lib.py').read())
import subprocess,json
L='🔴 **Kyu 12-21 22:02 JST "응 권장안으로 진행해줘."** — 로그인 계획서 #715 Kyu 결정 4개 = 권장안: ① 가입 전 비회원 주문 = 확인된 번호 주문은 자동 · 손으로 적은 번호 주문은 "내 주문 맞나요?" 누른 것만 ② 같은 번호를 새 계정이 다시 확인 = 번호는 새 계정 · 옛 주문 · 포인트는 옛 계정 ③ 비로그인 주문 포인트 = 계정 주인이 "내 주문" 누를 때 ④ 이메일 발송 서비스 = 로그인 열기 전에 붙임(서비스 · 비용은 그때 Kyu 확인)'
mk('M2-1219-CJ','storeport','Wing',L+' · 요구 R094','계획서 #715(가지 `M2-1219-CC` · docs-only · CI 초록).','PR #715 `docs/plans/wing-login-20261221.md` "Kyu가 정할 것"',
'#715 로그인 계획서에 Kyu 결정 반영','Kyu 가 네 가지를 권장안으로 정했다. 계획서를 확정본으로 바꿔 머지하고, 바로 일감을 시작할 수 있게.',
'1. "Kyu가 정할 것" → "Kyu 결정(12-21 22:02 JST)" 으로 바꾸고 위 네 줄을 그대로.\n2. 계획서의 "기존 문서와 부딪히는 줄"에 적은 고칠 문구를 실제 문서에 반영(wing-careagent-plan.md §10 Q1 · 60줄 등) — 문서만.\n3. 일감 표 맨 위에 다음 순서(L2 부터 · L1 은 #718 머지됨).\n- 🔴 docs-only · `docs(spec):` · 10분에 push.',
'- PR 본문 맨 위: 결정 반영 완료.','`docs/plans/wing-login-20261221.md` · `docs/plans/wing-careagent-plan.md`(부딪히는 줄만).','M2-1219-CJ · #715 · head <sha> · 결정 4개 반영 · 부딪힌 줄 n개 고침',
['다른 문서에도 "로그인 없음"이 남아 있는지 grep'],branch='기존 가지 `M2-1219-CC`(PR #715)에 커밋을 더한다 · 새 PR 금지')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'큐 M2-1219-CJ(로그인 계획서 결정 반영) · 요구 R101(상담봇 주문 요약 → 장바구니 미리 담긴 링크)','응 권장안으로 진행해줘.')
hand([(r'^- M2: .*$','- M2: CI(채팅 입력창) → 큐 **CJ(#715 로그인 결정 반영 · Kyu 22:02 권장안 승인)**'),(r'M2-1219-CJ\b','M2-1219-CK')])
Ls=open('ledger/reqs.jsonl').read().splitlines();b=json.loads(Ls[-1])
r=dict(b);r.update({"id":"R101","cat":"상담봇","title":"상담봇이 손님 요청을 요약 확인 → WhatsApp 번호 로그인 → Wing 장바구니에 미리 담아 결제만","asked_at":"2026-12-21T20:02:00+07:00","last_asked_at":"2026-12-21T20:02:00+07:00","source":"chat 12-21 22:02 JST","priority":"P1","prompt_ids":[],"text_versions":[{"at":"2026-12-21T20:02:00+07:00","text":"상담봇이, 고객이 원하는것을 정리해서 고객님이 \"~를 요청하시는거죠? \" 라고 고객에게 보여주고 고객이 동의를 하면, \"와츠앱 전화 번호로 로그인할까요? \" \"고객님이 요청하신 내용으로 주문내역을 만들어드릴까요?\" 이런 팝업이 뜨면서, 이미 고객이 원하는 것들을 다 wing 의 cart 에다가 담아두고 , 나머지를 처리해서, 고객은 요청 제품 상세를 확인하고, 틀렸으면 수정하고 결제버튼만 누르면되도록"}]})
Ls.append(json.dumps(r,ensure_ascii=False));open('ledger/reqs.jsonl','w').write('\n'.join(Ls)+'\n')

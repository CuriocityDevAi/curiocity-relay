exec(open('/home/claude/oke/lib.py').read())
import subprocess
mk('M1-1219-CF','storeport','상담봇',AI+' · #712(T1) M3-1219-BU APPROVE · **#711(Q1) 머지 뒤 main 과 충돌**','T1 시험 묶음(리뷰 승인됨).','PR #712 · main 의 #711(Q1 품질 서버 · 새 migration)',
'#712 main 맞춤(충돌 풀기)','승인된 T1 이 #711 과 부딪혀 머지가 안 된다. 충돌만 풀어 머지할 수 있게.',
'1. 가지 `M1-1219-CC` 에 origin/main 머지. 충돌은 양쪽 동작을 다 살린다(migration 번호가 겹치면 #712 쪽 번호를 다음 번호로).\n2. 시험 · typecheck 초록.\n3. PR 본문에 무엇이 부딪혔고 어떻게 풀었는지 3줄.\n- 🔴 동작 바꾸지 않는다 · 15분에 push · `--no-verify` 금지.',
'- PR 본문 3줄.','충돌 파일만.','M1-1219-CF · #712 · head <sha> · 충돌 n개 · CI',
['#711 과 #712 가 같은 장부 표를 만들 때'],
branch='기존 가지 `M1-1219-CC`(PR #712)에 머지 커밋 · 새 PR 금지')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'머지 #708 · #711 · 발부(큐) M1-1219-CF(#712 충돌)','계속 작업 진행해줘.')
hand([(r'^- M1: .*$','- M1: CE(MENU→상품 · 언어) → 큐 **CF(#712 main 충돌 풀기)**'),(r'M1-1219-CF · M2','M1-1219-CG · M2')])

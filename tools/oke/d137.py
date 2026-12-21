exec(open('/home/claude/oke/lib.py').read())
import subprocess
mk('R0-1219-DO','relay','설계심','🔴 Kyu 12-21 13:14 JST 지적 "허브가 m1 하나만 돌고 있는데" 이후 노는 허브 최소화 · 오늘 **60분 시간 초과 6건**(M1-1219-CB · M0-1219-CA · M1-1219-CE · M3-1219-BV · M1-1219-CF · M3-1219-BW)','허브 러너 60분 상한 · 프롬프트 "15분 push".','Air `~/.hub-runner/<허브>/<ID>.log` 6개 · relay `status/pipeline/<ID>.jsonl` · 해당 PR 커밋 시각',
'왜 60분을 넘기나 — 진단만','허브가 일을 다 못 끝내고 멈추면 같은 일을 다시 줘야 해서 시간과 토큰이 두 배로 든다. 어디서 시간을 쓰는지 숫자로 본다.',
'1. 6건 각각: 시작 → 첫 커밋 → push(pre-push 시험 걸린 시간) → PR → 멈춤 시각. 시간이 가장 많이 간 구간.\n2. 공통 원인 후보: pre-push 전체 시험 시간 · 재기/조사부터 하는 습관 · 시험용 Postgres 공유 메모리 오류(M2-1219-CC 리포트에 있음) · 맥 부하.\n3. 결론 표: 원인 · 근거(로그 줄) · 고칠 방법 · 크기. 고치지 않는다.\n- 🔴 로그에 비밀값이 있으면 리포트에 옮기지 않는다 · 25분 안에.',
'- 리포트에 결론 표.','읽기만.','R0-1219-DO · 시간 초과 6건 진단 · 원인 1위 <무엇>',
['pre-push 가 같은 시험을 여러 번 돌리는지'],branch='가지 없음 · 진단만 · relay 리포트')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'발부 R0-1219-DO(시간 초과 6건 진단)','허브가 m1 하나만 돌고 있는데')
hand([(r'^- R0: .*$','- R0: DN #712 APPROVE → **DO(시간 초과 6건 진단)**'),(r'R0-1219-DO$','R0-1219-DP')])

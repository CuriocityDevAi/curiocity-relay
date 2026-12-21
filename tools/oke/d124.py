exec(open('/home/claude/oke/lib.py').read())
import subprocess
x=open('queue/m0/M0-1219-CA.md').read()
mk('M0-1219-CB','storeport','상담봇',AI+' · M0-1219-CA **60분 시간 초과로 멈춤**(가지 · push 없음) — L6 를 반으로 나눠 다시 · 이번은 **계산만**','흐름 그림 화면(main 에 있음 · 봇과 사람 두 길).','storeport `docs/plans/careagent-design-20261220.md` "### 흐름 그림"(103줄~) · 표 914줄 9번 · 512줄 설정 표 · `queue/m0/M0-1219-CA.md`(같은 요구)',
'L6-1 흐름 그림 계산(설정 → 세 칸 길)','지난번에 화면까지 한 번에 하다 60분을 넘겼다. 이번은 계산만 — 화면은 다음 일감.',
'1. 설정을 받아 빠른 봇 → 똑똑한 봇 → 사람 세 칸과 화살표("올라감" · "늦으면 N분")를 돌려주는 순수 함수 하나 + 시험.\n2. 화면은 건드리지 않는다(다음 일감 L6-2).\n3. 🔴 **15분에 첫 push · 20분에 PR**(초안이어도). 다 못 해도 된 만큼 push 하고 리포트.\n- 🔴 `--no-verify` 금지.',
'- PR 본문에 설정 예 3개 → 결과 표.','`apps/careagent-admin/**` 의 흐름 그림 계산 파일(새로) · 그 시험. **화면 파일 · `careagent-brain/**` · `careagent-contracts` 는 건드리지 않는다.**','M0-1219-CB · storeport #<번호> · head <sha> · 세 칸 계산 · 시험 · CI',
['똑똑한 봇 꺼짐','늦으면 시간이 비었을 때'],
branch='새 가지 `M0-1219-CB` 를 storeport main 에서 · PR 하나')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'머지 relay #404(tower 오늘 완료) · 발부 M0-1219-CB(L6 계산만 · CA 60분 초과)','계속 작업 진행해줘.')
hand([(r'^- M0: .*$','- M0: CA 60분 초과(push 없음 · 오늘 두 번째 시간 초과: M1-1219-CB 도) → **CB(L6 계산만 · 15분 push)**'),(r'\*\*#403\(텔레그램 ds wing on\)\*\*','**#403(텔레그램 ds wing on)** · **#404(tower 오늘 완료)**'),(r'M0-1219-CB · M1','M0-1219-CC · M1')])

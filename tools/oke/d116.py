exec(open('/home/claude/oke/lib.py').read())
import subprocess
rv('R0-1219-DD','storeport','상담봇',707,'M3-1219-BO','f8e831abeb46e369d1538b2c465583f657117f03','M3-1219-BQ',AI+' · R0-1219-DC blocker 2 고침 · storeport PR **#707** **재판정**',
'"두 구멍이 그대로 · 고치며 정각 1통 · 1ms 전 0통이 바뀜 · 분당 한도 · 한 달 예산 경로가 바뀜"','`apps/careagent-brain/**`','#707 재리뷰','지난 판정(R0-1219-DC)에서 내가 재현한 두 구멍만 다시 본다.',
'1. 지난 재현 두 개를 그대로 다시 돌린다.\n2. M3 가 "같은 틈이 하나 더" 막았다는 곳도 본다.\n'+RT,'CareAgent 답 흐름.')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'머지 #703(한 달 쓴 돈 기억) · 발부 R0-1219-DD(#707 재리뷰)','응 자동작업을 쭉 진행해줘')
hand([(r'^- R0: .*$','- R0: **DD(#707 재리뷰)**'),(r'^- M3: .*$','- M3: BQ #707 고침 착지 → 쉼'),(r'M3-1219-BR · R0-1219-DD','M3-1219-BR · R0-1219-DE')])

exec(open('/home/claude/oke/lib.py').read())
import subprocess
mk('M0-1219-CZ','storeport','CI','🔴 **Kyu 12-22 00:58 JST "맥북 프로를 잘 활용해 ci 말야 … 메모리가 남을거야"** · M0-1219-CQ 로 HEAVY_FALLBACK_MBP on','오케 실측 12-22 07:20 JST: heavy-mac-pos 진행 1개(iMac · 21:29Z 시작) · 대기 3개(#746 #747 #748) — 맥북 무거운 실행기가 놀고 있는데 대기 셋이 iMac 줄에 묶임.','`m0/M0-1219-CQ-report.md` · `.github/scripts/route-heavy.sh` · 대기 중 실행 3개의 route 로그',
'맥북 무거운 실행기가 놀 때 대기 일이 iMac 에 묶이는 원인 · 다시 줄 세우기','승인된 PR 3개가 iMac 한 대만 기다린다. 맥북이 비어 있는데도.',
'1. 대기 3개 실행의 route 로그에서 왜 iMac 이 골라졌는지(그때 맥북이 바빴는지 · 스위치를 못 읽었는지).\n2. 아직 시작 안 한(queued) heavy-mac-pos 를 가진 PR 실행만 하나씩 취소 → 다시 실행 → 맥북이 받는지 확인 후 다음(시작된 것 · main 실행은 건드리지 않음).\n3. 원인이 route 판단(줄 세울 때만 고르고 나중에 안 바꿈)이면 고칠 방법을 리포트에 제안만(이번에 코드 수정 0).\n- 🔴 클라우드 한도 · 머지 규칙 바꾸지 않음 · 진행 중 실행 취소 0.',
'- 리포트에 전/후 실행기별 진행 · 대기.','코드 없음 · 실행 취소/재실행만','M0-1219-CZ · 맥북으로 다시 줄 세운 PR 수 · 원인 한 줄',['맥북이 받는지 jobs API runner_name 으로'])
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'heavy 대기 3개가 iMac 에 묶임(맥북 놂) → M0-1219-CZ 다시 줄 세우기','맥북 프로를 잘 활용해')
hand([(r'^- M0: .*$','- M0: **CZ(맥북 놀 때 iMac 묶임 · 다시 줄 세우기)**'),(r'M0-1219-CZ','M0-1219-DA')])

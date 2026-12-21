exec(open('/home/claude/oke/lib.py').read())
import subprocess
rv('R0-1219-DP','storeport','CI',719,'M2-1219-CF','6b974579866a4762d8856c02d204340d3e45a281','M2-1219-CF','🔴 R0-1219-DO 진단 원인 1위(시간 초과 7건 · 허브 시간 68% 가 push) · storeport PR **#719** **첫 판정** · 🔴 최우선',
'"시험 0개로 초록(워크트리 함정) · 기대는 패키지를 안 돌림 · 고르기 실패 때 전체로 안 감"','`.husky/pre-push` · 고르기 스크립트','#719 pre-push 리뷰','모든 허브의 속도가 이 PR 에 걸려 있다. 15분 안에.',
'1. 허브 워크트리에서 직접: wing 만 바꾼 가지 · brain 만 · contracts(여럿이 기댐) · 문서만 — 각각 무슨 시험이 도는지.\n2. 고르기 실패 때 전체로 가는지.\n'+RT,'CI.')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'발부 R0-1219-DP(#719 pre-push 리뷰 · 최우선)','허브가 m1 하나만 돌고 있는데')
hand([(r'^- R0: .*$','- R0: **DP(#719 pre-push 리뷰 · 최우선)**'),(r'^- M0: .*$','- M0: CF(L6-2) 60분 초과 → #719 머지 뒤 다시'),(r'R0-1219-DP$','R0-1219-DQ')])

exec(open('/home/claude/oke/lib.py').read())
import subprocess
mk('M2-1219-DD','curiocity-relay','Wing','🔴 **Kyu 12-21 23:57 JST "how big is the size?" 에 답 못 함** · R0-1219-EP relay #410 CHANGES (blocker 1: 크기 넣기가 실패하면 설계심이 통째로 안 뜸)','없음','relay PR #410 의 R0-1219-EP 리뷰 코멘트(고칠 줄이 적혀 있음) · r0/R0-1219-EP-report.md',
'#410 고침 — 크기 넣기 실패해도 설계심은 뜨게','R0 리뷰에서, 크기 값 넣는 단계가 실패하면 Wing 설계심 전체가 안 뜨는 문제가 나왔다. 리뷰에 적힌 한 줄로 고친다.',
'1. #410 가지(M2-1219-DC)에서 blocker 를 리뷰에 적힌 줄대로 고친다 · 실패해도 부트가 계속되는지 시험 또는 실행 로그.\n2. nit 는 한 줄짜리만.\n3. sim-unit · wing-ask 초록.\n- 🔴 같은 가지 같은 PR · Air 설계심 켜고 끄지 않는다 · 10분에 push.',
'- PR 코멘트에 고친 줄.','#410 에서 이미 건드린 파일만','M2-1219-DD · relay #410 · blocker 고침',['sizes 단계 실패 시 Wing 이 뜨는지'])
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'R0-1219-EP relay #410 CHANGES(크기 넣기 실패 시 설계심 안 뜸) → M2-1219-DD 고침','A안으로 하자')
hand([(r'^- M2: .*$','- M2: **DD(#410 blocker 고침)**'),(r'M2-1219-DD','M2-1219-DE')])

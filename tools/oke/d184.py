exec(open('/home/claude/oke/lib.py').read())
import subprocess
mk('M0-1219-CX','storeport','로그인','🔴 **Kyu 12-21 15:08 JST "전화번호를 로그인 아이디로 쓰는 … (이 부분은 아주 중요해서 확인하는거야)"** · 15:11 "번호는 확인된 것만 계정에 잇기" · 계획서 #715 표 L7 · storeport PR #744 · R0-1219-EF CHANGES blocker 2','#744 리뷰가 막은 두 곳을 고친다.','PR #744 리뷰 코멘트 · `r0/R0-1219-EF-report.md` (자세한 내용은 PR 에)',
'#744 L7 blocker 2 고침','리뷰가 두 군데를 되돌렸다. 고칠 곳과 방법은 PR 리뷰에 있다.',
'1. PR #744 리뷰의 blocker 2개를 리뷰 문구대로 · 리뷰 재현을 시험으로.\n2. origin/main 이 앞서 있으면 merge(force 금지).\n- 🔴 기존 가지 `M0-1219-CV`(PR #744)에 커밋 · 새 PR 금지 · 10분에 push · `--no-verify` 금지 · 공개 relay 리포트에는 약점의 자세한 설명을 쓰지 말고 "PR 참조"로만.',
'- PR 본문에 blocker 마다 고친 곳.','#744 가 건드린 파일과 그 시험','M0-1219-CX · #744 · head <sha> · blocker 2 고침 · CI',['리뷰 재현 그대로'])
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'#744 L7 CHANGES(R0-EF blocker 2) → 쌓음 M0-1219-CX · #745 L9 dirty(#743 머지 뒤 · M1 착지 뒤 합침)','계속 자동작업을 진행해줘')
hand([(r'^- M0: .*$','- M0: CW(L12) → 큐 **CX(#744 blocker 2)**'),(r'^- R0: .*$','- R0: EF #744 CHANGES · 비었음'),(r'M0-1219-CX · M1-1219-CW','M0-1219-CY · M1-1219-CW')])

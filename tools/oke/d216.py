exec(open('/home/claude/oke/lib.py').read())
import subprocess
mk('M1-1219-DC','storeport','Wing','🔴 **Kyu 12-24 16:17 JST "불러와지면서부터는 새로운 레이어로 기존 wing화면에 영향을 주지 않는 두번째 레이어처럼 동작"** · R0-1219-EU #759 CHANGES (blocker 1: 두 줄 넘는 질문 뒤 ✕ 로 닫으면 뒤 화면이 24~72px 당겨짐 · 폰은 34자부터 두 줄)','없음','storeport PR #759 의 R0-1219-EU 리뷰 코멘트(고칠 `ask.tsx` 줄이 적혀 있음) · r0/R0-1219-EU-report.md',
'#759 고침 — 여러 줄 질문 뒤 닫아도 뒤 화면 그대로','R0 리뷰에서, 두 줄 넘는 질문을 보낸 뒤 닫으면 빈 자리가 한 줄로 줄며 뒤 화면이 당겨지는 문제가 나왔다. Kyu 원칙(뒤 화면 한 픽셀도 안 움직임)에 어긋나 고친다.',
'1. #759 가지(M1-1219-DB)에서 리뷰에 적힌 대로 고친다(닫을 때 질문 칸이 빈 자리 높이를 지키고, 줄어드는 것은 손님이 다시 칸을 쓸 때만이거나 높이 고정).\n2. 위치 불변 시험에 두 줄 · 네 줄 질문 → ✕ 경우 추가(390 · 1280).\n3. nit 는 한 줄짜리만.\n- 🔴 같은 가지 같은 PR · 10분에 push.',
'- PR 코멘트에 고친 줄 · 새 시험 이름.','#759 에서 이미 건드린 ask 파일 · 그 e2e','M1-1219-DC · storeport #759 · blocker 고침',['되돌리기(5초 안)로 돌아올 때도 위치 그대로인지'])
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'R0-1219-EU #759 CHANGES(여러 줄 질문 뒤 ✕ 로 뒤 화면 당겨짐) → M1-1219-DC 고침','진행')
hand([(r'^- M1: .*$','- M1: **DC(#759 blocker 고침)**'),(r'M1-1219-DC','M1-1219-DD')])

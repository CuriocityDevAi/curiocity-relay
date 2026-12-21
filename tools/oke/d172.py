exec(open('/home/claude/oke/lib.py').read())
import subprocess
mk('M2-1219-CP','storeport','Wing','🔴 **Kyu 12-20 23:53 JST "나는 wing 을 바뀐 디자인으로 빨리 써보고 싶고, 그 안에서 ai 와 대화도 해보고싶어."** · C2-2 · storeport PR #729(R0-1219-DY APPROVE · fecde867 기준) · main 빨강은 #736 으로 풀림(머지됨) · #735 대화창도 머지됨','M2-1219-CO 의 로컬 합침 커밋(01939647)을 올린다.','`m2/M2-1219-CO-report.md`',
'#729 main 합침 올리기','상담봇 링크로 Wing 이 열리는 화면이 리뷰는 통과했지만, main 과 합친 커밋이 push 가 막혀 아직 안 올라갔다.',
'1. 워크트리 M2-1219-CK(가지 `M2-1219-CK`)에서 origin/main 을 다시 merge(#735 대화창 · #736 이 새로 들어옴) · 부딪히면 main 쪽(대화창) 동작을 살리고 링크 받기만 얹는다.\n2. Wing 시험 · `pnpm check:pr` 초록 → push(force 금지).\n3. PR #729 본문 첫 줄 "#726 머지 뒤" 지우기(이미 지웠으면 그대로).\n- `--no-verify` 금지 · 새 PR 금지.',
'- PR 본문에 합칠 때 부딪힌 파일과 고른 쪽.','#729 가 건드린 파일만','M2-1219-CP · #729 · head <sha> · main 합침 push · CI',['링크로 Wing 열고 새 대화창이 같이 뜨는지'])
mk('M1-1219-CS','storeport','로그인','🔴 **Kyu 12-21 15:08 JST "전화번호를 로그인 아이디로 쓰는 … (이 부분은 아주 중요해서 확인하는거야)"** · 22:02 결정 ② · 계획서 #715 표 L4 · L3(#733) 머지됨 · main 빨강 풀림(#736)','M1-1219-CR 의 로컬 L4(0d20f782 · 가지 M1-1219-CR)를 올린다.','`m1/M1-1219-CR-report.md`',
'로그인 L4 올리기 (PR 열기)','확인된 번호를 계정에 잇는 L4 를 다 만들어 두었는데 main 이 빨강이라 못 올렸다.',
'1. 가지 `M1-1219-CR` 을 origin/main 위로(merge 또는 rebase · force push 금지 — 원격에 아직 없으면 rebase 가능).\n2. `pnpm check:pr` 초록 → push → PR(base main · 본문에 4-5 경우 표 · M1-1219-CR 리포트의 확인 항목).\n- `--no-verify` 금지.',
'- PR 본문 그대로.','M1-1219-CR 이 건드린 파일만','M1-1219-CS · storeport #<번호> · head <sha> · L4 PR · CI',['리포트의 확인 항목 다시 한 번'])
mk('M0-1219-CR','storeport','상담봇','🔴 **Kyu 12-21 21:23 JST "이정도의 말을 못알아듣는 수준이면 안되거든. 즉 수준을 높여야겠어"** · 23:57 폰 실기(EN 화면 hi → 인니어 · "I want to use English to chat" → 사람에게 넘김) · R098 · R102 · main 빨강 풀림(#736)','M1-1219-CO 가 만든 봇 언어 고침(워크트리 `~/projects/storeport-wts/M1-1219-CO` · 커밋 3 · 가지 M1-1219-CO)을 올린다. M1 은 L4 중이라 M0 가 맡는다.','`m1/M1-1219-CO-report.md` (PR 본문 · 확인 항목이 거기 있음)',
'봇 언어 고침 올리기 (PR 열기)','"hi" 는 화면 언어로, "영어로 하자"는 알아듣게 고친 것이 main 빨강 때문에 못 올라갔다.',
'1. 워크트리 `~/projects/storeport-wts/M1-1219-CO` 의 가지 `M1-1219-CO` 를 origin/main 위로 rebase(원격에 없음) · #735 대화창과 부딪히면 대화창 쪽을 살린다.\n2. `pnpm check:pr` 초록 → push → PR(리포트의 본문 · 전/후 대화 표).\n- 코드는 리포트에 적힌 커밋 그대로 · 새 기능 추가 금지 · `--no-verify` 금지.',
'- PR 본문 그대로.','M1-1219-CO 커밋이 건드린 파일만','M0-1219-CR · storeport #<번호> · head <sha> · 봇 언어 PR · CI',['화면 EN 에서 hi','in English please'])
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'머지 #736(main 빨강 고침) · #734(상담봇 시험 거르기) · #733(L3) · #735(대화창 B+A) · 발부 M2-1219-CP(#729 push) · M1-1219-CS(L4 PR) · M0-1219-CR(봇 언어 PR)','계속 자동작업을 진행해줘')
hand([(r'^- M0: .*$','- M0: **CR(봇 언어 PR · M1-CO 커밋)**'),(r'^- M1: .*$','- M1: **CS(L4 PR)**'),(r'^- M2: .*$','- M2: **CP(#729 main 합침 push)**'),(r'M0-1219-CR · M1-1219-CS · M2-1219-CP','M0-1219-CS · M1-1219-CT · M2-1219-CQ')])

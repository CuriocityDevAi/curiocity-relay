exec(open('/home/claude/oke/lib.py').read())
import subprocess
mk('M3-1219-BJ','storeport','상담봇','🔴 **#695(W2)가 L2+L3 의 옛 판을 품은 채 main 에 들어갔다**(W2 가지가 #694 의 옛 head 를 합쳤음) · M1-1219-BQ: #694 APPROVE 이나 main 과 7파일 add/add 충돌 · '+AI,'Wing 쪽 · 웹 창구(`src/web-chat/**`)는 main 그대로.',
'`m1/M1-1219-BQ-report.md` · `git diff origin/main origin/M3-1219-BE -- apps/careagent-brain`',
'상담봇 — main 에 들어간 옛 사다리를 #694 의 고친 판으로 맞추기','main 에는 지금 리뷰가 막았던 옛 사다리(환불 · 알레르기 글이 샐 수 있는 판)가 들어가 있다. 손님 길은 꺼져 있어 지금 새지는 않지만, 바로 고친 판으로 맞춘다.',
'1. #694 가지에 main 을 합치고 7파일 충돌을 **#694 쪽(고친 판)으로** 푼다. 웹 창구 파일은 main 그대로.\n2. `ladder.test.ts` 의 "봇이 답함 0"(59글 × 6) · "102 중 12" · 판 5 1,578건 다름 0 이 그대로인지.\n3. 합친 뒤 main 과의 차이가 상담봇 파일뿐인지(`git diff origin/main --stat`).\n4. 🔴 15분 안에 push. `--no-verify` 금지.',
'- PR 본문에 한 줄.','#694 의 상담봇 파일 · 충돌 7파일.','M3-1219-BJ · storeport #694 · head <sha> · main 과 차이 = 상담봇만 · 새는 글 0 · 12/102 · 판 5 다름 0 · CI',branch='네 가지 `M3-1219-BE`(PR #694)에 이어서')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip(); H=T[11:16]
plan(T,None,'발부 M3-1219-BJ(#694 에 main 합치기 — W2 가 옛 L2+L3 를 main 에 들임)','그 안에서 ai 와 대화도 해보고싶어.')
f='ledger/oke-decisions-20261220.md';s=open(f).read().rstrip('\n')
s+='\n| 12-21 07:27 JST | W2(#695)가 L2+L3 옛 판을 품고 main 에 들어감(리뷰 전 판 · 손님 길은 꺼짐) | **#694 를 main 에 맞춰 고친 판으로 덮는다**(되돌리기 대신 · 손님 길이 꺼져 있어 새지 않음) · 다음부터 쌓은 가지의 PR 은 밑 PR 이 머지된 뒤에만 머지 | 머지 차례 |\n'
open(f,'w').write(s)
hand([(r'^허브\(진행 → 큐\) · .*$',f'허브(진행 → 큐) · {H} WIB:'),(r'^- M3: .*$','- M3: **BJ(#694 에 main 합치기 · 고친 사다리로 덮기)** / BI = storeport #699(L7 · base #694)'),
(r'^- 다음 ID.*$','- 🔴 **쌓은 가지 규칙**: 밑 PR(예: #694)이 아직인데 그 위에 쌓은 PR(#695)을 먼저 squash 하면 밑의 리뷰 전 판이 main 에 들어간다. 12-21 07:2x 에 실제로 일어남. → 머지 전에 `git diff origin/main <PR>` 에 다른 PR 의 파일이 섞였는지 본다.\n- 다음 ID: M0-1219-BR · M1-1219-BS · M2-1219-BT · M3-1219-BK · R0-1219-CS')])

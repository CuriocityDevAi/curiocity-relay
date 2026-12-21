exec(open('/home/claude/oke/lib.py').read())
import subprocess
mk('M2-1219-CF','storeport','CI','🔴 R0-1219-DO 진단: 오늘 60분 시간 초과 7건 · 허브 시간의 68% 가 push 에 걸림 · 원인 1위 `.husky/pre-push` 가 바뀐 곳과 상관없이 **모든 패키지** 시험을 돎(9~14분 · 맥 부하 · 시험 DB 자리 부족으로 자주 떨어짐)','pre-push 훅 · CI(GitHub)는 그대로 전체를 본다.','relay `r0/R0-1219-DO-report.md` 결론 표 1 · 3 · "함정 — 1번을 고칠 때" · storeport `.husky/pre-push`',
'pre-push 를 바뀐 패키지 시험만 돌게','허브가 코드는 3~11분에 끝내고 push 에서 50분씩 막힌다. push 때는 바꾼 패키지만 시험하고, 전체는 CI 가 한다.',
'1. `.husky/pre-push`: `git diff --name-only origin/main...HEAD` 로 바뀐 패키지를 골라 그 패키지(와 그것에 기대는 패키지) 시험만. 🔴 함정: 워크트리에서 `pnpm --filter "...[origin/main]"` 은 아무것도 안 고른다 — 쓰지 말 것.\n2. 고른 패키지가 0개면(문서만 등) 시험 0 으로 통과 · 고르기에 실패하면 전체로(안전한 쪽).\n3. 머리말 "10-30초"를 실제와 맞게.\n4. 워크트리에서 직접 돌려 본 로그(wing 만 바꾼 경우 · brain 만 · 문서만).\n- 🔴 이 PR 의 push 도 옛 훅을 탄다 — 떨어지면 다시 시도(최대 3번) 후 리포트. `--no-verify` 금지.\n- 🔴 10분에 첫 push · 20분에 PR.',
'- PR 본문에 세 경우 로그.','`.husky/pre-push` · 그 고르기 스크립트(새로 · `scripts/`) · 그 시험.','M2-1219-CF · storeport #<번호> · head <sha> · 바뀐 패키지만 · 세 경우 로그 · CI',
['contracts 처럼 여러 앱이 기대는 패키지를 바꿀 때 기대는 쪽도 도는지','main 이 앞서 있어 diff 가 커질 때'],
branch='새 가지 `M2-1219-CF` 를 storeport main 에서 · PR 하나')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'발부 M2-1219-CF(pre-push 바뀐 패키지만 · 시간 초과 원인 1위)','허브가 m1 하나만 돌고 있는데')
hand([(r'^- M2: .*$','- M2: CE(Q2-1) 60분 초과 push 0 → **CF(pre-push 바뀐 패키지만 · R0-1219-DO 원인 1위)** · Q2-1 은 그 뒤 다시'),(r'^- R0: .*$','- R0: DO 시간 초과 진단 착지(push 68% · pre-push 전체 시험 · 시험 DB 자리 · 질문 창) → 쉼'),(r'M2-1219-CF · M3','M2-1219-CG · M3')])

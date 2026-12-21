exec(open('/home/claude/oke/lib.py').read())
import subprocess
mk('M3-1219-BS','storeport','상담봇',AI+' · #709 CI heavy-mac-cd 빨강','1분 tick · Wing 늦은 답(M3-1219-BR).','`m3/M3-1219-BR-report.md` · #709 CI `heavy-mac-cd` 주석',
'#709 CI 빨강 고침','머지 전에 초록이어야 한다. Kyu 가 저녁에 Wing 에서 AI 와 대화해 본다.',
'1. heavy-mac-cd 실패: `AssertionError: expected [ \'asked\', \'handed_off\' ] to deeply equal [ \'asked\', \'answer\' ]` — 어느 시험인지 찾고, **코드가 틀렸는지 시험이 옛 기대인지** 가린다(#707 머지로 쉬운 질문이 매니저로 가는 경로가 바뀌었을 수 있음).\n2. 고친 근거를 PR 본문에 3줄.\n- 🔴 시험 기대를 바꿔 초록 만들기 금지 — 손님에게 답이 가야 할 곳이 매니저로 가면 코드를 고친다.\n- 🔴 `--no-verify` 금지 · 20분에 push.',
'- PR 본문에 원인 3줄.','#709 파일과 그 시험만.','M3-1219-BS · #709 · head <sha> · heavy-mac-cd 원인 · CI',
['같은 시험이 main 에서도 빨강인지(그렇다면 #709 밖 — 리포트에 적기)'],
branch='기존 가지 `M3-1219-BR`(PR #709)에 커밋을 더한다 · 새 PR 금지')
rv('M2-1219-BZ','storeport','상담봇',709,'M3-1219-BR','268b1724','M3-1219-BR',AI+' · Wing 창 늦은 봇 답 · 1분 tick · storeport PR **#709** **첫 판정**',
'"tick 이 두 번 돌아 봇 답 2통 · 매니저가 답했는데 봇이 또 · Wing 창이 늦은 답을 안 띄움 · 진짜 AI 호출"','`apps/careagent-brain/src/server*` · `web-chat/**` · 약속 notice','#709 리뷰','Kyu 가 저녁에 Wing 에서 직접 해 볼 길이다.',
'1. 가짜 시계로 정각 1통 · 매니저 먼저면 0통 · 재시작 뒤 중복 없음.\n2. Wing 창에 늦은 답 · 거절 · 한도 말이 뜨는 모양.\n3. M3 가 heavy-mac-cd 빨강을 고치는 중(M3-1219-BS) — 그 부분은 보지 말고 나머지를.\n'+RT,'CareAgent 웹 창구.')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'발부 M3-1219-BS(#709 CI 빨강) · M2-1219-BZ(#709 리뷰)','계속 작업 진행해줘. 난 저녁이 되어서 테스트해볼수 있을것 같아.')
hand([(r'^- M2: .*$','- M2: **BZ(#709 리뷰)**'),(r'^- M3: .*$','- M3: BR #709 착지 → **BS(#709 heavy-mac-cd 빨강)**'),(r'M2-1219-BZ · M3-1219-BS','M2-1219-CA · M3-1219-BT')])

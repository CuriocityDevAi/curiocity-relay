exec(open('/home/claude/oke/lib.py').read())
import subprocess
NV='- 🔴 `--no-verify` · 훅 끄기는 중간 커밋에도 쓰지 않는다.'
mk('M1-1219-BU','storeport','상담봇','#694(L2+L3)가 main 에 들어가 **#699(L7 · APPROVE)는 시험 한 파일이 부딪히고 · #700(L8 앞 · APPROVE)은 main 위 CI 가 아직** · '+AI,'리뷰가 본 것 말고 새 기능을 더하지 않는다.','#699 · #700 리뷰 리포트(`r0/R0-1219-CT-report.md` · `m1/M1-1219-BS-report.md`)',
'상담봇 #699 · #700 을 main 에 맞추기','둘 다 리뷰는 통과했다. 밑의 두뇌가 main 에 들어가 맞추기만 남았다. 이 둘이 들어가야 진짜 AI 스위치(M0 가 만드는 중)가 붙는다.',
'1. `M3-1219-BI`(#699)에 origin/main 을 합친다. `apps/careagent-brain/tests/ladder.test.ts` 부딪힘은 main 쪽을 바탕으로 #699 의 시험만 다시 얹는다. push.\n2. `M0-1219-BQ`(#700)에 origin/main 을 합친다(부딪힘 없음 예상). push 해서 CI 를 돌린다.\n3. 각각 `git diff origin/main --stat` 이 그 PR 의 파일뿐인지 · 두뇌 시험 전부.\n4. 🔴 25분 안에.\n'+NV,'- 각 PR 본문에 "main 맞춤" 한 줄.','부딪힌 시험 파일 · 머지 커밋 둘.','M1-1219-BU · #699 head <sha> · #700 head <sha> · main 과 차이 = 각 PR 만 · 두뇌 시험 · CI',branch='가지 `M3-1219-BI` 와 `M0-1219-BQ` 에 각각 이어서(두 PR · 새 PR 없음)')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip(); H=T[11:16]
plan(T,f'12-21 {H} WIB — 🔴 **머지: 상담봇 두뇌 L2+L3(#694 · 고친 판이 옛 판을 덮음) · "누가 답하나" 네 단 화면(L5 #693 · 합친 상태 시험 96 · tsc 0)**. #689 닫음. 시험해 보기(#699) · 진짜 AI 연결(#700)은 main 맞추기 → 머지. 은행 칸 POS QR(relay #400) 착지 → 재확인 중.','머지 #694 · #693 · 닫음 #689 · 발부 M1-1219-BU(#699 · #700 main 맞춤)','그 안에서 ai 와 대화도 해보고싶어.')
hand([(r'^허브\(진행 → 큐\) · .*$',f'허브(진행 → 큐) · {H} WIB:'),(r'^- M1: .*$','- M1: **BU(#699 · #700 main 맞춤)**'),
(r'^- M3: .*$','- M3: **BK(한 DB 6 걷기 + Kyu 안내)**'),
(r'^- #696 머지됨.*$','- 머지됨: #696(W3) · **#694(L2+L3 · 3146d32)** · **#693(L5)** · 닫음 #689. 대기: #698(W4 · CI) · #697(CI) · #699 · #700(main 맞춤 M1-1219-BU) · relay #399+#400(R0-1219-CU).'),
(r'M1-1219-BU · M2','M1-1219-BV · M2')])

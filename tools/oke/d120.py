exec(open('/home/claude/oke/lib.py').read())
import subprocess
mk('M2-1219-CA','storeport','상담봇',AI+' · CareAgent 설계 일감 **Q1**(Kyu 확정 12-20 00:22 JST 설계 · 12-20 밤 Kyu 품질 화면 추가)','#707 한도 · #703 쓴 돈 기억 · 시험해 보기의 답한 단과 비용(L7).','storeport `docs/plans/careagent-design-20261220.md` 의 "### 품질 화면"(552줄~) · "## 품질 시험"(658줄~) · 일감 표 Q1(940줄 · 파일 칸)',
'Q1 품질 모아 보기 서버','손님에게 켜기 전에 봇이 얼마나 잘 답하는지 숫자로 본다. Q2(화면)의 바탕.',
'1. 설계서 Q1 그대로: 지표 7개 · 나눠 보기 · 매주 표본 뽑기와 표시 남기기 · 전과 후. 파일은 일감 표의 칸(`src/quality/` · `src/admin-api/quality.ts` …).\n2. 지표 숫자는 지어내지 않는다 — 기록이 없으면 빈칸.\n3. 설계와 다르게 해야 하면 권장안으로 하고 PR 본문에 선택지 · 채택 · 이유 3줄.\n- 🔴 `answer.ts` · `easy-answers.ts`(M1) · `server*` · `web-chat/**`(M3) · `careagent-admin` 흐름 그림(M0) 은 다른 허브가 쓰는 중 — 건드리지 않는다. 겹치면 멈추고 리포트.\n- 🔴 `--no-verify` 금지 · 25분에 push · 30분에 PR.',
'- PR 본문 확인 항목: 관리자 API 로 지표 7개가 나오는 예시.','설계서 Q1 파일 칸 · 그 시험. 위 금지 파일 제외.','M2-1219-CA · storeport #<번호> · head <sha> · 지표 7개 · 표본 · CI',
['기록이 0건일 때','한 주에 대화가 표본 수보다 적을 때'],
branch='새 가지 `M2-1219-CA` 를 storeport main 에서 · PR 하나')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'머지 #706(POS 검색 결제 상태) · 발부 M2-1219-CA(Q1 품질 서버)','계속 작업 진행해줘.')
hand([(r'^- M2: .*$','- M2: BZ #709 APPROVE → **CA(Q1 품질 모아 보기 서버)**'),(r'\*\*#707\(L4\)\*\*','**#707(L4)** · **#706(POS 검색 결제 상태)**'),(r'M2-1219-CA · M3','M2-1219-CB · M3')])

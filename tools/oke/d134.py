exec(open('/home/claude/oke/lib.py').read())
import subprocess
rv('R0-1219-DL','storeport','상담봇',714,'M2-1219-CB','77096d62','M2-1219-CD',AI+' · R0-1219-DH blocker 1 고침 · storeport PR **#714** **재판정**',
'"지난 재현이 그대로 · 고치며 다른 이음이 끊김"','`apps/careagent-brain/src/customer/**`','#714 재리뷰','지난 판정에서 내가 재현한 두 경우만 다시 본다.',
'1. 79ef5958 이후 커밋만. 15분 안에.\n- 🔴 약점 자세한 설명은 relay 리포트에 쓰지 않는다(PR 안에만).\n'+RT,'CareAgent 손님 잇기.')
mk('M2-1219-CE','storeport','상담봇',AI+' · CareAgent 설계 일감 **Q2**(Kyu 12-20 밤 "상담봇의 퍼포먼스 측정, 평가도 똑같이 필요") — 이번은 **첫 반**','Q1 품질 서버(#711 머지됨 · 지표 7개 API).','storeport `docs/plans/careagent-design-20261220.md` "### 품질 화면"(552줄~) · 일감 표 Q2(941줄) · `apps/careagent-brain/src/admin-api/quality.ts`',
'Q2-1 품질 화면 — 추세와 나눠 보기만','봇이 얼마나 잘 답하는지 매니저가 숫자로 본다. 표본 20건 · 전과 후는 다음 일감(Q2-2).',
'1. 관리자에 [품질] 메뉴 한 줄 + 지표 7개 추세(날 · 주) + 나눠 보기(질문 종류 · 답한 단).\n2. 기록이 없으면 빈칸(0 아님) — Q1 과 같게.\n3. 폰 · 노트북 폭 스샷.\n- 🔴 일을 작게 — **15분에 첫 push · 20분에 PR** · 표본 · 전과 후는 하지 않는다 · `--no-verify` 금지 · 색은 의미 변수.',
'- PR 본문 확인 항목: 설계심 상담봇 관리자 [품질] 메뉴.','admin `src/pages/quality/**`(새로) · 메뉴 한 줄(`src/screens.ts` 등) · 그 시험. (흐름 그림 · 시험해 보기 파일은 건드리지 않음)','M2-1219-CE · storeport #<번호> · head <sha> · 품질 추세 · 나눠 보기 · 스샷 · CI',
['기록 0건 · 한 주만 있을 때'],branch='새 가지 `M2-1219-CE` 를 storeport main 에서 · PR 하나')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'발부 M2-1219-CE(Q2-1 품질 화면) · 큐 R0-1219-DL(#714 재리뷰)','상담봇의 퍼포먼스 측정, 평가도 똑같이 필요')
hand([(r'^- M2: .*$','- M2: CD #714 고침 착지 → **CE(Q2-1 품질 화면)**'),(r'^- R0: .*$','- R0: **DJ(#716)** → 큐 DK(#717) · DL(#714 재리뷰)'),(r'M2-1219-CE · M3','M2-1219-CF · M3'),(r'R0-1219-DL$','R0-1219-DM')])

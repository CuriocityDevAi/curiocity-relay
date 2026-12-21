exec(open('/home/claude/oke/lib.py').read())
import subprocess
mk('M1-1219-CC','storeport','상담봇',AI+' · CareAgent 설계 일감 **T1**(Kyu 확정 12-20 00:22 JST 설계)','시험해 보기 · 실제 AI 스위치(L8 #701) · 한 달 쓴 돈 기억(#703) · 한도(#707).','storeport `docs/plans/careagent-design-20261220.md` 일감 표 T1(938줄 · 파일 칸) · "시험해 보기" · 품질 절의 시험 묶음 언급(570 · 592줄)',
'T1 시험 묶음 한 번에 돌리기 단추','저녁에 Kyu 가 진짜 AI 를 켤 때, 질문 여러 개를 한 번에 돌려 비용과 결과를 본다. 품질 지표(Q1)의 재료다.',
'1. 설계서 T1 그대로: 누르기 전 예상 비용 · 한도에 닿으면 멈춤 · 놓친 대화 보이기 · 결과 남기기. 파일 = `brain src/trial/batch.ts` · `src/admin-api/trial-batch.ts` · `migrations/0xx` · admin `src/pages/trial/batch/`.\n2. 🔴 migration 번호: M2(Q1)도 새 migration 을 만들 수 있다 — main 과 열린 PR 을 보고 겹치지 않는 번호, 겹치면 리포트.\n3. 개발 · 시험은 가짜 AI 만. 진짜 AI 는 #701 스위치와 같은 조건에서만.\n4. 설계와 다르게 해야 하면 권장안 + PR 본문 3줄.\n- 🔴 `answer.ts` · `easy-answers.ts`(M3) · `src/quality/**`(M2) · 흐름 그림(M0) 은 건드리지 않는다.\n- 🔴 일 크기 30분 · **20분에 push** · `--no-verify` 금지.',
'- PR 본문 확인 항목: 설계심 상담봇 [시험해 보기]에서 묶음 단추 → 예상 비용 → 결과.','위 T1 파일 · 그 시험.','M1-1219-CC · storeport #<번호> · head <sha> · 예상 비용 · 한도 멈춤 · 결과 · CI',
['한도가 비어 있을 때(멈출 기준 없음)','묶음 도중 스위치를 끌 때'],
branch='새 가지 `M1-1219-CC` 를 storeport main 에서 · PR 하나')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'발부(큐) M1-1219-CC(T1 시험 묶음 단추)','계속 작업 진행해줘.')
hand([(r'^- M1: .*$','- M1: 1221-A(tower · relay #404 착지) → **CC(T1 시험 묶음 단추 · 큐)**'),(r'M1-1219-CC · M2','M1-1219-CD · M2')])

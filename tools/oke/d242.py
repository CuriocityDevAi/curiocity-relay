exec(open('/home/claude/oke/lib.py').read())
import subprocess
mk('R0-1219-FJ','storeport','상담봇','🔴 **Kyu 12-24 23:02 JST "그 직원의 핸드폰으로 메세지가 가야지 … wing 의 상담봇이 다시 전달해주는 방식"** · storeport PR **#770**(리뷰 APPROVE · 남은 것은 main 합치기뿐)','없음 — #770 가지만','PR #770 · m2/M2-1219-DT-report.md · 워크트리 `~/projects/storeport-wts/R0-1219-FD`',
'#770 에 main 합치기','이것만 머지되면 Kyu 가 아침에 폰 하나로 손님과 직원을 모두 해 볼 수 있다. 가장 급하다.',
'1. #769 가 main 에 들어가면서 시험 파일 셋(`db-guard.mjs` · `db-guard.test.ts` · `serve-admin.test.ts`)이 부딪힌다. #770 은 이 셋을 스스로 고치지 않았으므로 **main 것을 그대로** 쓴다. 다르면 멈추고 적는다.\n2. 합친 뒤 `git diff origin/main...HEAD --stat` 에 이 셋이 없어야 한다. 가짜 직원 폰의 줄은 `3a15394a` 와 한 글자도 다르지 않은지 견준다.\n3. 정상 훅으로 push. 리뷰 nit 는 넣지 않는다(리뷰한 코드 그대로 머지하려고).\n- 🔴 `VITEST_MAX_FORKS=2 VITEST_MIN_FORKS=1` · 남은 임시 Postgres 와 남의 프로세스는 끄지 않는다 · `--no-verify` 금지 · 20분에 push. CI 를 기다리지 말고 끝낸다.','- PR 본문에 합친 결과 한 줄.','부딪힌 시험 파일 셋만','R0-1219-FJ · storeport #770 · main 합침',['제품 코드가 리뷰한 것과 한 줄이라도 다른지'])
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'#769 시험 DB 적게 머지 · #770 은 시험 파일 셋이 main 과 부딪혀 R0-1219-FJ 가 합침(제품 코드 그대로)','오늘 작업 계속 진행해줘. 아침까지.')
hand([(r'^- R0: .*$','- R0: **FI(허브는 사람 것을 못 내림) → FJ(#770 main 합치기)**'),(r'· R0-1219-FJ$','· R0-1219-FK')])

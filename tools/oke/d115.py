exec(open('/home/claude/oke/lib.py').read())
import subprocess
mk('M3-1219-BQ','storeport','상담봇',AI+' · R0-1219-DC #707 **blocker 2**','늦으면 봇 · 거절 · 한도의 나머지(리뷰가 맞다고 함).','`r0/R0-1219-DC-report.md` · PR #707 리뷰',
'#707 blocker 2 고침','리뷰가 고칠 줄까지 돌려 봤다. 손님에게 켜기 전에 막아야 할 구멍이다.',
'1. 매니저가 답한 질문에 봇이 늦게 또 답함 → `late.add` 를 `toHuman` 앞으로(리뷰 제안).\n2. 하루 한도 넘은 손님이 매니저 대화로 넘어간 뒤 글마다 알아듣기 AI 를 부름 → `understand` 에서 맡은 대화도 오늘 센 수를 봄.\n3. 두 구멍 시험 하나씩(nit).\n- 🔴 `--no-verify` 금지 · 20분에 push.',
'- PR 본문에 고친 뒤 표.','`apps/careagent-brain/**` 의 #707 파일과 그 시험만.','M3-1219-BQ · #707 · head <sha> · blocker 2 고침 · CI',
['고침 뒤 정각 1통 · 1ms 전 0통이 그대로인지','분당 한도 · 한 달 예산 경로가 바뀌지 않는지'],
branch='기존 가지 `M3-1219-BO`(PR #707)에 커밋을 더한다 · 새 PR 금지')
mk('M1-1219-CA','storeport','상담봇',AI+' · M0-1219-BY #708 nit 1(리뷰가 "먼저 고치기 권함")','한국어 값 · 영업시간 · 위치 · 메뉴 답(리뷰 APPROVE).','`m0/M0-1219-BY-report.md` nit 1 · PR #708 리뷰',
'"안녕하세요" · "안녕" 인사에 봇이 답','Kyu 가 Wing 에서 AI 에게 처음 칠 말이 인사다. 지금은 "매장이 확인하겠다"로 가서 첫 인상이 나쁘다.',
'1. 리뷰가 적은 설정 한 줄을 넣고, 인사에 **손님이 쓴 언어로** 짧게 답(지금은 인니어로 답한다는 리뷰 — 한국어 인사엔 한국어).\n2. 영어 hi · 인니어 halo 도 같은지.\n3. 시험: 세 언어 인사 · 인사+질문 한 글(인사만 답하고 질문을 버리지 않는지).\n- 🔴 `--no-verify` 금지 · 20분에 push.',
'- PR 본문에 세 언어 인사 답 예시.','#708 이 건드린 파일과 그 시험만.','M1-1219-CA · #708 · head <sha> · 세 언어 인사 · CI',
['"안녕하세요 나스타 얼마예요?" 처럼 인사와 질문이 한 글','"안녕히 계세요" 같은 작별'],
branch='기존 가지 `M1-1219-BZ`(PR #708)에 커밋을 더한다 · 새 PR 금지')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'머지 relay #403(텔레그램 앱 켜기) · 발부 M3-1219-BQ(#707 고침) · M1-1219-CA(#708 인사)','air 에서 wing 설계심 켜는건 telegram 에서 명령어로 켤수 있도록 해줘')
hand([(r'^- M0: .*$','- M0: BY #708 APPROVE → 쉼(#707 · #708 고침 뒤 재리뷰)'),(r'^- M1: .*$','- M1: **CA(#708 인사 답 · 가지 M1-1219-BZ)**'),(r'^- M3: .*$','- M3: BP relay #403 APPROVE → 머지 · **BQ(#707 blocker 2 · 가지 M3-1219-BO)**'),(r'^- R0: .*$','- R0: DC #707 CHANGES → 쉼'),(r'relay #401 · #402','relay #401 · #402 · **#403(텔레그램 ds wing on)**'),(r'M0-1219-BZ · M1-1219-CA · M2-1219-BZ · M3-1219-BQ · R0-1219-DD','M0-1219-BZ · M1-1219-CB · M2-1219-BZ · M3-1219-BR · R0-1219-DD')])
f='ledger/plan.json';p=json.load(open(f))
for t in p['kyu_todo']:
    if t['id']=='K-1221-05': t['what']='relay #403 머지됨(12-21 02:54Z). 폰 텔레그램에서 ds wing on → 주소가 오면 Safari 로. Air 봇이 새 코드를 쓰는지는 Kyu 첫 시도로 확인.'
open(f,'w').write(json.dumps(p,ensure_ascii=False,indent=2)+'\n')

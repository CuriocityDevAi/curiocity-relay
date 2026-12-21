exec(open('/home/claude/oke/lib.py').read())
import subprocess
mk('M3-1219-BT','storeport','상담봇',AI+' · M1-1219-CB **60분 시간 초과로 멈춤**(push 없음) — 같은 일을 좁혀 다시','#708 한국어 값 · 시간 · 위치 · 메뉴 답(APPROVE) · 인사에 바로 답(M1-1219-CA 커밋 788e9d9d · 인니어로 답함).','`m1/M1-1219-CA-report.md` "못 고친 것" · `queue/m1/M1-1219-CB.md`(같은 요구)',
'#708 인사를 손님 언어로(좁힌 판)','Kyu 가 저녁에 Wing 에서 한국어로 "안녕하세요" 를 치면 인니어 인사가 나온다. 첫 인상이다.',
'1. 먼저 가지에 origin/main 을 머지(#707 · #709 가 들어갔다) · 충돌은 main 쪽 동작을 살린다.\n2. **인사만**: 손님 글의 언어(분류가 이미 `language` 를 준다)로 짧게 인사. 언어별 인사 글이 설정에 없으면 두뇌 안 기본 세 줄(한 · 영 · 인니)로 — 가게 사실은 넣지 않는다.\n3. 작별("안녕히 계세요" · bye · dadah)은 첫 인사로 답하지 않게(판 6).\n4. 시험 세 언어 인사 + 작별.\n- 🔴 **20분에 push** — 다 못 해도 된 만큼 push 하고 리포트(지난번 60분 초과).\n- 🔴 `--no-verify` 금지.',
'- PR 본문에 세 언어 인사 · 작별 표.','`packages/careagent-contracts/src/easy-answers.ts` · `apps/careagent-brain/src/answer.ts` · #708 이 건드린 파일 · 그 시험.','M3-1219-BT · #708 · head <sha> · main 머지 · 인사 손님 언어 · 작별 · CI',
['"안녕하세요 나스타 얼마예요?" 는 질문에 답하는지(인사만 하고 버리지 않기)'],
branch='기존 가지 `M1-1219-BZ`(PR #708)에 커밋을 더한다 · 새 PR 금지')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'머지 #709(Wing 창 늦은 봇 답) · 발부 M3-1219-BT(#708 인사 · M1-1219-CB 60분 초과 대신)','계속 작업 진행해줘.')
hand([(r'^- M1: .*$','- M1: CB 60분 초과(push 없음) → M3-1219-BT 로 넘김 · 지금 M1-1221-A(tower)'),(r'^- M3: .*$','- M3: BS #709 CI 고침 → 머지 · **BT(#708 인사 손님 언어 · 가지 M1-1219-BZ)**'),(r'\*\*#706\(POS 검색 결제 상태\)\*\*','**#706(POS 검색 결제 상태)** · **#709(Wing 창 늦은 봇 답)**'),(r'M3-1219-BT · R0','M3-1219-BU · R0')])

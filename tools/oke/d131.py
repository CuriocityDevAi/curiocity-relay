exec(open('/home/claude/oke/lib.py').read())
import subprocess
mk('M2-1219-CD','storeport','상담봇',AI+' · R0-1219-DH #714 blocker 1','C1 세 길 규칙.','PR #714 의 R0-1219-DH 리뷰 코멘트(GitHub)',
'#714 blocker 1 고침','리뷰가 막은 한 가지를 고친다. 자세한 내용은 PR 리뷰 코멘트에 있다.',
'1. PR #714 리뷰 코멘트의 blocker 1 을 리뷰가 제안한 대로 고치고, 리뷰의 재현을 시험으로.\n2. nit 은 한 줄짜리만.\n- 🔴 자세한 약점 설명은 relay 리포트에 쓰지 않는다(PR 안에만) · 15분에 push · `--no-verify` 금지.',
'- PR 본문에 고친 것.','`apps/careagent-brain/src/customer/**` 와 그 시험.','M2-1219-CD · #714 · head <sha> · blocker 1 · CI',
['같은 링크를 세 사람이 열 때'],branch='기존 가지 `M2-1219-CB`(PR #714)에 커밋을 더한다 · 새 PR 금지')
mk('M0-1219-CE','storeport','Wing','🔴 **Kyu 12-21 15:11 JST Wing 로그인 승인** · 요구 R094 · 계획서 PR #715 의 일감 **L1**(계획서가 "먼저 하기"로 표시)','Medusa 고객 · 가입.','PR #715 가지 `M2-1219-CC` 의 `docs/plans/wing-login-20261221.md` 2절 · 일감 표 L1',
'로그인 계획서 L1(먼저 하기)','계획서가 로그인 화면보다 먼저 하라고 표시한 서버 쪽 일이다. 내용은 계획서(storeport 비공개)에 있다.',
'1. 계획서 L1 과 그 시험 항목 그대로.\n2. POS 포인트 적립이 그대로 되는지 · 바뀌면 PR 본문 3줄.\n- 🔴 자세한 약점 설명은 relay 리포트에 쓰지 않는다(PR 안에만 · 리포트는 "L1 끝 · 시험 n개"만) · 15분에 push · 20분에 PR · `--no-verify` 금지.',
'- PR 본문 확인 항목(계획서 2절의 재현 전/후).','`apps/commerce-core/src/**` 의 해당 부분과 그 시험.','M0-1219-CE · storeport #<번호> · head <sha> · L1 · 시험 n개 · CI',
['운영 서버 자료는 읽기만 · 지우지 않음'],branch='새 가지 `M0-1219-CE` 를 storeport main 에서 · PR 하나')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'발부 M2-1219-CD(#714 고침) · 큐 M0-1219-CE(로그인 L1)','응 그렇게 하자.')
hand([(r'^- M0: .*$','- M0: CD(설계심 느림) → 큐 **CE(로그인 계획서 L1)**'),(r'^- M2: .*$','- M2: CC 로그인 계획서 #715(Kyu 결정 4개 대기) → **CD(#714 blocker 1)**'),(r'^- R0: .*$','- R0: DH #714 CHANGES → 쉼'),(r'M0-1219-CE · M1','M0-1219-CF · M1'),(r'M2-1219-CD · M3','M2-1219-CE · M3')])

exec(open('/home/claude/oke/lib.py').read())
import subprocess
mk('M0-1219-CA','storeport','상담봇',AI+' · CareAgent 설계 일감 **L6**(Kyu 확정 12-20 00:22 JST 설계)','흐름 그림 화면(main 에 있음 · 봇과 사람 두 길) · L4(#707 늦으면 봇) · L5 누가 답하나 네 단.','storeport `docs/plans/careagent-design-20261220.md` 의 "### 흐름 그림"(103줄~) · 표 914줄 9번 · 512줄 설정 표 · 일감 표 L6',
'L6 흐름 그림을 세 단으로','매니저가 지금 설정이 손님 질문을 어떤 길로 보내는지(빠른 봇 → 똑똑한 봇 → 사람, "늦으면" 화살표) 한눈에 보게 한다.',
'1. 설계서 "흐름 그림" 절 그대로: 빠른 봇 → 똑똑한 봇 → 사람 세 칸 · 올라가는 화살표와 "늦으면" · 칸을 누르면 그 설정으로.\n2. 계산(설정 → 길)과 화면을 나눈다. 계산은 시험으로.\n3. 설계와 다르게 해야 하면 권장안으로 하고 PR 본문에 선택지 · 채택 · 이유 3줄.\n4. 화면 스샷(폰 · 노트북 폭).\n- 🔴 `--no-verify` 금지 · 25분에 push · 30분에 PR.',
'- PR 본문 확인 항목: 설계심 상담봇 관리자 [흐름 그림]에서 세 칸과 화살표.','`apps/careagent-admin/**` 의 흐름 그림 화면 · 그 계산 파일 · 그 시험. **`packages/careagent-contracts/src/easy-answers.ts` · `apps/careagent-brain/**` 는 다른 허브가 쓰는 중 — 건드리지 않는다.**','M0-1219-CA · storeport #<번호> · head <sha> · 흐름 그림 세 단 · 스샷 · CI',
['설정이 비어 있을 때(똑똑한 봇 꺼짐) 그림','"늦으면" 시간이 비었을 때'],
branch='새 가지 `M0-1219-CA` 를 storeport main 에서 · PR 하나')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'발부 M0-1219-CA(L6 흐름 그림 세 단)','계속 작업 진행해줘.')
hand([(r'^- M0: .*$','- M0: BZ #706 APPROVE → **CA(L6 흐름 그림 세 단)**'),(r'M0-1219-CA · M1','M0-1219-CB · M1')])

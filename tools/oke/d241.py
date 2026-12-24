exec(open('/home/claude/oke/lib.py').read())
import subprocess
B='1. 그 워크트리에서 main 을 최신으로 합친다. `origin/main` 에 #769(시험 DB 적게)가 아직 없으면 `origin/R0-1219-FF`(a498781e · 리뷰 통과)를 먼저 합친다. 그래야 훅의 시험이 DB 자리에 안 막힌다.\n'
LT='- 🔴 `VITEST_MAX_FORKS=2 VITEST_MIN_FORKS=1` · 다른 허브도 같은 때 올린다. DB 자리 없음으로 떨어지면 5분 뒤 한 번만 더 · 남은 임시 Postgres 와 남의 프로세스는 끄지 않는다 · `--no-verify` 금지 · 새 기능을 더하지 않는다.\n'
H='🔴 **Kyu 12-25 00:29 JST "오늘 작업 계속 진행해줘. 아침까지"** · 끝났지만 못 올린 일 올리기 · '
mk('M2-1219-DW','storeport','상담봇',H+'12-24 22:43 "빨리 AI 를 붙여보고싶어"(M2-1219-DP)','없음 — `src/ladder/**`','m2/M2-1219-DP-report.md(PR 본문이 적혀 있음) · `~/curiocity-live/storeport-wts/hub-m2` · 가지 `M2-1219-DP` · 커밋 36f33ac9',
'Haiku 먼저 — 올리고 PR 열기','다 만든 일이 허브 맥에만 있다. 싼 AI 가 먼저 답하는 고침을 올려 Kyu 가 진짜 AI 를 써 볼 때 같은 돈으로 더 많이 묻게 한다.',
B+'2. 정상 훅으로 push(가지 `M2-1219-DP`) → `pnpm run check:pr` → 리포트에 적어 둔 본문으로 PR.\n3. 합치면서 바뀐 줄이 있으면 PR 본문에 적는다.\n4. 미검증으로 적은 `serve-admin` "시험 + 열쇠 없음" 시험을 이번에 꼭 본다.\n'+LT+'- 30분에 PR.','- PR 본문.','M2-1219-DP 가 고친 파일만','M2-1219-DW · storeport #<번호> · Haiku 먼저 올림',['합친 뒤 #762 의 자료 묶음 시험이 그대로 초록인지'])
mk('M0-1219-DV','storeport','상담봇',H+'12-24 23:02 "그 직원의 핸드폰으로 메세지가 가야지"(M0-1219-DR)','없음 — `src/handoff/**`','m0/M0-1219-DR-report.md · `~/projects/storeport-wts/M0-1219-DR` · 커밋 c99f0bc8',
'직원 답 장부 — 올리고 PR 열기','다 만든 일이 허브 맥에만 있다. 껐다 켜도 직원 답이 맞는 손님에게 가는 장부를 올린다.',
B+'2. 정상 훅으로 push(가지 `M0-1219-DR`) → `pnpm run check:pr` → PR. 새 표 번호 014 가 main 과 겹치는지.\n3. #770(가짜 직원 폰 · 곧 머지)과 부딪히는 줄이 있는지 미리 합쳐 보고 PR 본문에 적는다.\n4. 바꾼 기존 시험 기대 하나와 그 까닭을 본문 첫머리에.\n'+LT+'- 30분에 PR.','- PR 본문 = 껐다 켜기 전후 표.','M0-1219-DR 이 고친 파일만','M0-1219-DV · storeport #<번호> · 직원 답 장부 올림',['#770 과 합쳤을 때 직원 폰 답이 그대로 가는지'])
mk('M1-1219-DP','storeport','상담봇',H+'M1-1219-DL(우연 빨강 시험) · M1-1219-DM(지식 화면 경고)','없음','m1/M1-1219-DL-report.md · m1/M1-1219-DM-report.md · 워크트리 `~/projects/storeport-wts/M1-1219-DL`(cda65a94) · `~/projects/storeport-wts/M1-1219-DM`(192cead0)',
'밀린 둘 — 차례로 올리고 PR 두 개','다 만든 일 둘이 허브 맥에만 있다. 하나씩 올린다.',
B+'2. DL 먼저 push → PR. 그다음 DM push → PR(스샷 8장 · 경고 표). 둘을 한꺼번에 돌리지 않는다.\n3. 각 PR 앞에 `pnpm run check:pr` 요약.\n'+LT+'- 25분에 첫 PR · 50분에 둘째.','- PR 본문 둘.','두 일이 고친 파일만','M1-1219-DP · storeport #<번호> · #<번호> · 밀린 둘 올림',['DM 이 #770 · DR 과 부딪히지 않는지'])
mk('R0-1219-FI','curiocity-relay','설계심','relay #418 리뷰(M2-1219-DV) nit 1 · 3 · Kyu 12-24 22:48 "Air 시험 서버의 Wing 상담창에도 진짜 AI를 붙이기 : 동의"','relay #415(러너)와 파일이 다름','m2/M2-1219-DV-report.md nit 1 · 3 · PR #418 리뷰의 고칠 줄',
'허브의 `ds on` 이 Kyu 가 켜 둔 것을 내리지 않게','Kyu 가 Wing 을 켜고 진짜 AI 를 써 보는 동안 허브가 `ds on` 을 하면 Kyu 의 화면이 꺼진다. 허브는 사람이 켠 것을 내리지 못하게 한다.',
'1. 허브의 `ds on` · `ds off` · `ds <앱> off` 가 사람이 켠 것에 닿으면 거절하고 까닭 한 줄. 사람은 전과 같이 모두 된다.\n2. nit 1(1초 안에 같이 켜면 가짜로 끝남): 리뷰의 한 줄을 직접 돌려 보고 맞으면 넣는다.\n3. 자동 끄기(안 쓰면 꺼짐)는 전과 같이.\n4. 시험: 허브 × 사람 × on/off 표.\n- 🔴 Air 상시 서버를 켜고 끄지 않는다(가짜 앱으로) · 진짜 열쇠 파일을 읽지 않는다 · 10분에 첫 push · 30분에 PR.','- PR 본문 = 표 전후.','`scripts/ds.sh` · `scripts/sim-up.mjs` · 그 시험','R0-1219-FI · curiocity-relay #<번호> · 허브는 사람 것을 못 내림',['사람이 끄지 못하게 되는 길','자동 끄기가 멈추는지'])
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'relay #418 허브가 켜면 가짜 AI · #419 가짜 직원 폰 같이 켜기 머지 · #769 APPROVE(CI 도는 중) → 머지 뒤 #770 · 밀린 일 올리기 M2-1219-DW(Haiku) · M0-1219-DV(직원 답 장부) · M1-1219-DP(시험 · 지식 경고) · 허브가 사람 것을 못 내리게 R0-1219-FI','오늘 작업 계속 진행해줘. 아침까지.')
hand([(r'^- M0: .*$','- M0: **DV(직원 답 장부 올리기)**'),(r'^- M1: .*$','- M1: **DP(밀린 둘 올리기)**'),(r'^- M2: .*$','- M2: **DW(Haiku 먼저 올리기)**'),(r'^- R0: .*$','- R0: **FI(허브는 사람 것을 못 내림)**'),(r'다음 ID: M0-1219-DV · M1-1219-DP · M2-1219-DW','다음 ID: M0-1219-DW · M1-1219-DQ · M2-1219-DX'),(r'· R0-1219-FI$','· R0-1219-FJ')])

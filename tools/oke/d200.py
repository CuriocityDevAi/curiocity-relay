exec(open('/home/claude/oke/lib.py').read())
import subprocess
mk('M1-1219-CZ','storeport','상담봇','🔴 **Kyu 12-21 23:57 JST "how big is the size?" 에 답 못 함** · R0-1219-EM #752 CHANGES (blocker 1)','없음','storeport PR #752 의 R0-1219-EM 리뷰 코멘트(고칠 줄이 적혀 있음) · r0/R0-1219-EM-report.md',
'#752 고침 — 다른 옵션의 cm 를 케이크 크기로 답하지 않기','R0 리뷰에서, 카드 · 초 같은 다른 옵션에 cm 가 적혀 있으면 그것을 케이크 크기라고 답하는 문제가 나왔다. 리뷰에 적힌 두 줄을 고친다.',
'1. #752 가지(M1-1219-CY)에서 리뷰 blocker 1 을 리뷰에 적힌 대로 고친다 · 그 경우 시험 추가(카드 10 x 15 cm 옵션 → 크기 답 아님).\n2. nit 는 한 줄짜리만 · 나머지는 PR 본문에 남긴다.\n3. careagent 시험 초록 · `pnpm run check:pr`.\n- 🔴 같은 가지 같은 PR 에 push · 10분에 push.',
'- PR 코멘트에 고친 줄 · 시험 이름.','#752 에서 이미 건드린 careagent 파일만','M1-1219-CZ · storeport #752 · blocker 고침',['카드 옵션 cm 가 크기로 답해지지 않는지'])
rv('R0-1219-EN','curiocity-relay','설계심',409,'M2-1219-DB','3789ae5e4d03dc5a48b9105ecb1a9ae3b30d36cf','M2-1219-DB','🔴 **Kyu 12-21 23:57 JST "how big is the size?" 에 답 못 함** · relay PR **#409** 첫 판정','"pk 가 상담봇보다 늦게 정해져 빈 값 · 열쇠가 공개 키가 아님 · boot.json 형식 깨짐 · 비밀값이 파일에 적힘 · 열쇠 없을 때 상담봇이 죽음"','설계심 boot.json','#409 설계심 상담봇 상품 주소 리뷰','설정이 틀리면 Kyu 가 Wing 을 켤 때 대화창이 통째로 안 뜬다.','1. boot.json 에서 pk 가 정해지는 시점과 ask 시작 순서 확인.\n2. 추가된 방어 줄이 셸 문법상 맞는지 · 열쇠 비었을 때 동작.\n3. 비밀값 · 가게 이름이 파일에 없는지.\n'+RT,'설계심.')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'R0-1219-EM #752 CHANGES(다른 옵션 cm 를 크기로 답함) → M1-1219-CZ 고침 · M2-1219-DB 착지(relay #409) → R0-1219-EN 리뷰','A안으로 하자')
hand([(r'^- R0: .*$','- R0: **EN(relay #409 리뷰)**'),(r'^- M1: .*$','- M1: **CZ(#752 blocker 고침)**'),(r'R0-1219-EN','R0-1219-EO'),(r'M1-1219-CZ','M1-1219-DA')])

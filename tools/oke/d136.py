exec(open('/home/claude/oke/lib.py').read())
import subprocess
F='🔴 **Kyu 12-21 15:08 JST "조작감이 많이 떨어져 … 이건 꼭 고쳐야 하거든."** · 요구 R096 · 진단 M0-1219-CC 결론 3 · 4'
mk('M3-1219-BX','storeport','Wing',F+' · 🔴 M3-1219-BW **60분 시간 초과 · push 0** — 반으로 줄여 다시','Wing 상품 목록 · 장바구니 · 상품 화면(사진 #717 · MENU #716 들어감).','`m0/M0-1219-CC-report.md` 결론 표 3 · 4',
'Wing 반응 속도 1 — 빈 틀 300ms · 누름 즉시 표시','손님이 누르면 바로 반응해야 한다. 지난번엔 재기부터 하다 시간이 다 갔다 — 이번엔 고치기만.',
'1. 메뉴 목록 · 장바구니: 빈 틀(스켈레톤) 때문에 내용이 300ms 늦게 보이는 것 없애기.\n2. 상품을 누르면 즉시 눌린 표시.\n3. 재기는 **고친 뒤 한 번만**(진단과 같은 방식 · 일본 흉내 122ms).\n- 🔴 Medusa 호출 합치기 · 사진 줄이기는 하지 않는다(다음 일감).\n- 🔴 **10분에 첫 push · 20분에 PR**(된 만큼) · `--no-verify` 금지.',
'- PR 본문 확인 항목: 폰에서 상품 누르면 바로 반응 · 메뉴 목록 바로 보임 · 전/후 ms.','Wing 상품 목록 · 장바구니 · 상품 카드의 로딩 · 눌림 표시 파일과 그 시험.','M3-1219-BX · storeport #<번호> · head <sha> · 빈 틀 · 눌림 · 전/후 ms · CI',
['느린 망에서 빈 화면이 오래 보이지 않는지'],branch='새 가지 `M3-1219-BX` 를 storeport main 에서 · PR 하나')
rv('R0-1219-DN','storeport','상담봇',712,'M1-1219-CC','08fb8598','M1-1219-CF',AI+' · #712(T1) main 맞춤 머지 커밋 · storeport PR **#712** **재판정**(M3-1219-BU 가 9371a46f 에 APPROVE)',
'"#711 품질 문이나 #712 묶음 문 중 하나가 빠짐 · migration 번호 겹침"','머지 커밋 08fb8598 의 충돌 해결 파일','#712 머지 커밋 확인','충돌 해결만 본다. 10분.',
'1. `git show 08fb8598` 의 충돌 해결이 양쪽을 다 살렸는지 · 시험 초록.\n'+RT,'CareAgent 시험해 보기.')
mk('M1-1219-CG','storeport','상담봇',AI+' · CareAgent 설계 일감 **C2**(Kyu 확정 12-20 설계) — 이번은 **첫 반: 두뇌 쪽만**','C1 손님 기록 잇기(#714 머지됨 · 세 길).','storeport `docs/plans/careagent-design-20261220.md` "같은 사람인지 아는 세 길"(315줄~) · 일감 표 C2(947줄)',
'C2-1 서명된 링크와 이어가기 코드 — 두뇌 쪽','WhatsApp 봇이 준 링크로 Wing 에 들어온 손님을 알아보고, Wing 손님이 WhatsApp 으로 이어가게 하는 열쇠. Wing 화면은 다음 일감.',
'1. brain `src/links/`: 서명된 링크 만들기 · 확인(시간 지나면 못 씀) · 이어가기 코드(한 번만).\n2. C1(#714)의 세 길에 잇기.\n3. Wing 이 받는 주소 · 화면은 하지 않는다.\n- 🔴 **10분에 첫 push · 20분에 PR** · 실제 WhatsApp 발송 0 · `--no-verify` 금지.',
'- PR 본문에 링크 · 코드 예와 만료 · 한 번만 시험.','`apps/careagent-brain/src/links/**`(새로) · C1 과 잇는 줄 · 그 시험. (`answer.ts` · `quality/**` · admin 은 건드리지 않음)','M1-1219-CG · storeport #<번호> · head <sha> · 서명 링크 · 이어가기 코드 · CI',
['전달된 링크를 다른 사람이 열 때','코드를 두 번 쓸 때'],branch='새 가지 `M1-1219-CG` 를 storeport main 에서 · PR 하나')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'발부 M3-1219-BX(Wing 반응 1 · BW 시간 초과) · R0-1219-DN(#712 머지 커밋) · M1-1219-CG(C2-1)','이건 꼭 고쳐야 하거든.')
hand([(r'^- M1: .*$','- M1: CF #712 main 맞춤 → **CG(C2-1 서명 링크 · 두뇌)**'),(r'^- M3: .*$','- M3: BW 60분 초과 push 0 → **BX(Wing 반응 1 · 작게)**'),(r'^- R0: .*$','- R0: DM #718 APPROVE → **DN(#712 머지 커밋)**'),(r'M1-1219-CG · M2','M1-1219-CH · M2'),(r'M3-1219-BX · R0-1219-DN','M3-1219-BY · R0-1219-DO')])

exec(open('/home/claude/oke/lib.py').read())
import subprocess
NV='\n- 🔴 `--no-verify` 금지.'
mk('M2-1219-BX','storeport','POS','🔴 M2-1219-BW: **POS 검색 목록에서 돈을 낸 주문이 "Not paid"** — 직원이 돈을 두 번 받을 수 있음 · 손님에게 잘못 나가는 돈 문제','POS fork 화면(칩은 서버 값을 그대로 씀).','`m2/M2-1219-BW-report.md` · `apps/commerce-core/src/api/admin/pos/orders-list/route.ts`(314 근처)',
'POS 주문 검색 목록 — 결제 상태가 null 로 나오는 것 고치기','같은 주문이 기본 목록에서는 Paid, 검색 목록에서는 Not paid 다. 직원이 검색으로 찾은 주문에 돈을 다시 받을 수 있다.',
'1. 원인부터: 검색 길에서 `payment_status` 가 왜 null 인지(읽는 칸 · 계산 · Medusa 2.17.2 규칙). 리포트 첫머리에.\n2. 기본 목록과 같은 값으로. 현금 · QRIS · Wing 결제 · 환불 · 미결제 다섯 가지 시험.\n3. 손님 마스킹 시험 그대로 초록.\n4. 날짜 칩 꼴 "5 Dec"(fork nit 1)은 이번에 안 한다 — 다음.'+NV,
'- PR 본문: 원인 · 앞뒤 표.','`apps/commerce-core/src/api/admin/pos/orders-list/**` · 그 시험.','M2-1219-BX · storeport #<번호> · head <sha> · 다섯 상태 맞음 · 마스킹 초록 · CI',
['검색어가 번호 · 이름 · 빈칸일 때 모두','결제가 둘(부분 환불)인 주문'],branch='새 가지 `M2-1219-BX` 를 storeport main 에서 · PR 하나')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip(); H=T[11:16]
plan(T,f'12-21 {H} WIB — 🔴 **머지: 진짜 AI 스위치(#701) · POS 주문 목록 픽업 날짜(fork #371)**. 한 달 쓴 돈 기억(#703)은 #701 squash 로 부딪혀 오케가 main 을 합쳐 올림(바뀐 줄 = #703 자기 커밋과 똑같음 확인) → CI 뒤 머지 → 그다음 Kyu 열쇠 안내. Wing 안 가짜 AI(#704) APPROVE · heavy 대기. 새로 찾은 돈 문제: POS 검색 목록에서 낸 주문이 Not paid → M2.','머지 #701 · fork #371 · #703 main 맞춤(오케 a8dd0d8) · 발부 M2-1219-BX(POS 검색 결제 상태)','그 안에서 ai 와 대화도 해보고싶어.')
hand([(r'^허브\(진행 → 큐\) · .*$',f'허브(진행 → 큐) · {H} WIB:'),(r'^- M2: .*$','- M2: **BX(POS 검색 목록 결제 상태 null · 돈 문제)**'),(r'^- M0: .*$','- M0: 비어 있음'),(r'^- M1: .*$','- M1: 비어 있음'),(r'^- M3: .*$','- M3: 비어 있음'),(r'^- R0: .*$','- R0: **DA(#705 리뷰)**'),
(r'^- 머지됨: .*$','- 머지됨: #696 · #694 · #693 · #698 · #699 · #700 · #702 · **#701(스위치)** · fork **#371** · relay #401 · #402. 대기: #703(오케 main 맞춤 a8dd0d8 · CI) → 열쇠 안내 · #704(heavy) · #705(리뷰).'),(r'M2-1219-BX · M3','M2-1219-BY · M3')])

exec(open('/home/claude/oke/lib.py').read())
import subprocess
rv('M0-1219-BW','storeport','POS',706,'M2-1219-BX','9bf9801f','M2-1219-BX','🔴 POS 검색 목록에서 낸 주문이 "Not paid"(돈을 두 번 받을 위험) · storeport PR **#706** **첫 판정**',
'"검색 목록과 기본 목록의 결제 상태가 다름 · 손님 이름이나 전화가 더 보임 · 환불 · 부분 결제 상태가 틀림 · CI 빨강"','`apps/commerce-core/src/api/admin/pos/orders-list/**`','POS 검색 결제 상태 리뷰','돈 문제다. 원인이 맞는지부터.',
'1. 현금 · QRIS · Wing 결제 · 환불 · 미결제 주문을 기본 목록과 검색 목록에서 나란히.\n2. 원인 설명이 코드와 맞는지.\n3. 20분 안에.\n'+RT,'POS 주문 검색.')
rv('R0-1219-DB','agilo-medusa-pos-fork','POS',372,'M0-1219-BV','a5d31e7753d1efc37d9db52982ddff587e17d9bf','M0-1219-BV','M2-1219-BW nit · POS fork PR **#372**(날짜 "5 Dec" · Awaiting pickup) **첫 판정**',
'"다른 주문의 칩이 바뀜 · 결제 안 된 픽업이 Awaiting pickup · 날짜가 틀린 꼴이면 깨짐 · CI 빨강"','POS `components/orders/OrderTypeChip.tsx` · `lib/order-status-label.ts`','POS 칩 리뷰','작은 PR 이다. 목록 밖 파일(리포트 첫머리)도 본다.',
'1. 주문 종류 · 상태 조합 표로. 15분 안에.\n'+RT,'POS 주문 목록 칩.')
for f in ['queue/r0/R0-1219-DB.md']:
    s=open(f).read().replace('리포 **storeport**','리포 **agilo-medusa-pos-fork**').replace('`CuriocityDevAi/storeport`','`CuriocityDevAi/agilo-medusa-pos-fork`').replace('storeport/pull/','agilo-medusa-pos-fork/pull/'); open(f,'w').write(s)
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'발부 M0-1219-BW(#706 리뷰) · R0-1219-DB(fork #372 리뷰)','계획서대로, DB 맞추도록 하자구.')
hand([(r'^- M0: .*$','- M0: **BW(#706 POS 검색 결제 상태 리뷰)** / BV = fork #372'),(r'^- R0: .*$','- R0: **DB(fork #372 리뷰)**'),(r'M0-1219-BW · M1','M0-1219-BX · M1'),(r'R0-1219-DB$','R0-1219-DC')])

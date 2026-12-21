exec(open('/home/claude/oke/lib.py').read())
import subprocess
rv('M1-1219-BY','storeport','상담봇',704,'M3-1219-BN','0d87b9f4','M3-1219-BN',AI+' · storeport PR **#704**(Wing 안 상담봇 = 시험해 보기와 같은 가짜 AI) **첫 판정**',
'"손님 길에서 진짜 AI 가 켜질 수 있음 · 잠긴 질문에 답함 · 지어낸 값 · 옛 설정(판 5) 길이 바뀜 · CI 빨강"','`apps/careagent-brain/src/web-chat/**`','Wing 안 상담봇 리뷰 — 쉬운 질문에 답하고 진짜 AI 는 못 켜나','Kyu 가 `ds wing on` 에서 처음으로 답을 받는 길이다.',
'1. 값 · 영업시간 · 위치 · 잠긴 넷 · 관련 없는 질문, 세 언어.\n2. 진짜 AI 스위치를 켠 상태에서도 이 길은 가짜인지.\n3. 20분 안에.\n'+RT,'`ds wing on` 묻기 칸.')
rv('R0-1219-DA','storeport','Wing',705,'M2-1219-BV','f484fd35','M2-1219-BV(PR 본문 — 리포트는 시간 초과로 없음)','M3-1219-BM 이 찾은 "담기 씹힘" · storeport PR **#705** **첫 판정**',
'"열자마자 담기가 여전히 씹힘 · 두 번 누르면 두 개 · 실패해도 글 없음 · 다른 담기 길이 바뀜 · CI 빨강"','`apps/wing/src/modules/products/**` · `src/wing/pickup/product-picker.tsx`','Wing 담기 씹힘 리뷰','진짜 손님이 겪을 문제다. 느린 서버 흉내로 직접.',
'1. 열자마자 누르기 · 느린 3G · 두 번 누르기 · 폰 375(WebKit) · 1280.\n2. `1-indonesian` 설계심 걷기가 이 PR 로 초록이 되는지(가능하면).\n3. 25분 안에.\n'+RT,'상품 화면을 열자마자 담기.')
rv('M2-1219-BW','agilo-medusa-pos-fork','POS',371,'R0-1219-CZ','51aef986','R0-1219-CZ',DB+'**9b** · POS fork PR **#371**(주문 목록 픽업 날짜) **첫 판정**',
'"Wing 주문이 아닌 주문이 달라짐 · 손님 이름이나 전화가 더 보임 · 날짜가 틀린 꼴이면 화면이 깨짐 · CI 빨강"','POS `components/orders/OrderTypeChip.tsx` · `lib/pos-order-adapter.ts`','POS 픽업 날짜 리뷰','작은 PR 이다.',
'1. 진짜 storeport 서버(가능하면 `ds store on`)에 붙여 Wing 주문 하나가 POS 목록에 픽업 날짜로 보이는지.\n2. 15분 안에.\n'+RT,'POS 주문 목록의 픽업 칩.')
for f in ['queue/m2/M2-1219-BW.md']:
    s=open(f).read().replace('리포 **storeport**','리포 **agilo-medusa-pos-fork**').replace('`CuriocityDevAi/storeport`','`CuriocityDevAi/agilo-medusa-pos-fork`').replace('storeport/pull/','agilo-medusa-pos-fork/pull/'); open(f,'w').write(s)
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip(); H=T[11:16]
plan(T,f'12-21 {H} WIB — 한 달 쓴 돈 기억(#703) APPROVE · 스위치(#701)와 같이 무거운 검사 대기. Wing 안 가짜 AI(#704) · 담기 씹힘(#705) · POS 픽업 날짜(fork #371) 착지 → 리뷰.','발부 M1-1219-BY(#704) · R0-1219-DA(#705) · M2-1219-BW(fork #371)','그 안에서 ai 와 대화도 해보고싶어.')
hand([(r'^허브\(진행 → 큐\) · .*$',f'허브(진행 → 큐) · {H} WIB:'),(r'^- M1: .*$','- M1: **BY(#704 리뷰)**'),(r'^- M2: .*$','- M2: **BW(fork #371 리뷰)** / BV = #705(담기 씹힘)'),(r'^- R0: .*$','- R0: **DA(#705 리뷰)** / CZ = fork #371'),(r'M1-1219-BY · M2-1219-BW','M1-1219-BZ · M2-1219-BX'),(r'R0-1219-DA$','R0-1219-DB')])

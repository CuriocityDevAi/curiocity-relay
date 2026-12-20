exec(open('/home/claude/oke/lib.py').read())
import subprocess
H396=subprocess.check_output("gh api repos/CuriocityDevAi/curiocity-relay/pulls/396 --jq .head.sha",shell=True,text=True).strip()
rv('M2-1219-BR','relay','설계심',396,'R0-1219-CP',H396,'R0-1219-CP + M1-1219-BO(#397 · 코어 시험 3줄)',DB+'**4a** — `ds store on` 으로 다섯 칸이 한 DB · relay PR **#396** **첫 판정**',
'"다섯 칸 가운데 하나라도 안 뜸 · POS 와 Wing 의 상품이나 사진이 다름 · Toko Uji 가 보임 · 끈 뒤 남는 것 · 가게 사실 값이나 진짜 사진이 relay 에 들어감 · 다른 앱(care · wing 하나짜리)이 전과 다르게 뜸 · 코어 시험이 약해짐 · CI 빨강"',
'`sim/apps/one-shop/**` · 코어 시험 3줄','POS + Wing 한 DB 설계심 리뷰 — 같은 가게를 보나','Kyu 가 "DB 맞추도록 하자구" 라고 한 일의 본체다. POS 에서 판 것이 Wing 쪽 재고에 반영되는 것은 다음 일감(4b)이다.',
'1. 이 가지로 `ds store on` → 다섯 칸 · POS 상품 4 = Wing 상품 4 · 사진 · 가게 이름. 켜는 시간 · Air 메모리.\n2. 켜는 도중 끄기 · 두 번 켜기 · 끈 뒤 남는 것.\n3. relay 에 가게 사실 값 · 진짜 사진 · 로고가 없는지(`git diff` 로 파일마다).\n4. 처음 크게 보이는 두 칸이 POS 와 Wing 이 아닌 것(코어 일감)은 blocker 아님.\n5. 30분 안에.\n'+five5,'`ds store on` 한 번 · 다섯 칸.')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip(); H=T[11:16]
plan(T,None,'relay #397 을 #396 가지에 머지 · #396 base 를 main 으로 · 발부 M2-1219-BR(#396 리뷰)','계획서대로, DB 맞추도록 하자구.')
hand([(r'^허브\(진행 → 큐\) · .*$',f'허브(진행 → 큐) · {H} WIB:'),(r'^- M1: .*$','- M1: 비어 있음'),(r'^- M2: .*$','- M2: **BR(한 DB 4a relay #396 리뷰)**'),(r'M2-1219-BR · M3','M2-1219-BS · M3')])

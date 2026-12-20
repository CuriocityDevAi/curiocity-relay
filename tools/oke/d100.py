exec(open('/home/claude/oke/lib.py').read())
import subprocess
H=subprocess.check_output("gh api repos/CuriocityDevAi/curiocity-relay/pulls/401 --jq .head.sha",shell=True,text=True).strip()
rv('R0-1219-CV','relay','설계심',401,'M3-1219-BK',H,'M3-1219-BK',DB+'**6** · relay PR **#401** **첫 판정**',
'"초록인데 실제로는 확인하지 않는 걷기 · 안 되는 것을 초록으로 꾸밈 · 범위 밖 코어 고침이 다른 앱을 바꿈 · 안내가 처음 보는 사람에게 틀림 · CI 빨강"','`sim/apps/one-shop/e2e/**` · `docs/plans/store-guide.md` · 범위 밖 한 줄','한 DB 걷기 · 안내 리뷰','Kyu 가 아침에 이 안내를 보고 `ds store on` 을 켠다.',
'1. 이 가지로 `ds store on` → 걷기 5개 · 일부러 Wing 값 하나를 바꿔 빨강인지.\n2. 리포트 첫머리의 "범위 밖 한 줄" 이 안전한지.\n3. 안내를 처음 보는 사람으로 따라 해 보고 막힌 곳.\n4. 25분 안에.\n'+five5,'`ds store on` 안내.')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip(); Hh=T[11:16]
plan(T,f'12-21 {Hh} WIB — **머지: 상품 화면에서 레터링 · 픽업 고르기(#697)** · **설계심 코어 둘 + 은행 칸 POS QR(relay #399 + #400)** — `ds store on` 에서 POS · Wing 이 첫 줄에 크게, POS QR 도 은행 칸에. 한 DB 걷기 · 안내(relay #401) 리뷰로.','머지 #697 · relay #400 · #399 · 발부 R0-1219-CV(relay #401 리뷰)','계획서대로, DB 맞추도록 하자구.')
hand([(r'^허브\(진행 → 큐\) · .*$',f'허브(진행 → 큐) · {Hh} WIB:'),(r'^- M2: .*$','- M2: 비어 있음 → 다음 = Wing 상품 화면에 남은 수 · 장바구니에 고른 픽업'),(r'^- M3: .*$','- M3: 비어 있음 / BK = relay #401'),(r'^- R0: .*$','- R0: **CV(relay #401 리뷰)**'),(r'R0-1219-CV$','R0-1219-CW')])

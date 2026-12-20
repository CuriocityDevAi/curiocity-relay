exec(open('/home/claude/oke/lib.py').read())
import subprocess
assert not os.path.exists('status/claims/R0-1219-CG.json')
s=open('queue/r0/R0-1219-CG.md').read().replace('R0-1219-CG','R0-1219-CI'); w('queue/r0/R0-1219-CI.md',s); os.remove('queue/r0/R0-1219-CG.md')
rv('R0-1219-CH','storeport','Wing',688,'M2-1219-BJ','1ea911d5','M2-1219-BJ(PR 본문 — 리포트는 시간 초과로 없음)','🔴 **Kyu 12-21 00:40 JST 넓은 화면 시안 "좋아."** · **M2-1219-BJ**(넓은 화면 가) storeport PR **#688** **첫 판정**(마지막 커밋은 오케의 문서 등록 한 줄)',
'"폰 화면이 달라짐 · 담기 · 장바구니가 전과 다르게 됨 · 768 ~ 1920 에서 글이나 단추를 못 봄 · 눌러도 아무 일 없는 링크 · 두 언어 가운데 하나가 빠짐 · 시험에서 확인하던 것이 빠짐"',
'`apps/wing/src/**` · `docs/design/wing-20261220/**`','Wing 넓은 화면 리뷰 — 노트북에서 시안대로이고 폰은 그대로인가','Kyu 가 일어나서 노트북으로 볼 화면이다.',
'1. `docs/design/wing-20261220/WIDE.md` 통과 기준 1 ~ 4. 폰 픽셀 비교는 내 손으로 몇 장만 다시.\n2. 1280 × 720 노트북에서 상세의 담기 단추 · 장바구니의 결제 단추가 보이는지(크롬 · WebKit).\n3. PR 본문의 "시안과 다른 점" 이 모두 까닭이 있는지. "한 시안에 있는데 본문에 없는 것"만 찾는다.\n4. 25분 안에.\n'+RT,'노트북에서 첫 화면 · 메뉴 · 상세 · 장바구니.')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip(); H=T[11:16]
plan(T,f'12-21 {H} WIB — **Wing 넓은 화면 가(#688)** 올라옴 → 리뷰 줄. 픽업 · QR · 완료 · 취소(#685) 리뷰와 무거운 검사 중. L2 만드는 중. `ds care on` 묶음(#683 · #687 · relay #390)은 좁은 확인 줄.','발부 R0-1219-CH(#688 리뷰) · relay #394 리뷰는 R0-1219-CI 로 뒤로','나는 wing 을 바뀐 디자인으로 빨리 써보고 싶고')
hand([(r'^허브\(진행 → 큐\) · .*$',f'허브(진행 → 큐) · {H} WIB:'),
(r'^- M2: .*$','- M2: **BK(넓은 화면 나)** → BL(relay #395 리뷰) / BJ = storeport #688(오케가 feature-map 한 줄을 더해 1ea911d5 로 올림)'),
(r'^- R0: .*$','- R0: **CE(storeport #685 리뷰)** → **CF(storeport #687 · #683 · relay #390 좁게)** → **CH(storeport #688 리뷰)** → CI(relay #394 리뷰)'),
(r'R0-1219-CH$','R0-1219-CJ')])

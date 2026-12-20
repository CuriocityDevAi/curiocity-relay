exec(open('/home/claude/oke/lib.py').read())
import subprocess
mk('M1-1219-BM','relay','설계심','R0-1219-CN **APPROVE**(relay #394 · 네 M1-1219-BE) — main 과 `scripts/sim-up.mjs` 가 부딪혀 머지를 못 함','다른 파일은 고치지 않는다.','relay #394 · main 의 `scripts/sim-up.mjs`(relay #390 · `ds care on` 이 고침)',
'relay #394 를 main 에 맞추기 — `sim-up.mjs` 부딪힘 풀기','네 굽기 · 묶음 켜기와 main 에 들어간 `ds care on`(열쇠 파일 자리 넘기기)이 같은 파일을 고쳤다. 둘 다 살린다.',
'1. 네 가지 `M1-1219-BE` 에 main 을 합치고 `scripts/sim-up.mjs` 의 부딪힘을 둘 다 살려 푼다. `sim-unit-floor.txt` 는 합친 뒤 센 값.\n2. `ds care on` · `ds wing on` 을 이 가지로 켜고 끄기 · 남는 것 0. 상담봇은 열쇠 파일 자리만 넘기는지(main 의 `boot.json` 그대로).\n3. 20분 안에.',
'- PR 본문에 한 줄.','`scripts/sim-up.mjs` · `sim-unit-floor.txt`.','M1-1219-BM · relay #394 · head <sha> · care · wing 켜고 끄기 남는 것 0 · CI',branch='네 가지 `M1-1219-BE`(PR #394)에 이어서')
D='relay `docs/plans/sim-pos-wing-one-db-plan-20261220.md` 의 4a 줄 · 5절'
mk('R0-1219-CP','relay','설계심',DB+'**4a**','`sim/core/**` 는 읽기만 · storeport 는 고치지 않는다.',D+' · 네 R0-1219-BX 리포트의 "4b 가 알아야 할 것" · `m0/M0-1219-BH-report.md` · relay #394 본문(묶음 켜기)',
'한 DB 4a — 가게 어댑터: 다섯 칸이 한 DB 로 뜨기','POS · Wing · 관리 화면이 같은 가게 자료 하나를 보는 설계심 화면이다. Kyu 가 "계획서대로, DB 맞추도록 하자구" 라고 한 일의 본체다.',
'1. 계획서 4a 줄의 파일 다섯(manifest · sim.config · boot · seed products · seed stores)과 통과 기준(다섯 칸 200 · 상품과 사진이 POS · Wing 에서 같음 · 코어의 Store 이름 = Soopsok Sweets · "Toko Uji" 0곳).\n2. 묶음으로 켜면 Wing 의 boot 가 안 도므로 화면 서버(8387)와 `wing-p8386.json` 을 4a 가 직접 만든다. 가게 서버는 8386.\n3. 처음 켰을 때 크게 보이는 두 칸 = POS 와 Wing(계획서 5절 3).\n4. relay #394(묶음 켜기)가 아직 main 에 없으면 그 가지 위에서 만들고 PR 본문에 적는다.\n5. 가게 사실 값 · 사진 · 로고는 relay 에 올리지 않는다(지어낸 견본 값 · 가짜 사진). storeport 의 씨앗 파일 이름만 가리킨다.',
'- PR 본문: 켜는 명령 · 시간 · 사진 한 장(가짜 자료).','`sim/apps/store/**` · 그 시험.','R0-1219-CP · relay #<번호> · head <sha> · 다섯 칸 200 · 상품 같음 · Toko Uji 0 · 남는 것 0 · CI',
['켜는 도중 끄기 · 두 번 켜기 · 한 칸이 안 뜸','다른 앱(care · wing 하나짜리)이 전과 같이 뜨는지','Air 의 메모리(허브 다섯이 같이 돈다) — 켤 때 쓰는 양을 숫자로'],
branch='새 가지 `R0-1219-CP` 를 relay main 에서(relay #394 가 아직이면 `M1-1219-BE` 위에서) · PR 하나')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip(); H=T[11:16]
plan(T,f'12-21 {H} WIB — 머지: 얇은 타임라인(relay #395 · 한 DB 3b) · Wing 걷기 시험(relay #393). 상담봇 L2 + L3(#694) 고치는 중 · W2(#695) · W3 만드는 중. 한 DB 4a 시작.','머지 relay #395 · #393 · 발부 M1-1219-BM(#394 부딪힘 풀기) · R0-1219-CP(한 DB 4a)','계획서대로, DB 맞추도록 하자구.')
hand([(r'^허브\(진행 → 큐\) · .*$',f'허브(진행 → 큐) · {H} WIB:'),
(r'^- M1: .*$','- M1: **BL(#692 좁은 재확인)** → BM(relay #394 · sim-up.mjs 부딪힘 풀기) → 다음은 #694 리뷰(M3-1219-BF 가 끝난 뒤 발부)'),
(r'^- R0: .*$','- R0: **CP(한 DB 4a)** / 끝낸 리뷰: #693 L5 APPROVE(머지는 #694 뒤) · relay #394 APPROVE(부딪힘) · relay #395 머지'),
(r'^- 다음 ID.*$','- 다음 ID: M0-1219-BO · M1-1219-BN · M2-1219-BQ · M3-1219-BG · R0-1219-CQ')])

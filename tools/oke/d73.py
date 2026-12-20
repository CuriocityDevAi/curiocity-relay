exec(open('/home/claude/oke/lib.py').read())
mk('M0-1219-BH','relay','설계심',DB+'**3b**(3a = relay #388 머지됨)','`lane-host.*` · `app.js` 는 nit 두 줄만.','relay main `docs/plans/sim-pos-wing-one-db-plan-20261220.md` 의 3b 줄과 범용 5항 표 · `m3/M3-1219-AY-report.md`(nit 1 · 2)',
'한 DB 3b — 칸이 넷 이상이면 타임라인을 얇게','칸이 다섯이면 타임라인이 높이 610 을 차지해 정작 앱 화면이 아래로 밀린다. 평소에는 한 줄로 얇게, 누르면 펼치게 한다.',
'1. 통과 기준(표 그대로): 칸 다섯에서 한 줄 높이 28 안팎 · 누르면 펼침 · 칸 셋 이하는 그대로.\n2. 접힌 줄에도 지금 어느 칸의 무슨 화면인지 · 걸음 수가 보인다. 키보드로도 펼친다. 펼침 여부는 기억한다.\n3. 리뷰 nit 두 개: 꺼진 칸의 크기를 잊지 않기(`lane-host.js:225`) · 기억한 크기에 위쪽 한계(`:230`).',
'- PR 본문: 앞뒤 사진 · 선택 3줄.','`sim/core/shell/renderer.js` · `sim/core/shell/timeline-select.css` · `lane-host.js`(nit 두 줄) · 그 시험 · `.github/workflows/sim-unit-floor.txt`.','M0-1219-BH · relay #<번호> · head <sha> · 한 줄 높이 N · 칸 셋 이하 그대로 · charter 36 · CI',
['칸 셋 이하에서 main 과 사진이 같은지','말풍선 · [버리기] · [통과로 종료] 를 접힌 채로도 쓸 수 있는지','걸음이 100개를 넘을 때 느려지지 않는지','Safari 엔진에서도'])
T="2026-12-20T23:56:00+07:00"
plan(T,None,'머지 relay #388(칸 줄 바꿈 · 순서 바꾸기) · 발부 M0-1219-BH(한 DB 3b) · S2 는 relay #390 으로 열림(리포트 전)','계획서대로, DB 맞추도록 하자구.')
hand([(r'^허브\(진행 → 큐\) · .*$','허브(진행 → 큐) · 16:56Z:'),
(r'\*\*BG\(Wing 새 디자인 2나 · 결제 칸 · QR · 완료 · 취소\)\*\*','**BG(Wing 새 디자인 2나 · 결제 칸 · QR · 완료 · 취소)** → BH(한 DB 3b)'),
(r'^- M1: \*\*BC\(S2 · 16:35Z 시작\)\*\*','- M1: **BC(S2 · 16:35Z 시작 · relay #390 열림)**'),
(r'^- M3: AY\(relay #388 리뷰\) → AZ','- M3: AZ'),
(r'^- 한 DB: 1 머지됨\(relay #387 · 778a2d4\)','- 한 DB: 1(relay #387) · 3a(relay #388) 머지됨'),
(r'M0-1219-BH · M1-1219-BF','M0-1219-BI · M1-1219-BF')])

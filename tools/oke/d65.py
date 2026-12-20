exec(open('/home/claude/oke/wing.py').read());exec(open('/home/claude/oke/prebreak.py').read())
x=build('M0-1219-BC','m0','','🔴 **Kyu 12-21 00:24 JST "이렇게 나와. #3에서막힘."**(맥북 Safari · `ds care on` · 시험해 보기 본문이 빔)','설계심 칸 배치는 M1-1219-AY 몫(`sim/core/shell/` 의 배치 코드는 읽기만). storeport 화면을 고쳐야만 하면 storeport 에 PR 하나 더(`apps/careagent-admin/src/` 의 모양만).',
'`sim/apps/careagent-admin/**` · `sim/core/front/front.mjs` · `sim/core/shell/lane-host.*` · storeport main 의 `apps/careagent-admin/src/pages/trial/**` · `src/app.css` · `src/frame/**`',
'상담봇 [시험해 보기] 가 Safari 설계심에서 빈 화면 — 원인 찾고 고치기',
'Kyu 가 맥북 Safari 로 설계심을 열고 앱을 Toko Kue Zuvelo 로 바꾼 뒤 봇 운영 → 시험해 보기를 눌렀더니, 위 띠와 아래 메뉴는 나오는데 가운데가 새까맣게 비었다. 다음은 진짜 AI 를 이 화면에서 써 볼 차례라 먼저 고쳐야 한다.',
'''1. **오케가 이미 본 것**(다시 하지 않아도 됨): storeport main 006fa91 을 리눅스 크롬에서 ① 화면만 ② 설계심 안에서 같은 순서로 눌렀을 때 **정상**(본문이 다 나옴 · 크기 정상 · 오류 0). 그래서 Safari 를 의심하지만 **확정이 아니다**. Kyu 화면은 어두운 모드 · 칸 ×0.84 · 폭 390 · 메뉴 밑줄은 봇 운영에 옮겨 가 있고 타임라인은 "알 수 없는 화면 (/who)" 그대로다.
2. 진짜 Safari 또는 Safari 엔진(Playwright webkit)으로 같은 순서를 밟아 재현한다(어두운 모드 · 앱 바꾸기 먼저 / 나중 · /who 를 아래로 내린 뒤 옮기기 · 칸 크기 바꾸기). Air 에 켜져 있는 Kyu 의 설계심은 건드리지 않는다 — 다른 포트에 따로 띄운다. 재현이 안 되면 억지로 고치지 말고 해 본 것을 적고 Kyu 가 해 볼 한 가지를 제안한다.
3. 원인을 파일:줄로 적고 **가장 작은 고침**. 고침을 빼면 빨강인 시험을 Safari 엔진으로 하나.
4. 타임라인이 `/trial` · `/flow` 로 옮겨도 "알 수 없는 화면 (/who)" 인 것도 같이 고친다(메뉴 9개의 이름이 나와야 함 — 설정으로).
5. 메뉴 9개 모두 Safari 엔진에서 본문이 비지 않는지 걷는 시험을 `e2e/walks.json` 에 더한다. [시험해 보기] 는 **영업시간** 단추를 눌러 답이 나오는 것까지.''',
'- PR 본문: 원인 한 줄 · 고침 · Kyu 실기 안내 5줄(`ds care off` → `ds care on` 부터).',
'`sim/apps/careagent-admin/**` · 원인이 있는 파일 한두 곳.',
'M0-1219-BC · relay #<번호>(· storeport #<번호>) · head <sha> · 재현 됨/안 됨 · 원인 <한 줄> · 메뉴 9/9 Safari 엔진 · CI')
x=x.replace('- 계획서 9절  줄은 오케가 고친다(파일 겹침 막기).\n','')
x=prebreak(x,['크롬에서 전과 똑같은지(메뉴 9개)','칸을 폰 · 작은 폰 · 컴퓨터로 바꿔도 비지 않는지','새로고침과 주소 바로 열기(`/trial?app=…`)에서도 되는지','다른 설계심(Wing · POS)의 화면이 그대로인지'])
w('queue/m0/M0-1219-BC.md',x)
f='ledger/handoff-20261221.md';s=open(f).read()
s=s.replace('다음 ID: M0-1219-BC','다음 ID: M0-1219-BD').replace('- 멈춤: M2-1219-BA','- 🔴 M0-1219-BC = 상담봇 [시험해 보기] 가 Kyu Safari 에서 빈 화면(Kyu 00:24 JST) · 크롬에서는 정상 · 맨 앞\n- 착지(15:24Z): M0-1219-BA(#675 리뷰 = R0-1219-BQ) · M0-1219-BB(#672 8aea488a → M2 아닌 때는 R0/M1 이 좁은 확인) · R0-1219-BP(storeport #677 가게 이름 · 리뷰 필요 · R0 아닌 허브) · 설계서의 새 길 = S1 → S2 와 L1 → L2 → L3 → L7 → L8\n- 멈춤: M2-1219-BA',1)
open(f,'w').write(s)

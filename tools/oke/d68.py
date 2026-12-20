exec(open('/home/claude/oke/lib.py').read())
assert not os.path.exists('status/claims/M3-1219-AX.json')
x=open('queue/m3/M3-1219-AX.md').read();os.remove('queue/m3/M3-1219-AX.md')
x=x.replace('M3-1219-AX','M0-1219-BE').replace('`m3/M0','`m0/M0').replace('은 시작할 때 R0-1219-BR 이 APPROVE 였을 때만** 같이 넣는다. 아니면 기다리지 말고 #669 만.','도 APPROVE 다**(`r0/R0-1219-BR-report.md`) — 같이 넣는다. 그 리포트의 "충돌 풀기" 표를 그대로 따른다.').replace(' · `r0/R0-1219-BR-report.md`(있으면)',' · `r0/R0-1219-BR-report.md`')
w('queue/m0/M0-1219-BE.md',x)
mk('M0-1219-BF','storeport','상담봇','🔴 **Kyu 12-21 00:24 JST "이렇게 나와. #3에서막힘."**(Safari 빈 화면) · 네 리포트 M0-1219-BC 의 남은 의심','`src/pages/**` 는 건드리지 않는다.','네 `m0/M0-1219-BC-report.md` · storeport `apps/careagent-admin/src/frame/index.tsx` · `src/app.css`',
'상담봇 관리자 — 메뉴를 옮기면 가운데 칸을 새로 그리기(Safari 빈 화면 예방)',
'Kyu 의 Safari 에서 시험해 보기가 까맣게 비었는데 재현은 안 됐다. 네가 의심한 "긴 화면을 내린 채 짧은 화면으로 옮길 때" 를 원인과 상관없이 없애는 작은 고침이다. 덤으로 메뉴를 옮기면 늘 맨 위부터 보인다(지금은 내린 자리가 남는다).',
'1. `<main className="page" key={appId}>` 의 key 에 화면 주소(pathname)를 더해, 메뉴를 옮길 때마다 스크롤 칸이 새로 생기게 한다. 비용의 두 탭 사이에서는 탭 줄이 깜빡이지 않게 첫 마디만 쓴다.\n2. 아직 적용하지 않은 초안(바꾼 설정)은 메뉴를 옮겨도 남아야 한다.\n3. 시험: 긴 화면을 끝까지 내린 뒤 옮기면 맨 위 · 초안 유지 · Safari 엔진에서 **사진의 가운데 칸이 한 가지 색이 아님**(그려졌나)을 본다.\n4. PR 본문에 "원인은 확정 못 함 · 예방" 이라고 쓴다.',
'- PR 본문에 앞뒤 사진.','`apps/careagent-admin/src/frame/index.tsx` · 그 시험 · e2e 하나.','M0-1219-BF · storeport #<번호> · head <sha> · 옮기면 맨 위 · 초안 유지 · Safari 엔진 그림 시험 · CI',
['키보드로 메뉴를 옮긴 뒤 초점이 사라지지 않는지','흐름 그림이 옮겨 다녀도 제 크기로 뜨는지','앱을 바꾼 뒤 · 주소로 바로 열기 · 새로고침에서 그대로인지'])
rv('R0-1219-BU','relay','설계심',389,'M0-1219-BC','b41d9d9b2','M0-1219-BC','🔴 **Kyu 12-21 00:24 JST** · 상담봇 관리자 설계심 — **M0-1219-BC 착지** relay PR **#389** **첫 판정**',
'"상담봇 · Wing · POS 설계심이 전과 다르게 뜸 · 화면 이름이 틀린 화면에 붙음 · 걷기 시험이 늘 초록이라 아무것도 안 잡음 · 기존 시험이 약해짐 · CI 빨강"',
'`sim/apps/careagent-admin/**`','상담봇 설계심 — 메뉴 이름과 걷기 시험 리뷰',
'타임라인에 "알 수 없는 화면" 이라고 나오던 것을 고치고, 메뉴 9개를 다 눌러 보는 시험을 넣었다. 빈 화면 자체는 재현이 안 돼 고치지 않았다(따로 예방 일감). 10분짜리 확인이다.',
'1. 이름 12개가 storeport main 의 `src/screens.ts` 와 맞는지.\n2. 걷기 4/4 를 Safari 엔진과 크롬에서 한 번씩 · 메뉴 글 하나를 바꾸면 빨강인지.\n'+five5,'타임라인에 메뉴 이름이 나옴.')
T="2026-12-20T23:05:00+07:00"
plan(T,None,'#676 APPROVE(검사 도는 중) · #677 은 자리표 4줄만(R0-1219-BT) · Safari 빈 화면 재현 안 됨 → 예방 고침 M0-1219-BF · 상담봇 묶음 4 를 M3 에서 M0-1219-BE 로 옮김(M3 가 아직 앞 일 중) · relay #389 리뷰 R0-1219-BU','응 자동작업을 쭉 진행해줘')
hand([(r'^허브\(진행 → 큐\) · .*$','허브(진행 → 큐) · 16:05Z:'),
(r'^- M0: BC.*$','- M0: **BE(상담봇 묶음 4 = #669 + #673 · 끝나야 L1)** → BF(메뉴 옮기면 새로 그리기 — Safari 예방) / BC 착지 = relay #389 · 빈 화면 재현 안 됨'),
(r'^- M3: AW\(Wing.*$','- M3: AW(Wing 상품이 관리 화면 따라 · 15:09Z 시작) → AY(relay #388 리뷰)'),
(r'^- M1: \*\*BA.*$','- M1: **BA(S1 관리자 서버 · storeport #678 열림)** → BB(relay #387 리뷰)'),
(r'^- R0: BS.*$','- R0: BT(#677 feature-map) → BU(relay #389 리뷰) / #675(1c65327b) · #676(1411a8af) APPROVE → heavy 초록이면 squash · #677 은 BT 뒤 CI 초록이면 squash(코드 통과) · #677 머지 → 11b(모든 실패에서 기본값)'),
(r'다음 ID: M0-1219-BE · M1-1219-BC · M2-1219-BF · M3-1219-AZ · R0-1219-BU','다음 ID: M0-1219-BG · M1-1219-BC · M2-1219-BF · M3-1219-AZ · R0-1219-BV')])

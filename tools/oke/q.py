bd=open('queue/r0/R0-1217-BD.md').read(); ar=open('queue/m2/M2-1217-AR.md').read()
five=ar[ar.index('7. **범용 5항**'):ar.index('## [DOC]')].rstrip()
five5='5'+five[1:]
std=ar[ar.index('## 상시 조항'):]
kq=' 원장 대사: '
K='Kyu 12-17 12:24 WIB "응 다른 앱들도 설계심에서 쓸수 있도록 범용적으로 설계해야해 체크해줘 특히 앞으로 careagent, wing, 그리고 todoboss앱 까지도 다 붙일거야" · 12-18 06:07 JST "2. 권고대로"(U2 relay #335 승인)'
G='- 🔴 실채널(`CuriocityDevAi/curiocity-sim-channel`)에 쓰지 않는다. 설계심 상시 서버(8094/8095) · 러너 relay 폴더(`~/projects/curiocity-relay`) · Air 설치본에 쓰지 않는다. 새 워크트리 · 시험 서버는 다른 포트(own-stack). 진짜 LLM · 진짜 WhatsApp · 진짜 결제 호출 0.'
def head(i,src,mins,led): return f'{i}\n모델: opus\n분류: 설계심\n출처: {src}\n예상: {mins}분\n왕복: 100\n원장 대사: {led}\n\n'
def review(i,hub,pr,ref,sha,src,led,blk,read,title,why,req,kyu):
    return head(i,'리뷰',30,led)+f'''## 고정 머리
- **리뷰만 한다**. 리포 **curiocity-relay** PR **#{pr}**(가지 `{ref}` · head `{sha}`). 시작할 때 head 전체 sha 를 다시 확인해 적는다. 바뀌었으면 바뀐 head 를 본다.
- 🔴 **리뷰를 올리기 전에 리포 이름과 PR 번호를 두 번 확인한다**(`CuriocityDevAi/curiocity-relay` #{pr}). 올린 뒤 리뷰 주소가 `curiocity-relay/pull/{pr}` 인지 다시 확인해 리포트에 적는다.
- 코드를 고치지 않는다. 판정은 GitHub PR 리뷰로 — 같은 계정이라 막히면 COMMENT 리뷰 본문 첫 줄에 `판정: APPROVE` 또는 `판정: CHANGES`.
{G}
- blocker 는 {blk}만. 나머지는 nit.
- **먼저 읽기**: `queue/{src[:2].lower()}/{src}.md` · `{src[:2].lower()}/{src}-report.md` · PR #{pr} 본문 · {read}.
- 🔴 **30분 안에 판정을 올린다**(오래 걸리는 시험은 마지막 1회 · 45분이 넘으면 못 돌린 시험은 "미검증"으로 적고 판정). 상한 60분.

# {title}

## 목적(쉬운 말)
{why}

## [REQ]
{req}

## [DOC]
- 없음(리뷰만). 리포트에 Kyu 확인 항목 한 줄: {kyu}

## [BUILD]
- 건드릴 파일: 없음 · 코드 수정 금지.

## [REPORT]
- 첫 줄 = `{i} · relay #{pr} APPROVE|CHANGES · blocker N nit N · 범용 5항 통과 N/해당 없음 N (빠짐 N) · 본 head <sha>` + 쉬운 말 결론 3줄(정말 되나 · 전과 똑같은가/안전한가 · 머지해도 되나)
- 리포트 경로 = `{hub}/{i}-report.md`
- PR 리뷰 주소 확인 · 실제로 친 명령 · 종료 코드 · 시험 합계
- 이연 순증감을 숫자로 적는다.

'''+std
def build(i,hub,unit,led,nov,read,title,why,req,doc,files,first):
    return head(i,'Kyu 승인',45,led)+f'''## 고정 머리
- 리포 **curiocity-relay** · 새 가지 `{i}`(origin/main 최신에서) · PR 하나.
{G}
- **먼저 읽기**: {read}.
- 겹치지 않기: {nov}
- 🔴 **30분 안에 중간 push** · 상한 60분.

# {title}

## 목적(쉬운 말)
{why}

## [REQ]
{req}
{five}

## [DOC]
{doc}
- 계획서 9절 {unit} 줄은 오케가 고친다(파일 겹침 막기).

## [BUILD]
- 건드릴 파일: {files}

## [REPORT]
- 첫 줄 = `{first}` + 쉬운 말 결론 3줄
- 리포트 경로 = `{hub}/{i}-report.md`
- 이연 순증감을 숫자로 적는다.

'''+std
P='docs/plans/sim-adapter-contract-v3-20261217.md'
w=lambda p,s:open(p,'w').write(s)
w('queue/m1/M1-1218-A.md',review('M1-1218-A','m1',353,'M0-1217-AA','a96ca6ba0','M0-1217-AA',K+' · H-1217-01 **U3** — **M0-1217-AA 착지** relay PR **#353** **첫 판정** · 설계심 우선',
'"MEROS 설계심이 전과 다르게 뜨거나 승인한 길 재생이 빨강 · v3 설정이 없는 앱(v2)이 안 뜸 · 백엔드가 안 떴는데 조용히 넘어감 · 시험 뒤 DB · 프로세스 · 포트가 남음(특히 정리 단계가 시험 DB 아닌 것을 지울 수 있음) · cmd 값 끼우기로 셸 명령이 새로 실행될 수 있음 · 기존 시험이 약해지거나 빨강 · 시험 흔들림 · CI 빨강 · 범용 5항 범위 안 빠짐"',
f'계획서 `{P}`(boot · backends 절)','설계심 범용화 U3 리뷰 — 무엇을 어떤 순서로 띄울지 앱 설정 파일에서 읽기',
'설계심은 지금까지 MEROS 서버 띄우는 법이 코드에 박혀 있었다. M0 가 이것을 앱 설정 파일(manifest.json)에서 읽게 바꿨다. Wing · Todoboss · CareAgent 를 붙이는 바탕이다. 처음 보는 눈으로 MEROS 가 전과 똑같이 뜨는지 · 다른 앱도 설정만으로 뜨는지 판정한다.',
'''1. **실제 실행**: `cd sim && npm run test:unit` · `node --test sim/core/replay/__tests__/boot-manifest.test.mjs` ×3 · sample-toy v3 기동 1회(레인 2 · 백엔드 200) · `node docs/plans/sim-contract-v3/check.mjs` · 마지막에 `npx playwright test -c scripts/__tests__/sim-replay` 1회(허브 동시 상한 3 으로 막히면 환경 오류로 적고 한 번만 다시 · 그래도 안 되면 미검증). 끝난 뒤 시험 DB · 프로세스 · 포트 0.
2. **정리 안전**: `stack.mjs` 의 DB 지우기가 이번 시험이 만든 이름만 지우는지 파일:줄로 확인 — 옛 코드의 이름 정규식 보호가 빠졌다면 대신 막는 것이 무엇인지 적는다.
3. **요구 대조**: `queue/m0/M0-1217-AA.md` [REQ] 항목별 한 줄(됨/안 됨 + 근거 파일:줄).
4. **겹침**: `git merge-tree --write-tree origin/main <head>`(main 은 #351 · #352 머지 뒤 바닥 502 — `sim-unit-floor.txt` 충돌은 nit) · `pull/348/head` 와 한 줄.
'''+five5,'설계심이 전과 똑같이 뜨고 승인한 길이 그대로 걸림.'))
w('queue/r0/R0-1218-A.md',review('R0-1218-A','r0',354,'M3-1217-X','72850c120','M3-1217-X','Kyu 12-18 06:07 JST "3. 권고대로"(K-1217-23 (B) Mac relay 용 러너 + 막는 설정 5가지) · H-1218-01 — **M3-1217-X 착지** relay PR **#354** **첫 판정**',
'"남이 연 PR(포크)의 코드가 Air 에서 돌 수 있는 길이 하나라도 있음 · 가드 점검이 빠진 가드를 초록으로 봄 · 러너 사용자가 Kyu 본 계정의 비밀 파일을 읽을 수 있는데 안내에 막는 단계가 없음 · 설치/지우기 스크립트가 자기 폴더 밖을 지우거나 상시 서버(8094/8095)를 죽일 수 있음 · 토큰이 로그 · 파일에 남음 · 켜는 변수 없이도 잡이 러너를 기다리며 PR 을 막음 · CI 빨강"',
'`docs/sim-e2e-runner.md` · `.github/workflows/sim-e2e.yml`','설계심 화면 시험 자동 러너 리뷰 — 공개 저장소에서 남의 코드가 Air 에서 안 도나',
'설계심 PR 마다 화면 시험 103개를 Air 에서 자동으로 돌리려고 한다. relay 는 공개 저장소라, 모르는 사람이 PR 을 열어 Air 에서 자기 코드를 돌리는 것을 막는 것이 핵심이다. 지금은 꺼 둔 채다. 켜기 전에 처음 보는 눈으로 막는 장치가 정말 막는지 판정한다.',
'''1. **실제 실행**: `node --test scripts/__tests__/sim-e2e-guard-check.test.mjs` · `node scripts/sim-e2e-guard-check.mjs` · 설치/지우기 스크립트는 **`--dry-run` 으로만** · `bash -n` 둘 다. 실제 등록 · 사용자 만들기 · 저장소 설정 변경은 하지 않는다.
2. **공격자 눈으로**: 포크 PR · 같은 저장소 가지 PR · workflow_dispatch · PR 이 워크플로 파일이나 가드 점검 스크립트 자체를 고친 경우 · PR 제목/가지 이름에 셸 명령을 넣은 경우 — 다섯 길마다 Air 에서 코드가 도는지 한 줄(근거 파일:줄). GitHub 설정(모든 외부 기여자 승인)이 없을 때와 있을 때를 나눠 적는다.
3. **망가뜨리기**(scratch · 커밋 금지): 가드 5개를 하나씩 빼서 점검이 5번 모두 빨강인지.
4. **Kyu 안내 대조**: `docs/sim-e2e-runner.md` ①~⑥ 을 처음 하는 사람 눈으로 읽고 빠진 단계 · 막힐 곳을 적는다. Kyu 홈 권한 755 를 어떻게 다루는지 포함.
'''+five5,'러너 등록 단계(K-1218-01)는 머지 뒤 오케가 쉬운 말로 다시 안내.'))
w('queue/m2/M2-1218-A.md',build('M2-1218-A','m2','U11',K+' · Q8 레인 종류 web|chat|events|native · H-1217-01 **U11**(U9 relay #352 머지됨 · 새 폴더) · 설계심 우선',
'**`sim/core/shell/lanes/events/**` 새 폴더** + `sim/core/shell/lanes/index.mjs` 에 events 한 줄만. `lanes/chat/**` · 기존 셸 파일(`flow.js` · `sidebar.js` · `intake.js` · `renderer.js` · `app.js`) · `stack.mjs` · `serve.mjs` · `sim/core/fakes/**`(U10 M3-1218-A 몫) 안 건드림. 셸에 실제로 끼우는 것은 U5 몫.',
f'계획서 `{P}` 2절 events 줄 · 2-1절(events = 줄 그림 + JSON) · 7절(Wing · Todoboss · CareAgent 의 events 레인) · `docs/plans/sim-contract-v3/*.example.json` · `lanes/chat/**`(U9 모양을 그대로 따름) · `r0/R0-1217-BD-report.md` nit 3개',
'설계심 범용화 U11 — 이벤트 레인(웹훅 · 큐 · 시계 일을 시간 줄로 보기)',
'Wing 결제 콜백이나 Todoboss 주문 받기처럼 화면 없이 뒤에서 일어나는 일은 지금 설계심에서 볼 수 없다. 이런 일을 "언제 · 무슨 일 · 요약" 한 줄씩 시간 순으로 보여 주는 레인 부품을 만든다. 대화 레인(U9)처럼 새 폴더에서만 만들고 설계심 화면에 끼우는 것은 다음 일감이다.',
'''1. 레인 설정(`events.sources[]{name,kind}` · `events.row{columns,time}`)과 이벤트 목록을 받아 줄을 그리는 모듈. 출처 종류 = `webhook_in` · `webhook_out` · `queue` · `outbox` · `clock` · `http_log`. 설정에 없는 출처나 모르는 종류는 회색 한 줄로 남긴다(조용히 빠지지 않게).
2. 시간 순 정렬(같은 시각이면 들어온 순서) · 시각은 설계심 시계 기준 · 출처별 거르기 · 줄을 누르면 원본 JSON 펼침(주소 · 전화번호 · 토큰 칸은 가림) · 빈 목록은 "아직 없음".
3. 단계 사진: 최근 줄 N 개 png + JSON 을 내놓는 함수. U9 의 사진 함수와 같은 모양.
4. 바닐라 DOM · 설치 0(U9 와 같음).
5. 시험: 단위(출처 6종 · 모르는 종류 · 정렬 · 거르기 · 가림 · 빈 목록) + 작은 e2e(견본 설정의 events 레인 모두 · 가로 스크롤 0 · 사진) ×3 흔들림 0 · `cd sim && npm run test:unit` · CI 3/3.
6. 망가뜨리기(scratch · 커밋 금지): 가림을 빼면 · 정렬을 빼면 각각 빨강 1회.''',
'- PR 본문: 바뀐 것 · 선택지 3줄 · U5 에서 끼울 한 줄 · 시험 화면 스샷 1장(이번엔 설계심 화면에 아직 안 보임).',
'`sim/core/shell/lanes/events/**`(새) · `sim/core/shell/lanes/index.mjs`(한 줄) · `.github/workflows/sim-unit-floor.txt`(CI 실측 값).','M2-1218-A · relay #<번호> · head <sha> · 단위 N/N · e2e ×3 · CI'))
w('queue/m3/M3-1218-A.md',build('M3-1218-A','m3','U10',K+' · Q4 의도 파악 = 정해진 가짜 답 · H-1217-01 **U10**(U9 relay #352 머지됨 · 새 폴더) · 설계심 우선',
'**`sim/core/fakes/**` 새 폴더 안에서만**. `sim/core/shell/**`(U9 · U11 · #348 몫) · `stack.mjs` · `serve.mjs` · `adapter-manifest.mjs`(U3 relay #353 리뷰 중) 안 건드림 — 기동에 끼우는 자리는 PR 본문에 "다음 일감 몫"으로 적는다.',
f'계획서 `{P}` 의 fakes 절 · 7-3절 CareAgent · 헌장 A1 · A2(가짜는 앱 밖 세계만) · `docs/plans/sim-contract-v3/careagent.example.json` 의 `fakes` · `channel` · `lanes/chat/model.mjs`(말 목록 모양) · storeport `apps/care-agent` 의 WhatsApp · LLM 호출 자리(읽기만)',
'설계심 범용화 U10 — 가짜 WhatsApp 통로(앱 밖 세계 흉내)',
'CareAgent 는 손님에게 WhatsApp 을 보내고 LLM 에 의도를 묻는다. 설계심에서 진짜로 보내면 돈이 들고 매번 답이 달라져 같은 길을 다시 걸을 수 없다. 앱이 WhatsApp 과 LLM 을 부르면 가짜가 대신 받아 정해진 답을 주고, 오간 말은 대화 레인에 보일 수 있게 쌓는 통로를 만든다.',
'''1. 설정 `fakes[]{name,kind,intercepts,inject,env}` 를 읽어 가짜를 띄우는 공통 틀. 주입은 `env_base_url`(앱의 API 주소를 가짜로 돌림) 먼저. MSW 로 할지 작은 HTTP 서버로 할지는 앱이 **다른 프로세스**(wrangler dev)로 돈다는 점을 먼저 확인하고 고른다 — 선택지 3줄.
2. WhatsApp 가짜: 앱이 보내는 글 · 버튼 · 목록 메시지를 받아 성공 답을 주고 U9 의 말 목록 모양 `{at, from, kind, text|buttons|list}` 로 쌓는다. 손님 · 직원 말은 앱 웹훅 모양의 요청을 만들어 주는 함수로(보내는 주소는 설정). 짝마다 줄기 따로(`per_pair`).
3. LLM 가짜: 정해진 답 표(입력 무늬 → 답) · 표에 없으면 조용히 넘어가지 말고 "정해진 답 없음" 오류와 입력을 남긴다.
4. 🔴 새는 길 0: 가로챌 목록에 있는 실제 호스트로 나가는 요청이 있으면 막고 빨강. 실번호 · 실토큰 없이 시험 번호만.
5. 같은 입력이면 매번 같은 기록(시각 · id 는 주입받은 시계와 번호로).
6. 시험: 단위 + 작은 가짜 앱(별도 프로세스)으로 글 · 버튼 · 목록 왕복 · LLM 답 있음/없음 · 새는 길 막힘 · 두 번 돌려 기록 같음 · 끝난 뒤 포트 0. `cd sim && npm run test:unit` · CI 3/3. 망가뜨리기: 새는 길 막기를 빼면 빨강 1회.''',
'- PR 본문: 바뀐 것 · 선택지 3줄 · CareAgent 코드에서 확인한 환경 변수 이름 · 견본의 TODO(Kyu) 중 코드로 답이 나온 것 목록.',
'`sim/core/fakes/**`(새) · `.github/workflows/sim-unit-floor.txt`(CI 실측 값). 새 npm 설치가 꼭 필요하면 `sim/package.json` 한 줄(선택지에 이유).','M3-1218-A · relay #<번호> · head <sha> · 단위 N/N · 왕복 · 새는 길 0 · CI'))

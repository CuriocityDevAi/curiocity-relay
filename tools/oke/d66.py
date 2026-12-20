import sys,os,json
exec(open('/home/claude/oke/d64.py').read().split("rv('M1-1219-AZ'")[0].replace("H387,H673,H675=sys.argv[1:4]",""))
exec(open('/home/claude/oke/prebreak.py').read())
tail='\n- 진짜 AI · 진짜 결제 · 진짜 메시지 · 바깥 호출 0 인지 · 기존 시험이 전과 같이 초록인지.\n- 🔴 25분 안에 리포트까지. 첫 줄 판정부터. PR 가지에 push 하지 않는다. 무거운 검사는 새로 걸지 않는다.\n- 몇 줄짜리 고침이면 리뷰에 그 줄을 그대로 적는다(고친 뒤 그 줄만 좁게 본다). 시험이 하나 더 있으면 좋겠다는 것은 nit.'
AI='🔴 **Kyu 12-20 23:53 JST "나는 wing 을 바뀐 디자인으로 빨리 써보고 싶고, 그 안에서 ai 와 대화도 해보고싶어. 어느정도 수준인지 알고싶거든."**'
# M1: S1 을 앞에, #387 리뷰는 뒤로
old=open('queue/m1/M1-1219-AZ.md').read(); os.remove('queue/m1/M1-1219-AZ.md')
w('queue/m1/M1-1219-BB.md',old.replace('M1-1219-AZ','M1-1219-BB'))
x=build('M1-1219-BA','m1','',AI+' · 상담봇 설계서 일감 **S1**(진짜 AI 를 써 보는 길의 첫 칸 · 기다릴 것 없음)',
'`packages/careagent-contracts/**` · `src/brain.ts` · `src/cost/**`(#669) · `src/admin-api/` 의 기록 문(#673)은 읽기만. 모자라면 멈추고 알린다.',
'storeport 가지 `M1-1219-AW` 의 `docs/plans/careagent-design-20261220.md`(일감 표 **S1 · S2 · L8** 줄 · "개인정보와 열쇠" · "시험해 보기") · `apps/careagent-brain/src/trial/**` · `src/admin-api/**` · `apps/careagent-admin/src/data/api.ts` · relay `m1/M1-1219-AU-report.md`',
'상담봇 S1 — 관리자 서버를 띄우는 실행 파일 (Kyu 가 직접 쓴 글에 답하게)',
'지금 [시험해 보기] 는 미리 재 둔 예시 6개에만 답한다. 화면만 뜨고 서버가 없어서다. 서버를 명령 하나로 띄우면 Kyu 가 아무 글이나 넣어 볼 수 있고, 그 위에 진짜 AI 가 붙는다.',
'''1. `apps/careagent-brain/src/serve-admin.ts`: 명령 하나로 설정 DB(올리고 씨앗 넣기) · 가짜 로그인 · 시험해 보기 문을 한 번에 올린다. 준비되면 한 줄 신호(`READY <포트>`)를 찍는다 — 설계심이 이 신호를 기다린다(S2).
2. 화면이 그 서버에 이어진다: 서버가 있으면 가짜 자료 대신 서버를 쓴다(`vite.config.ts` · `src/data/api.ts`). 서버 없이 띄우면 **지금처럼** 예시 6개가 된다.
3. 🔴 이 컴퓨터 안에서만 닿는다(`127.0.0.1`). 실제 운영 모드에서는 가짜 로그인이 켜지지 않고 시작을 거절한다.
4. AI 열쇠 자리만 정한다: 이름 있는 환경 값 하나를 **서버만** 읽고, 없으면 가짜 AI. 값은 로그 · 화면 · 오류 글 · 파일 어디에도 안 남는다. 이번에는 진짜 AI 를 **부르지 않는다**(L8 몫).
5. 직접 쓴 글(인니어 · 영어 · 한국어 · 빈 글 · 2,000자) → 답 · 까닭 · 비용이 화면에. 손님과 매니저에게 나가는 것 0.
6. 끄면 프로세스 · 포트 · 시험 DB 가 남지 않는다.''',
'- PR 본문: 띄우는 명령 한 줄 · S2(설계심)가 쓸 신호와 환경 값 표 · 선택 3줄.',
'`apps/careagent-brain/src/serve-admin.ts`(새) · 그 시험 · `package.json` 의 명령 한 줄 · `apps/careagent-admin/vite.config.ts` · `apps/careagent-admin/src/data/api.ts` · 그 시험.',
'M1-1219-BA · storeport #<번호> · head <sha> · 직접 쓴 글 답함 · 서버 없으면 예시 6개 그대로 · 열쇠 새는 곳 0 · 남은 프로세스 0 · CI')
x=x.replace('리포 **curiocity-relay** · 새 가지','리포 **storeport** · 새 가지').replace('분류: 설계심','분류: 상담봇',1).replace('- 계획서 9절  줄은 오케가 고친다(파일 겹침 막기).\n','').replace(five,'')
w('queue/m1/M1-1219-BA.md',prebreak(x,['가짜 로그인이 운영 모드(`NODE_ENV=production`)에서 정말 안 켜지는지 · 바깥 주소(`0.0.0.0`)로 열리지 않는지','열쇠 환경 값에 표시 글자를 넣고 로그 · 응답 · 화면 · DB 전부에서 찾아 0건인지','DB 가 안 떠 있을 때 · 포트가 이미 쓰일 때 까닭을 말하고 멈추는지','Ctrl-C 로 껐을 때 남는 것이 없는지','서버 없이 띄운 화면이 전과 똑같은지(예시 6개)']))
# M3: 묶음 4
x=build('M3-1219-AX','m3','',AI+' · 상담봇 묶음 4(#669 APPROVE = relay `m0/M0-1219-AZ-report.md`) · 약속 일감 L1 이 #669 를 기다린다','새 기능을 더하지 않는다. 충돌 풀기만.',
'relay `r0/R0-1219-BO-report.md`(지난 묶음 방법) · `m1/M1-1219-AV-report.md` · `m0/M0-1219-AZ-report.md` · `r0/R0-1219-BR-report.md`(있으면)',
'상담봇 묶음 4 — 비용 장부(#669)를 새 main 에 합치기',
'비용 장부가 리뷰를 통과했는데 main 이 앞서가서 파일 3개가 부딪힌다(README · brain.ts · cost/ledger.ts). 이것이 들어가야 "빠른 봇 · 똑똑한 봇 · 사람" 을 만드는 첫 일감이 시작된다.',
'''1. 새 가지 `M3-1219-AX` 에 origin/main 과 #669(head `7bd5467beb00bd46ccaeb55765673d0a45efff98`)를 합친다. **#673(head `057a22c4ee8c2f17acb21c4a3ac61941e685884d`)은 시작할 때 R0-1219-BR 이 APPROVE 였을 때만** 같이 넣는다. 아니면 기다리지 말고 #669 만.
2. 충돌은 양쪽 뜻을 다 살린다. 특히 `brain.ts` 는 예비 모델 · 한 달 한도(#667)와 비용 장부(#669) 둘 다. 충돌 풀기 말고 바꾼 줄 0 을 보인다.
3. 상담봇 세 폴더의 typecheck · test 와 관리자 화면 e2e. 한도 시험과 월말 경계 시험이 모두 도는지 이름으로 적는다.
4. PR 제목 `train: 상담봇 4` · 본문에 든 PR 과 리뷰 리포트. 무거운 검사는 이 PR 에서 한 번.''',
'- PR 본문에 충돌 표.','충돌 난 파일뿐.','M3-1219-AX · storeport #<번호> · head <sha> · 넣은 PR N · 충돌 N파일 · 충돌 말고 바꾼 줄 0 · 로컬 시험 · CI')
x=x.replace('리포 **curiocity-relay** · 새 가지','리포 **storeport** · 새 가지').replace('분류: 설계심','분류: 상담봇',1).replace('- 계획서 9절  줄은 오케가 고친다(파일 겹침 막기).\n','').replace(five,'')
w('queue/m3/M3-1219-AX.md',x)
DB='🔴 **Kyu 12-20 21:39 JST "계획서대로, DB 맞추도록 하자구."** · 한 DB 계획서 일감 '
rv('M0-1219-BD','storeport','Wing',677,'R0-1219-BP',sys.argv[2],'R0-1219-BP',DB+'**11a** — **R0-1219-BP 착지** storeport PR **#677** **첫 판정**',
'"이미 나간 영수증이 바뀜 · 이름을 못 읽을 때 결제나 환불이 멈춤 · 새 영수증에 옛 이름이나 빈 이름이 조용히 나감 · `/store/brand` 로 이름 말고 다른 것이 보임 · 기존 시험이 약해지거나 빨강"',
'relay main `docs/plans/sim-pos-wing-one-db-plan-20261220.md`(일감 11a)','가게 이름 리뷰 — 영수증과 Wing 이 같은 이름을 읽나',
'가게 이름을 관리 화면 한 곳에서 고치면 영수증과 Wing 이 따라 바뀌게 하는 공사다. 통과하면 Wing 머리줄의 가게 이름 일감(11b)이 나간다.',
'1. 새 영수증 5종에 등록한 이름 · 나간 영수증은 그대로(DB 앞뒤).\n2. 이름이 빈칸 · 칸 자체가 없음 · DB 가 잠깐 안 될 때: 판매 · 환불 · 반품 · Void 가 멈추지 않는지.\n3. `/store/brand` 답의 칸을 모두 적고, 로그인 없이 보여도 되는 것뿐인지.\n4. **머리말 겹침**: POS 설정의 영수증 머리말에 가게 이름을 적어 둔 경우 이름이 두 번 찍히는지 실제로 만들어 보고, 배포 전에 Kyu 가 볼 것 한 줄로.'+tail,'영수증에 찍힌 가게 이름.')
rv('R0-1219-BS','storeport','Wing',676,'M2-1219-BC',sys.argv[1],'M2-1219-BC',DB+'**9a** — **M2-1219-BC 착지** storeport PR **#676** **첫 판정**',
'"픽업 날짜 · 시간 · 매장이 실제 주문과 다르게 보임(특히 시간대 · 자정 앞뒤) · POS 주문 줄이 전과 다름 · 주문 목록이 안 열림 · 눈에 띄게 느려짐 · 기존 시험이 약해지거나 빨강"',
'relay main `docs/plans/sim-pos-wing-one-db-plan-20261220.md`(일감 9a)','픽업 표시 리뷰 — 주문 목록의 픽업 날짜와 매장이 맞나',
'매장 직원이 주문 목록에서 온라인 픽업의 날짜 · 시간 · 매장을 바로 보게 했다. 날짜가 하루 어긋나면 케이크가 엉뚱한 날 나간다.',
'1. 자카르타 시간 자정 앞뒤 · 브라우저가 다른 시간대일 때도 날짜가 맞는지.\n2. 취소 · 환불 · 안 찾아간 주문의 표시.\n3. POS 주문 줄이 글자까지 전과 같은지 · 주문 100개에서 목록 여는 시간과 DB 물음 수가 주문 수만큼 늘지 않는지.'+tail,'관리 화면 → Orders → Fulfillment 칸의 픽업 날짜 · 시간 · 매장.')
T="2026-12-20T22:32:00+07:00"
f='ledger/plan.json';p=json.load(open(f));p['updated_at']=T;p['basis']['at']=T
p['basis']['text']='12-20 22:32 WIB(15:32Z) — 머지: storeport #668 Wing 묶음 3 · #674 상담봇 묶음 3. 설계서 #672 는 오케 좁은 확인 APPROVE · CI 도는 중. 발부: M1-1219-BA(S1 관리자 서버) · M3-1219-AX(상담봇 묶음 4) · M0-1219-BC(시험해 보기 Safari 빈 화면) · 리뷰 M0-1219-BD(#677) · R0-1219-BS(#676) · M1-1219-BB(relay #387). M2 = Wing 새 디자인 1.'
p['changes'].append({"at":T,"hub":"oke","item":"S1(관리자 서버 실행 파일)을 M1 맨 앞으로 — relay #387 리뷰는 M1-1219-BB 로 미룸(M1-1219-AZ 는 집히기 전에 거둠) · 상담봇 묶음 4 = M3-1219-AX · #677 · #676 리뷰 발부 · #672 좁은 확인","from":"착지","to":"발부","kind":"dispatch","kyu_quote":"그 안에서 ai 와 대화도 해보고싶어","origin":"oke"})
open(f,'w').write(json.dumps(p,ensure_ascii=False,indent=2)+'\n')
f='ledger/oke-decisions-20261220.md';s=open(f).read().rstrip('\n')
s+='\n| 12-21 00:30 JST | 설계서 #672 고침 뒤 좁은 확인을 맡길 허브가 모두 더 급한 일 중 | **오케가 4곳을 줄로 대조하고 통과시킴**(문서만) | 문서라 되돌리기 쉬움 |\n| 12-21 00:30 JST | "관련 없는 질문" 설정이 무엇을 바꾸나(Kyu 말에는 "설정으로 바꿈"까지만) | **"거절하고 끝(기본) / 매니저에게도 알림"** 둘 — 답하게 하는 선택은 없음(WhatsApp 규칙) | 설정 한 칸 |\n| 12-21 00:30 JST | M1 의 다음 일 순서 | **S1(직접 쓴 글에 답하게)을 한 DB 리뷰보다 앞에** — Kyu 의 맨 앞 바람이 AI 대화 | 순서만 |\n'
open(f,'w').write(s)
f='ledger/handoff-20261221.md';s=open(f).read()
import re
i=s.index('허브(진행 → 큐):');j=s.index('- 멈춤: M2-1219-BA')
s=s[:i]+'''허브(진행 → 큐) · 15:32Z:
- M0: BC(🔴 [시험해 보기] 가 Kyu Safari 에서 빈 화면 · 크롬은 정상) → BD(#677 리뷰)
- M1: AY(한 DB 3a 칸 배치) → **BA(S1 관리자 서버)** → BB(relay #387 리뷰)
- M2: **BD(Wing 새 디자인 1)** — 착지하면 리뷰 → 디자인 2 를 두 허브에
- M3: AW(Wing 상품이 관리 화면 따라) → AX(상담봇 묶음 4 = #669 · #673 은 APPROVE 면 같이)
- R0: BQ(#675 리뷰) → BR(#673 리뷰) → BS(#676 리뷰)
- 이어서: S1 머지 → S2(relay · 설계심이 서버를 같이 띄움 · M0-1219-BC 와 같은 폴더라 그 뒤) / #669 머지 → L1 → L2 · W1 → L3 → L7 → L8 / #677 머지 → 11b / relay #387 머지 → 한 DB 2 · 4a(포트를 늦게 넘기는 것 적기)
- #672 는 오케 좁은 확인 APPROVE(8aea488a) → CI 초록이면 squash
'''+s[j:]
s=re.sub(r'다음 ID: M0-1219-\w+ · M1-1219-\w+ · M2-1219-\w+ · M3-1219-\w+ · R0-1219-\w+','다음 ID: M0-1219-BE · M1-1219-BC · M2-1219-BE · M3-1219-AY · R0-1219-BT',s)
s=re.sub(r'- #672 설계서 세 절 CHANGES.*\n','',s)
open(f,'w').write(s)

import sys,json,os
exec(open('/home/claude/oke/wing.py').read())
H387,H673,H675=sys.argv[1:4]
def rv(i,repo,kind,*a):
    hub=i[:2].lower(); p=f'queue/{hub}/{i}.md'; assert not os.path.exists(p),p
    x=review(i,hub,*a).replace('분류: 설계심',f'분류: {kind}',1)
    if repo=='storeport':
        x=x.replace('리포 **curiocity-relay** PR','리포 **storeport** PR').replace('`CuriocityDevAi/curiocity-relay` #','`CuriocityDevAi/storeport` #').replace('`curiocity-relay/pull/','`storeport/pull/').replace(' · relay #',' · storeport #').replace(' · 범용 5항 통과 N/해당 없음 N (빠짐 N)','')
    w(p,x)
rv('M1-1219-AZ','relay','설계심',387,'M3-1219-AV',H387,'M3-1219-AV','🔴 **Kyu 12-20 21:39 JST "계획서대로, DB 맞추도록 하자구."** · 한 DB 계획서 일감 **1** — **M3-1219-AV 착지** relay PR **#387** **첫 판정**',
'"묶음이 아닌 앱(MEROS · Wing · 견본)이 전과 다르게 뜸 · 같은 서버가 두 번 뜸 · 칸 이름이 겹쳐도 조용히 넘어감 · 끝난 뒤 시험 DB · 프로세스 · 포트가 남음 · 기존 시험이 약해짐 · CI 빨강 · 범용 5항 범위 안 빠짐"',
'relay main `docs/plans/sim-pos-wing-one-db-plan-20261220.md`(일감 표 1 줄)','한 DB 설계심 1 리뷰 — 앱 여럿을 한 화면에 묶어도 서버는 한 번만 뜨나',
'POS 와 Wing 이 같은 데이터를 보게 하려면 두 앱이 서버 하나를 나눠 써야 한다. M3 가 그 밑바닥(묶음)을 만들었다. 통과하면 POS + Wing 을 실제로 묶는 일감이 바로 나간다.',
'''1. **실제 실행**: `cd sim && npm run test:unit` · 묶음 시험 ×3 · 견본 앱 둘을 묶어 띄우고 칸 넷 · 서버 1개인지 프로세스로 확인 · 칸 이름이 겹치면 종료 코드 1 과 까닭. 103개 화면 시험은 마지막에 1회(시간이 모자라면 "미검증").
2. **그대로인가**: 묶음을 쓰지 않는 어댑터마다 main 과 읽은 결과가 같은지.
3. **망가뜨리기**(scratch · 커밋 금지): 같은 서버 합치기를 빼면 · 이름 겹침 검사를 빼면 각각 빨강인지.
4. 리포트의 "다음 일감으로" 넷 중 일감 2 · 4a 를 막는 것이 있는지 한 줄씩(특히 나눠 쓰는 서버의 포트를 늦게 넘기는 것).
5. 요구 대조: `queue/m3/M3-1219-AV.md` [REQ] 항목별 한 줄(됨/안 됨 + 파일:줄).
'''+five5,'**Kyu 가 볼 것**: 없음(밑바닥 공사).')
tail='\n- 진짜 AI · 진짜 결제 · 진짜 메시지 · 바깥 호출 0 인지 · 기존 시험이 전과 같이 초록인지.\n- 🔴 25분 안에 리포트까지. 첫 줄 판정부터. PR 가지에 push 하지 않는다. 무거운 검사는 새로 걸지 않는다(묶음에서 한 번).'
rv('R0-1219-BQ','storeport','Wing',675,'M0-1219-BA',H675,'M0-1219-BA','🔴 **Kyu 12-20 21:39 JST "계획서대로, DB 맞추도록 하자구."** · 한 DB 계획서 일감 **8** — **M0-1219-BA 착지** storeport PR **#675** **첫 판정**',
'"Wing 에서 산 손님의 요약이 여전히 500 · 총 구매액이나 횟수가 틀림 · POS 로만 산 손님의 요약이 전과 다름 · 기존 시험이 약해지거나 빨강"',
'relay main `docs/plans/sim-pos-wing-one-db-plan-20261220.md`(일감 8)','손님 요약 리뷰 — Wing 에서 산 손님도 요약이 뜨고 돈이 맞나',
'Wing 으로 주문한 적이 있는 손님을 매장 관리 화면에서 열면 요약이 오류로 죽었다. M0 가 고쳤다. 돈 합계가 걸린 화면이라 처음 보는 눈으로 숫자가 맞는지 본다.',
'''1. **실제 실행**: `bash scripts/it.sh customer-summary` · 고침을 빼면 빨강인지(scratch).
2. **합계**: 무료 픽업 · 배송비 있음 · 할인 · 세금 포함/별도가 섞인 주문에서 요약의 합과 주문마다의 합이 같은지. 칸을 하나씩 적는 방식이라 빠진 칸 때문에 조용히 틀리는 경우가 있는지.
3. POS 로만 산 손님: 고치기 전과 답이 글자까지 같은지.
4. 만든 허브가 적은 "환불한 금액이 총 구매액에서 안 빠지는 것 같다"를 실제로 돌려 맞는지만 확인(고치지 않음 · blocker 아님 · 전부터 있던 것). 맞으면 재현 순서를 적는다.'''+tail,'매장 관리 화면 → Customers → Wing 에서 산 손님 → 아래쪽 요약.')
rv('R0-1219-BR','storeport','상담봇',673,'M1-1219-AX',H673,'M1-1219-AX','🔴 **Kyu 12-20 00:04 JST**(상담봇 관리자 화면) · 4단계 일감 **16** 의 앞일 — **M1-1219-AX 착지** storeport PR **#673** **첫 판정**',
'"직원이 옛 설정 내용(연락처가 든 것)을 볼 수 있음 · 맡지 않은 앱의 기록이 보임 · 로그인 없이 열림 · 다음 쪽에서 줄이 빠지거나 두 번 나옴 · 기존 시험이 약해지거나 빨강"',
'relay `m2/M2-1219-BA-report.md`("필요한 서버 문" 절)','상담봇 설정 기록 리뷰 — 직원에게 보이면 안 되는 것이 새지 않나',
'상담봇 설정을 누가 언제 왜 바꿨는지 읽는 문 둘이다. 통과하면 다음 상담봇 묶음에 싣고, 멈춰 있던 "봇 끄기 · 기록 · 되돌리기" 화면이 나간다.',
'''1. 권한 표를 하나씩 직접 불러 본다: 관리자 · 직원 · 로그인 없음 · 맡지 않은 앱 · 없는 앱 × 문 2개.
2. 직원이 받는 답에 옛 설정의 내용이나 담당자 연락처가 섞이는 칸이 있는지(까닭 글은 관리자가 적은 그대로라 빼고 본다).
3. 다음 쪽: 51 · 100 · 101판에서 빠짐 · 겹침 0 · 틀린 `before` 는 422.
4. storeport PR #674(상담봇 묶음 3)와 `git merge-tree` 로 겹치는 곳을 적는다(다음 묶음이 쓸 것).'''+tail,'**Kyu 가 볼 것**: 없음(서버 문).')
T="2026-12-20T22:13:00+07:00"
f='ledger/plan.json';p=json.load(open(f));p['updated_at']=T;p['basis']['at']=T
p['changes'].append({"at":T,"hub":"oke","item":"새 오케 창으로 바꿈(옛 창 예약 넷 지움 · Kyu \"응 지워\") · AI 열쇠 6-3 끝(Kyu \"6-3 됐어\") · 착지 리뷰 발부: M1-1219-AZ(relay #387 한 DB 1) · R0-1219-BQ(storeport #675 손님 요약) · R0-1219-BR(storeport #673 설정 기록 읽기)","from":"착지","to":"리뷰","kind":"dispatch","kyu_quote":"응 지워","origin":"oke"})
open(f,'w').write(json.dumps(p,ensure_ascii=False,indent=2)+'\n')
f='ledger/handoff-20261221.md';s=open(f).read()
def r(a,b):
    global s; assert s.count(a)==1,a; s=s.replace(a,b)
r('안전망 · tower 검증 cron 은 그대로.','tower 검증 cron 은 그대로. → **끝(12-21 00:09 JST · Kyu "응 지워")**: 옛 창 예약 넷(틱 · 맥북 · 마감 보고 · 안전망)을 지우고 새 창에 셋을 걸었다.')
r('## 상태 (15:05Z 12-20)','## 상태 (15:13Z 12-20)')
r('- M0: BA(한 DB 8 손님 요약 500) → BB','- M0: BA(한 DB 8 손님 요약 500 · PR #675 열림) → BB')
r('- M1: AX(상담봇 기록 읽기 서버 문) → AY(한 DB 3a 칸 배치)','- M1: AY(한 DB 3a 칸 배치) → AZ(relay #387 리뷰)')
r('- M3: AV(한 DB 1 묶음) → AW','- M3: (AV 착지 = relay #387 · 776 단위 · 103 화면 초록) → AW')
r('- R0: BP(한 DB 11a 가게 이름 서버)','- R0: BP(한 DB 11a 가게 이름 서버) → BQ(storeport #675 리뷰) → BR(storeport #673 리뷰)\n- relay #387 이 머지되면 한 DB 2 · 4a 를 낸다(M3-1219-AV 리포트 "다음 일감으로" 1번 = 나눠 쓰는 서버 포트를 stack.mjs 가 늦게 넘김 — 일감에 적을 것)')
r('M0-1219-BC · M1-1219-AZ · M2-1219-BE · M3-1219-AX · R0-1219-BQ','M0-1219-BC · M1-1219-BA · M2-1219-BE · M3-1219-AX · R0-1219-BS')
open(f,'w').write(s)

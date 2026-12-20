exec(open('/home/claude/oke/wing.py').read())
s5=open('/home/claude/oke/d5.py').read(); exec(s5[s5.index('def sreview('):s5.index("com=")])
s8=open('/home/claude/oke/d8.py').read(); exec(s8[s8.index('def rr('):s8.index("rr('R0-1219-R'")])
KT='🔴 **Kyu 12-20 16:58 JST "허브들은 왜 다 쉬고 있어?"** · storeport **#655(main 고침) 머지됨(40e7f4c)** · 🔴 **오케 결정(`ledger/oke-decisions-20261220.md` 12-20 18:10 JST)**: 통과한 PR 을 하나씩 들여보내면 무거운 검사가 PR 마다 45분 — 11개면 8시간이다. **묶어서 한 번에**(한 가지에 합쳐 무거운 검사 한 번 · merge commit 으로 머지 → 안에 든 PR 들은 GitHub 가 머지됨으로 표시)'
def train(i,name,prs,why,extra,first):
    hub=i[:2].lower()
    lst='\n'.join(f'   - #{n} `{b}` (head `{h}`) — {t}' for n,b,h,t in prs)
    x=wing(i,'CI',f'storeport 묶음 {name} — 통과한 PR {len(prs)}개를 한 가지에 합쳐 한 번에 들여보내기',why,
f'''1. origin/main(#655 가 든 최신)에서 새 가지 `{i}`. 아래 PR 가지를 **이 순서로** `git merge --no-ff` 한다(가지를 다시 쓰지 않는다 — merge commit 으로):
{lst}
2. 충돌은 **풀기만** 한다(양쪽 내용을 살림 · 잠금 파일은 main 것을 받고 `pnpm install` 로 다시). 푼 파일과 고른 쪽을 표로. **충돌 풀기 말고는 한 줄도 바꾸지 않는다.**
3. 각 PR 의 head 가 위에 적힌 것과 다르면(리뷰 뒤에 바뀐 것) **그 PR 은 빼고** 리포트에 적는다.
4. 로컬에서: 설치 · typecheck · 바뀐 꾸러미의 시험(상담봇이면 `careagent-*` 전부 · Wing 이면 `apps/wing` 과 commerce-core 의 관련 통합 시험 파일들) 초록. 빨강이면 어느 PR 때문인지 가려, 그 PR 을 빼고 다시 묶는다.
5. PR 하나를 연다: 제목 `train: {name}` · 본문 맨 위에 안에 든 PR 목록과 각 리뷰 리포트(APPROVE) 경로 · 충돌 표. **이 PR 은 리뷰를 새로 받지 않는다**(안의 것이 모두 통과했고 충돌 풀기만 했으므로) — 오케가 CI 초록에 **merge commit 으로** 머지한다.
6. push 는 한 번. 무거운 검사를 기다리지 않는다.{extra}
- 🔴 40분 안에 리포트까지. 충돌이 커서 다 못 하면 된 것까지만 묶고 나머지는 리포트에.''',
'묶음 가지의 충돌 난 파일만.','제품 코드의 뜻을 바꾸지 않는다. 안에 든 PR 가지에는 push 하지 않는다.',first)
    f=f'queue/{hub}/{i}.md';s=open(f).read().replace(KW,KT,1) if KW in open(f).read() else open(f).read()
    w(f,s.replace('분류: Wing','분류: CI',1))
train('M0-1219-AM','상담봇',[(645,'M1-1219-Z','fe18e54','규칙 문(2단계 ①)'),(644,'M3-1219-U','351b216','저장 · 비용 장부(2단계 ②)'),(646,'M1-1219-AA','7c6260b','사람에게 넘기기(3단계 ①)'),(649,'M3-1219-Y','90bc600','관리자 화면 틀(4단계 일감 6)'),(654,'R0-1219-AP','8ae521e','비용 약속(4단계 일감 2 · #651 의 flowOf 가 안에 들어 있다 — #651 은 네 번째 판정 중이라 **#654 는 #651 이 APPROVE 된 것을 relay `r0/R0-1219-AY-report.md` 첫 줄로 확인한 뒤에만** 넣고, 아직이면 뺀다)')],
'main 고침(#655)이 머지됐다. 통과한 상담봇 PR 다섯이 각각 main 을 합쳐 무거운 검사를 다시 받아야 하는데, 하나씩이면 한나절이다. 한 가지에 묶어 무거운 검사를 한 번만 받는다. 네가 CI 줄을 가장 잘 안다.',
'\n7. #646 은 #645 · #644 위에 쌓여 있고 #654 는 #651 위에 쌓여 있다 — 순서대로 합치면 겹치는 커밋은 저절로 맞는다.',
'M0-1219-AM · storeport #<번호> · head <sha> · 묶은 PR N개(#… ) · 뺀 것 N(까닭) · 충돌 파일 N · 충돌 풀기 밖의 변경 0 · 로컬 시험 초록')
train('M3-1219-AJ','Wing',[(647,'M0-1219-V','05ec35c','서버에서 큰 주문 QR 막기'),(648,'M3-1219-X','2210a91','S13 취소 · 미수령'),(650,'M2-1219-Z','1e87ed6','S8 화면 글자 두 언어'),(643,'M0-1219-T','701cf04','CI 통합 시험 DB 틀 복사')],
'main 고침(#655)이 머지됐다. 통과한 Wing 쪽 PR 넷이 각각 main 을 합쳐 45분짜리 무거운 검사를 다시 받아야 한다. 한 가지에 묶어 한 번만 받는다. #643(통합 시험 DB 를 틀에서 복사)이 같이 들어가면 그 뒤의 무거운 검사가 모두 빨라진다.',
'\n7. **#627(Wing 시험 CI · `M3-1219-J` · head bed3da6)은 workflow 파일을 고쳐 오케의 머지 도구가 못 넣는다** — 이 묶음에 넣지 않는다. 대신 묶음과 따로: `M3-1219-J` 가지에 origin/main 을 합쳐 충돌을 풀고 push 한 뒤, 리포트에 새 head 를 적는다(검사가 끝나면 다른 허브가 `gh pr merge` 한다).\n8. #650 은 #627 이 먼저 들어가면 충돌 3개(`UPSTREAM.md` · `en.json` · `id.json`)가 난다고 했다 — 이번에는 #627 없이 묶으므로 그 충돌은 나중에 #627 쪽에서 푼다(7번에서 main 을 합칠 때는 아직 #650 이 main 에 없다 → 묶음이 머지된 뒤 한 번 더 합쳐야 할 수 있다 · 리포트에 적는다).',
'M3-1219-AJ · storeport #<번호> · head <sha> · 묶은 PR N개(#…) · 뺀 것 N(까닭) · 충돌 파일 N · 충돌 풀기 밖의 변경 0 · 로컬 시험 초록 · #627 새 head <sha>')
com='\n- 진짜 결제 · 진짜 메시지 · 바깥 호출 0 인지 · 기존 시험이 전과 같이 초록인지.\n- 🔴 25분 안에 리포트까지. 첫 줄 판정부터. PR 가지에 push 하지 않는다.'
sreview('M2-1219-AM',656,'M0-1219-AL','e638859','M0-1219-AL',KW+' — **M0-1219-AL 착지** storeport PR **#656** **첫 판정** · Kyu 가 지금 설계심에서 이 화면을 보고 있다',
'"완료 화면에 주문 번호 · 매장 · 픽업 시간 · 합계 중 빠진 것 · 남의 주문이 보임(주소의 번호만 바꾸면) · 주문이 안 생겼는데 생긴 것처럼 보임 · 다시 읽기가 끝없이 돎 · 두 언어 글 빠짐 · 날 색 값 · 서버 파일을 고침"',
'PR #656 본문(사진) · relay `m0/M0-1219-AL-report.md`','Wing 완료 화면 리뷰 — 돈을 낸 손님이 무엇을 언제 어디서 찾는지 보이나',
'Wing 에서 돈을 내면 뜨는 완료 화면이 주문 번호 · 매장 · 픽업 시간을 "확인 중"으로만 보여 주던 것을 M0 가 고쳤다(화면에 글자가 박혀 있고 값을 읽지 않았음). 네가 `ds wing on` 으로 띄우는 길을 만들었으니 그 길로 본다.',
'''1. `ds wing on` 을 로컬로(이 PR 의 가지를 쓰게 · 인자) 켜고 주문 한 바퀴 → 완료 화면 사진(인니어 · 영어 · 폰 폭).
2. 남의 주문 보기: 완료 화면 주소의 값을 바꿔 본다.
3. 결제 알림이 늦게 올 때(가짜 은행의 [돈 냈어요]를 10초 뒤에) · 안 올 때.
4. "주문 번호는 #648 머지 뒤"가 무슨 뜻인지 한 줄(지금 main 에서는 무엇이 보이는지).'''+com,'**Kyu 가 볼 화면**: Wing 완료 화면(주문 번호 · 매장 · 픽업 시간).')
rr('R0-1219-AZ',383,'M2-1219-AL','38b624521','M2-1219-AL','🔴 **Kyu 12-20 00:04 JST**(상담봇 관리자 화면) · Kyu 12-17 "범용적으로 … careagent …" · 계획서 = `docs/plans/wing-careagent-in-sim-plan-20261220.md` 일감 8 — **M2-1219-AL 착지** relay PR **#383** **첫 판정**',
'"`ds care on` 이 안 뜨거나 하얀 화면 · storeport 를 고쳐야만 도는데 안 고쳐도 된다고 함 · `ds wing on` · `ds on` 의 동작이 달라짐 · 어댑터 폴더에 실행 코드 · charter 합계 증가 · 관리자 화면에 진짜 자료나 바깥 통신 · 끈 뒤 남는 것"',
'`docs/plans/wing-careagent-in-sim-plan-20261220.md` 3절 · 4절 일감 7 · 8 · relay `docs/plans/careagent-stage4-admin-plan-20261220.md`(네가 쓴 4단계 계획서 — 이 화면이 그 틀이다)','상담봇 관리자 화면을 설계심에 붙이기 리뷰 — `ds care on` 으로 틀이 보이나',
'Kyu 가 가장 바란 화면(흐름 그림 · 비용)이 들어올 상담봇 관리자 화면의 틀을 M2 가 설계심에 붙였다(`ds care on` · storeport 고침 없이). 4단계 계획서를 네가 썼으니 틀이 계획과 맞는지도 같이 본다.',
'''1. 로컬에서 `ds care on` → 메뉴 9개 · 화면 오가기 · 폰 폭 · `off` 뒤 남은 것 0. 사진 2장 경로.
2. `ds wing on` · `ds on` 그대로(시험과 코드).
3. `/care/` 밑에서 열리게 한 방법이 storeport 를 안 고치고도 되는지 — 새로 고침 · 직접 주소 넣기 · 뒤로 가기.
4. Kyu 실기 안내 5줄을 한 줄씩 따라가 글자가 맞는지.
- 🔴 25분 안에 리포트까지. 첫 줄 판정부터. PR 가지에 push 하지 않는다.''','**Kyu 가 볼 화면**: 상담봇 관리자 화면 틀(`ds care on`).')
import json,re
f='ledger/plan.json';p=json.load(open(f));T="2026-12-20T16:12:00+07:00";p['updated_at']=T;p['basis']['at']=T
p['basis']['text']="12-20 16:1x WIB(09:12Z) — **머지 storeport #655(main 빨강 고침) / relay #382(픽업 관리 화면 칸)**. 🔴 통과한 storeport PR 11개를 하나씩 넣으면 무거운 검사 8시간 → **묶음 둘로**(oke-decisions): 상담봇 묶음 M0-1219-AM(#645 · #644 · #646 · #649 · #654) · Wing 묶음 M3-1219-AJ(#647 · #648 · #650 · #643 · #627 은 따로). 착지 #656(완료 화면) → 리뷰 M2-1219-AM · relay #383(`ds care on`) → 리뷰 R0-1219-AZ."
for a,hub,t in(('M0-1219-AM','m0','상담봇 묶음'),('M3-1219-AJ','m3','Wing 묶음 + #627 main 합치기'),('M2-1219-AM','m2','#656 완료 화면 리뷰'),('R0-1219-AZ','r0','relay #383 리뷰')):
    p['changes'].append({"at":T,"hub":hub,"item":a+" 발부 — "+t,"from":"대기","to":"발부","kind":"dispatch","kyu_quote":"안녕 허브들은 왜 다 쉬고 있어?","origin":"kyu"})
for r,n,t in(('storeport',655,'main 빨강 고침(Wing 주문 잇기 시험에 픽업 날짜)'),('relay',382,'Wing 설계심 픽업 관리 화면 칸')):
    p['changes'].append({"at":T,"hub":"oke","item":f"{r} #{n} 머지 — {t}","from":"리뷰","to":"머지","kind":"merge","kyu_quote":"","origin":"oke"})
open(f,'w').write(json.dumps(p,ensure_ascii=False,indent=2)+'\n')
f='ledger/handoff-20261220.md';s=open(f).read()
s=re.sub(r'- 🔴🔴 \*\*storeport main 빨강\*\*.*\n','- storeport main 빨강은 **#655 머지(40e7f4c · 09:05Z)로 고쳐짐**. 다음 일감(밀림): main 에 합친 뒤에도 무거운 검사를 돌리고 빨강이면 알리기\n',s)
s=s.replace(' · **#639(S10)**',' · #639(S10) · **#655(main 고침)**')
s=s.replace('· **#381(걷기 시험 · Kyu 실기 안내 = `docs/plans/wing-careagent-in-sim-plan-20261220.md` 5절)**','· #381(걷기 시험 · Kyu 실기 안내 = `docs/plans/wing-careagent-in-sim-plan-20261220.md` 5절) · **#382(픽업 관리 화면 칸)**')
s=re.sub(r'- \*\*머지 대기\(APPROVE.*','- 🔴 **storeport 는 묶음으로 들여보낸다**(oke-decisions 12-20 18:10 JST): **상담봇 묶음 = M0-1219-AM**(#645 fe18e54 · #644 351b216 · #646 7c6260b · #649 90bc600 · #654 8ae521e(#651 APPROVE 뒤에만)) · **Wing 묶음 = M3-1219-AJ**(#647 05ec35c · #648 2210a91 · #650 1e87ed6 · #643 701cf04) — 묶음 PR 은 새 리뷰 없이 CI 초록에 **merge commit 으로** 머지(안에 든 PR 은 저절로 머지됨 표시 · 아니면 닫기) · #627(workflow 파일 · M3-1219-AJ 가 main 합침 → 초록이면 허브가 `gh pr merge 627 --squash`)',s)
s=re.sub(r'- relay 리뷰 중: .*\n','- 리뷰 중: storeport #651(4단계 일감 1 · 76fd670 · R0-1219-AY 네 번째) · #656(Wing 완료 화면 · e638859 · M2-1219-AM) / relay #383(`ds care on` · 38b624521 · R0-1219-AZ)\n',s)
s=re.sub(r'- 진행: M0-1219-AL.*','- 진행: M1-1219-AN(Wing 손님 취소 화면) · R0-1219-AY / 큐: M0-1219-AM · M3-1219-AJ · M2-1219-AM · R0-1219-AZ',s)
s=re.sub(r'## 상태 \(.*?\)','## 상태 (09:12Z 12-20)',s)
s=re.sub(r'- 다음 ID: .*','- 다음 ID: M0-1219-AN · M1-1219-AO · M2-1219-AN · M3-1219-AK · R0-1219-BA',s)
open(f,'w').write(s)
f='ledger/oke-decisions-20261220.md';s=open(f).read().rstrip('\n')
s+='\n| 12-20 18:10 JST | 통과한 storeport PR 11개가 main 고침 뒤 각각 무거운 검사(긴 것 45분)를 다시 받아야 함 — 하나씩이면 8시간 | **묶음 둘로 들여보냄**: 상담봇 묶음(#645 · #644 · #646 · #649 · #654) · Wing 묶음(#647 · #648 · #650 · #643). 한 가지에 합쳐 무거운 검사 한 번 · merge commit 으로 머지 · 묶음 PR 은 새 리뷰 없음(안의 것이 모두 통과 · 충돌 풀기만) | 무거운 검사가 iMac 한 대뿐 · Kyu 가 러너를 늘리기 전에는 이 길이 가장 빠름 | 묶음이 빨강이면 어느 PR 때문인지 가려 빼고 다시 묶음. 되돌리기는 merge commit 하나 |\n'
open(f,'w').write(s)

# 발부 도우미: rv()=리뷰, mk()=만들기. 쓰는 예 = d67.py
import os,json,re
exec(open('/home/claude/oke/d64.py').read().split("rv('M1-1219-AZ'")[0].replace("H387,H673,H675=sys.argv[1:4]",""))
exec(open('/home/claude/oke/prebreak.py').read())
RT='\n- 진짜 AI · 진짜 결제 · 진짜 메시지 · 바깥 호출 0 인지 · 기존 시험이 전과 같이 초록인지.\n- 🔴 25분 안에 리포트까지. 첫 줄 판정부터. PR 가지에 push 하지 않는다. 무거운 검사는 새로 걸지 않는다.\n- 몇 줄짜리 고침이면 리뷰에 그 줄을 그대로 적는다(고친 뒤 그 줄만 좁게 본다). 시험이 하나 더 있으면 좋겠다는 것은 nit.'
DB='🔴 **Kyu 12-20 21:39 JST "계획서대로, DB 맞추도록 하자구."** · 한 DB 계획서 일감 '
AI='🔴 **Kyu 12-20 23:53 JST "나는 wing 을 바뀐 디자인으로 빨리 써보고 싶고, 그 안에서 ai 와 대화도 해보고싶어. 어느정도 수준인지 알고싶거든."**'
def mk(i,repo,kind,led,nov,read,title,why,req,doc,files,first,pts=None,branch=None):
    x=build(i,i[:2].lower(),'',led,nov,read,title,why,req,doc,files,first).replace('- 계획서 9절  줄은 오케가 고친다(파일 겹침 막기).\n','').replace('분류: 설계심',f'분류: {kind}',1)
    if repo=='storeport': x=x.replace('리포 **curiocity-relay** · 새 가지','리포 **storeport** · 새 가지').replace(five,'')
    if branch: x=re.sub(r'새 가지 `[^`]+`\(origin/main 최신에서\) · PR 하나',branch,x,count=1)
    if pts: x=prebreak(x,pts)
    p=f'queue/{i[:2].lower()}/{i}.md'; assert not os.path.exists(p),p; w(p,x)
def plan(T,text,item,q,kind='dispatch'):
    f='ledger/plan.json';p=json.load(open(f));p['updated_at']=T;p['basis']['at']=T
    if text:p['basis']['text']=text
    p['changes'].append({"at":T,"hub":"oke","item":item,"from":"착지","to":"발부","kind":kind,"kyu_quote":q,"origin":"oke"})
    open(f,'w').write(json.dumps(p,ensure_ascii=False,indent=2)+'\n')
def hand(subs):
    f='ledger/handoff-20261221.md';s=open(f).read()
    for a,b in subs:
        n=len(re.findall(a,s,flags=re.M)); assert n>=1,a; s=re.sub(a,lambda m:b,s,count=1,flags=re.M)
    open(f,'w').write(s)

_rv0=rv
def rv(i,repo,*a,**k):
    _rv0(i,repo,*a,**k)
    if repo=='agilo-medusa-pos-fork':
        p=f'queue/{i[:2].lower()}/{i}.md'; x=open(p).read()
        x=x.replace('리포 **curiocity-relay** PR','리포 **agilo-medusa-pos-fork** PR').replace('`CuriocityDevAi/curiocity-relay` #','`CuriocityDevAi/agilo-medusa-pos-fork` #').replace('curiocity-relay/pull/','agilo-medusa-pos-fork/pull/').replace(' · relay #',' · fork #')
        open(p,'w').write(x)

_mk0=mk
def mk(i,repo,*a,**k):
    _mk0(i,repo,*a,**k)
    p=f'queue/{i[:2].lower()}/{i}.md'; x=open(p).read()
    x=x.rstrip('\n')+'\n- 🔴 (R0-1219-DO) 질문 도구(선택 창)를 쓰지 않는다 — 막히면 리포트에 적고 끝낸다 · push 뒤 `git ls-remote origin <가지>` 로 원격 커밋이 내 HEAD 인지 확인(`| tail` 로 종료 코드 가리지 않기) · main 이 빨강이면 기다리지 말고 리포트로 끝낸다.\n'
    open(p,'w').write(x)

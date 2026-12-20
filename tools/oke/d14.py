exec(open('/home/claude/oke/wing.py').read())
KC1='🔴 **Kyu 12-20 00:22 JST "확정."**(상담봇 설계서) · 설계서 "단계별 통과 기준" **1단계(뼈대)** · 0단계 = storeport #624 머지됨(f3252bd)'
small='\n- 🔴 **일을 작게**: 40분 안에 PR 본문과 리포트까지 끝낸다. 시간이 모자라면 남은 것을 "다음 일감으로"에 적고 리포트를 먼저 쓴다.'
def ca(i,title,why,req,files,nov,first):
    hub=i[:2].lower()
    x=build(i,hub,'',KC1,nov,'storeport main 의 `packages/careagent-contracts/**`(README 와 약속 6가지) · storeport 가지 `careagent-design-20261220` 의 `docs/plans/careagent-design-20261220.md`("대화의 주인" · "막는 장치 네 겹" · "쓰는 오픈소스 부품" · "Chatwoot 이 주는 것과 우리가 만드는 것" · "단계별 통과 기준") · relay 가지 `R0-1219-I` 의 `docs/plans/support-bot-oss-fit-20261219.md`(띄운 방법과 결과) · relay `ledger/oke-decisions-20261220.md`',
     title,why,req+'\n- 진짜 LLM · 진짜 WhatsApp · 바깥 통신 0. 실제 가게 · 회사 · 손님 이름과 번호는 쓰지 않는다. MEROS 코드(`apps/commerce-core` · POS)를 import 하지 않는다. 새 의존성은 사용권과 판 번호를 PR 본문에 적고 판을 고정한다.'+small,
     '- PR 본문: 설계서의 어느 절을 만들었는지 · 선택 3줄 · 다음 일감으로.',files,first)
    x=x.replace('리포 **curiocity-relay** · 새 가지','리포 **storeport** · 새 가지').replace('분류: 설계심','분류: 상담봇',1).replace('- 계획서 9절  줄은 오케가 고친다(파일 겹침 막기).\n','').replace(five,'')
    w(f'queue/{hub}/{i}.md',x)
ca('M1-1219-T','상담봇 1단계 ① — 얇은 두뇌의 뼈대(가짜 AI · 가짜 상담함으로 한 바퀴)',
'상담봇의 약속 파일이 머지됐다. 이제 두뇌의 가장 얇은 뼈대를 세운다. 가짜 손님의 글이 들어가면 약속대로 판정하고 답이 나오는 한 바퀴가 도는 것까지다. 규칙의 자세한 내용과 화면은 다음 단계다.',
'''1. 새 앱 폴더(권고 `apps/careagent-brain/`)에 LangGraph JS 로 흐름 뼈대: 메시지 받기 → 알아듣기(가짜 AI) → **코드가** 앱 설정을 보고 길 정하기(봇 · 초안 · 사람) → 답 만들기 → 내보내기. 모든 자료는 `careagent-contracts` 의 틀로 검사한다.
2. **상담함 연결 약속**을 하나 정한다(받기 · 보내기 · 내부 메모 · 사람에게 넘기기 · 대화의 주인 알리기). 이번에는 메모리 안의 **가짜 상담함** 구현만. Chatwoot 구현은 다음 일감이 이 약속에 맞춘다. 약속은 contracts 꾸러미에 넣고 판 번호를 올린다.
3. **AI 연결 약속**도 하나(모델 이름 · 입력 · 출력 · 토큰 수 · 걸린 시간 · 실패). 이번에는 가짜 AI 만. 실제 회사 연결 코드는 넣지 않는다.
4. 고장 길 세 가지만 뼈대에: AI 가 늦음(5초) → 한 번 다시 → 사람 / AI 가 틀 밖의 답 → 사람 / 같은 메시지 두 번 → 한 번만 답.
5. 대화의 주인(상태 4개)은 contracts 의 함수를 그대로 쓴다. 상태 저장은 이번에는 메모리(다음 단계에서 Postgres).
6. 비용 한 줄을 호출마다 남긴다(가짜 값).
7. 시험: contracts 의 시험 대화 묶음에서 "기본 대화"와 "사람에게 가야 하는 질문"을 뼈대에 흘려, 사람 질문 100% 사람에게 · 고장 세 가지 통과. 가게 앱 설정과 다른 업종 앱 설정 둘 다.''',
'새 폴더 `apps/careagent-brain/**` · `packages/careagent-contracts/**`(상담함 연결 · AI 연결 약속 더하기) · 워크스페이스 등록 · CI 에 이 폴더 시험 한 줄.','Chatwoot 을 띄우거나 잇는 일은 R0-1219-AB 것. 관리자 화면 · 매니저 알림 · 지식 검색은 다음 단계. 옛 `apps/careagent`(있으면)는 건드리지 않는다.',
'M1-1219-T · storeport #<번호> · head <sha> · 한 바퀴 돎(앱 설정 2벌) · 사람 질문 100% 사람에게 · 고장 3/3 · 바깥 통신 0 · CI')
ca('R0-1219-AB','상담봇 1단계 ② — Chatwoot 무료판을 바깥 통신을 막은 채 띄우고, 주고받는 자료를 녹화하기',
'상담함은 Chatwoot 무료판을 쓴다. 지난 시험에서 Chatwoot 이 가짜 주소 설정을 무시하고 Meta 에 요청을 보낸 일이 있었다. 그래서 이번에는 바깥 통신부터 막고 띄운다. 그리고 Chatwoot 이 봇에게 보내는 자료를 녹화해 두어, 두뇌가 Chatwoot 없이도 시험할 수 있게 한다. 지난번에 직접 띄워 본 R0 가 맡는다.',
'''1. 🔴 **먼저 바깥 통신을 막는다**: Chatwoot 프로세스가 이 컴퓨터 밖으로 나가는 연결을 못 하게 하는 방법을 정하고(프록시를 없는 주소로 · 프로세스 단위 차단 등 · Air 의 방화벽 설정은 바꾸지 않는다), 띄우기 **전에** 그 막이가 도는 것을 시험 요청으로 보인다. 띄운 뒤 나가려던 연결 수를 세어 리포트에(0 이어야 하고, 시도가 있었으면 어디로였는지).
2. Chatwoot 무료판을 판 고정(지난번 4.21.0)으로, **`enterprise/` 폴더를 지운 채** 띄우는 스크립트 하나(`infra/careagent-chatwoot/` 권고). 임시 폴더와 다른 포트. 원격 측정 끄기. 끄는 스크립트와 지우는 스크립트도.
3. 로고: 설정값으로 "Powered by Chatwoot" 을 떼고, 판을 올리면 다시 나오는지 잡는 확인 스크립트. 저작권 문구 파일은 남긴다.
4. 지어낸 가게 계정 하나 · 웹 채팅 채널 하나 · Agent Bot 하나를 만들고, 손님 글 → Agent Bot 웹훅으로 가는 자료와 봇이 답 · 내부 메모 · 사람에게 넘기기를 할 때 부르는 API 를 **녹화**해 시험 자료 파일로 남긴다(토큰과 서명은 지어낸 값으로 바꿔서).
5. 휴대폰 직원 앱의 알림이 바깥 서버를 거치는지 설정과 문서로 확인해 한 줄(실제로 보내지 않는다).
6. 끝나면 띄운 프로세스 · 포트 · 임시 폴더 0.
7. 두뇌와 잇는 코드는 쓰지 않는다(M1-1219-T 가 상담함 연결 약속을 정한 뒤 다음 일감).''',
'새 폴더 `infra/careagent-chatwoot/**`(스크립트 · README) · `packages/careagent-contracts/fixtures/chatwoot/**`(녹화한 자료).','두뇌(`apps/careagent-brain`)와 contracts 의 틀 파일은 M1-1219-T 것 — 녹화 자료 폴더만 더한다. Air 의 상시 서버 · 방화벽 · Postgres 는 건드리지 않는다(임시 Postgres 를 따로).',
'R0-1219-AB · storeport #<번호> · head <sha> · 바깥으로 나간 연결 0(시도 N) · enterprise 없음 · 로고 뗌 · 녹화 자료 N개 · 남은 프로세스 0')
import json,re
f='ledger/plan.json';p=json.load(open(f));T="2026-12-20T03:45:00+07:00";p['updated_at']=T;p['basis']['at']=T
p['basis']['text']="12-20 03:4x WIB 틱(20:45Z) — **머지 storeport #624(상담봇 0단계 약속) · #633(자정 시험) / relay #366(설계심 DB 벽 · 다섯 번째 판정 APPROVE)**. #625 = CI 줄 서는 중(다음 틱 머지 시도). **상담봇 1단계 발부**: ① 두뇌 뼈대 M1-1219-T ② Chatwoot 띄우기(바깥 통신 막고) R0-1219-AB. || 이전: "+p['basis']['text'][:500]
for h in p['held']:
    if h['id']=='H-1218-01': h['waiting_for']="(03:4x) **#366 머지** → 다음은 Kyu: Air 사용자 만들기(K-1218-01) — Kyu 가 돌아오면 쉬운 말로 한 단계씩 안내. 그 전에는 `wall --apply` 와 러너 등록 금지 · 이전: "+str(h.get('waiting_for',''))[:300]
for a,hub,t,o in(('M1-1219-T','m1','상담봇 1단계 ① 두뇌 뼈대','plan'),('R0-1219-AB','r0','상담봇 1단계 ② Chatwoot 띄우기와 녹화','plan')):
    p['changes'].append({"at":T,"hub":hub,"item":a+" 발부 — "+t,"from":"대기","to":"발부","kind":"dispatch","kyu_quote":"확정.","origin":"plan"})
for r,n,t in(('storeport',624,'상담봇 0단계 약속 6가지'),('storeport',633,'자정 직후 실패 시험 고침'),('relay',366,'설계심 DB 벽 스크립트')):
    p['changes'].append({"at":T,"hub":"oke","item":f"{r} #{n} 머지 — {t}","from":"리뷰","to":"머지","kind":"merge","kyu_quote":"","origin":"oke"})
open(f,'w').write(json.dumps(p,ensure_ascii=False,indent=2)+'\n')
f='ledger/handoff-20261220.md';s=open(f).read()
s=re.sub(r'## 상태 \(.*?\n## Kyu 에게','''## 상태 (20:45Z 12-19)
- **머지(storeport)**: #620(S1) · #618(S5) · #619(S4) · #622 · #630(보안 패치) · #631 · #632(CI 나누기) · #634(S15) · **#624(상담봇 0단계)** · #633(자정 시험)
- **머지(relay)**: #372(POS 흰 화면 · Kyu 실기 대기) · #370(설계심 U5) · **#366(설계심 DB 벽)**
- **머지 대기(재리뷰 없이 · 틱마다 시도)**: storeport #625(S9 · head 579c568) · #621(S2 · M2-1219-M 이 다시 돌리는 중)
- 진행: M0-1219-N(#628 고침) · M1-1219-S(#629 고침) · M2-1219-M(#621 다시) · M3-1219-O(#627 고침) · R0-1219-Z(#635 S14 리뷰)
- 큐: M1-1219-T(**상담봇 1단계 ① 두뇌 뼈대**) · M3-1219-P(S3) · R0-1219-AB(**상담봇 1단계 ② Chatwoot 띄우기**)
- **세움: relay #355(가짜 WhatsApp)**
- 다음 상담봇: ① 과 ② 착지 → 리뷰 → 머지 → 1단계 ③ Chatwoot 연결 구현(① 의 상담함 연결 약속 + ② 의 녹화 자료) → 2단계(규칙 문 · 설정 · 대화의 주인 저장 · 비용 장부) · 0단계 nit 5개 중 3개는 2단계 전에(R0-1219-Y 리포트)
- 다음 Wing: #628 · #629 고침 → 재리뷰 → 머지 / S6 · S2 머지 뒤 S7(결제 칸 · 이메일 칸 없애기) · S13 / S10 남은 것 / S12
- M2 가 비면: S10 남은 것 또는 S13(S6 뒤)
- 설계심 다음: U7 · U8(Wing/상담봇 뒤 순위)
- 리뷰 대기: storeport #623(조사 문서) / draft #626(머지 금지)
- 다음 ID: M0-1219-O · M1-1219-U · M2-1219-N · M3-1219-Q · R0-1219-AC

## Kyu 에게''',s,flags=re.S)
if 'K-1218-01' not in s.split('## Kyu 에게')[1]:
    s=s.replace('- 직접: Meta 시험 번호','- 직접(**#366 머지됨**): Air 에 설계심 시험용 사용자 만들기(K-1218-01) — 오케가 한 단계씩 안내. 그 전에는 벽을 실제로 세우지 않는다.\n- 직접: Meta 시험 번호')
open(f,'w').write(s)

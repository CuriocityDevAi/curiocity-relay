exec(open('/home/claude/oke/lib.py').read())
import subprocess
def ren(h,a,h2,b,extra=lambda s:s):
    assert not os.path.exists(f'status/claims/{a}.json'),a
    s=open(f'queue/{h}/{a}.md').read().replace(a,b).replace(f'{h}/{a}',f'{h2}/{b}').replace(f'`{h}/',f'`{h2}/') if h!=h2 else open(f'queue/{h}/{a}.md').read().replace(a,b)
    w(f'queue/{h2}/{b}.md',extra(s)); os.remove(f'queue/{h}/{a}.md')
D='storeport `docs/plans/careagent-design-20261220.md` (**찾기로 그 절만**)'
ren('m2','M2-1219-BN','m1','M1-1219-BJ',lambda s:s.replace('너는 다음에 이 모양으로 Wing 채팅 화면(W3)을 만든다. **만들 사람의 눈으로** 모자란 칸을 지금 찾는다.','M2 가 곧 이 모양으로 Wing 채팅 화면(W3)을, M0 가 서버(W2)를 만든다. **만들 사람의 눈으로** 모자란 칸을 지금 찾는다.'))
ren('m2','M2-1219-BP','m1','M1-1219-BK')
f='queue/m0/M0-1219-BN.md'; s=open(f).read()
assert not os.path.exists('status/claims/M0-1219-BN.json')
n=s.count('`M3-1219-BD`(PR #689 · L2)'); assert n; s=s.replace('`M3-1219-BD`(PR #689 · L2)','`M3-1219-BE`(PR #694 · L2 + L3 를 함께 품음)'); open(f,'w').write(s)
mk('M3-1219-BF','storeport','상담봇','R0-1219-CJ 의 **blocker 1**(L2 · #689 · 1회째) · '+AI,'관리자 화면 · 약속 묶음(#691) · `src/web-chat/**`(W2).',
'relay `r0/R0-1219-CJ-report.md` 와 #689 의 리뷰(고칠 diff 전체가 적혀 있음)','상담봇 — 위험한 질문의 낌새가 있으면 봇이 답하지 않게(L2 고침 · L3 와 한 묶음으로)','AI 가 질문을 잘못 알아들으면 환불과 알레르기 글에 봇이 답했다(38개 중 8개). 코드가 낱말로 한 번 더 막는다.',
'1. 🔴 **#689 는 따로 머지하지 않는다.** 네 #694 가지(`M3-1219-BE`)에 이 고침을 넣어 L2 + L3 를 한 PR 로 낸다. #689 는 오케가 닫는다. #694 제목과 본문을 그렇게 고친다.\n2. R0 의 리뷰에 적힌 낱말 고침을 넣는다. 잠긴 네 종류(환불 · 알레르기 · 큰 주문 · 사람 부르기)에서 **AI 가 어떤 틀린 종류를 말해도 봇이 답한 글 0**.\n3. 큰 주문: `x50` · `5 lusin` · 글로 쓴 수(`lima puluh toples`) · 앱 설정의 큰 주문 기준을 쓴다.\n4. nit 1(말로 쓴 숫자) · nit 2(`cocok untuk yang alergi` 가 나가는 문을 지나감)를 L3 의 나가는 문에서.\n5. 정상 글을 얼마나 잘못 사람에게 보내는지 앞뒤 숫자로(시험 묶음의 정상 글 전부).',
'- PR 본문: 앞뒤 표(위험한 글에 봇이 답한 수 · 정상 글이 사람에게 간 수).','`apps/careagent-brain/src/ladder/**` · `src/gates/out-gate.ts` · 낱말 목록 · 그 시험.',
'M3-1219-BF · storeport #694 · head <sha> · 위험한 글에 봇이 답함 0/N · 정상 글이 사람에게 간 수 앞 N 뒤 N · 판 5 다름 0 · CI',
['세 언어의 말투 · 줄임말 · 띄어쓰기 없는 글로 새 예를 열 개씩 지어 넣어 본다 — 리뷰의 예만 막으면 다시 되돌아온다','"tidak ada alergi" · "gak jadi refund" 같은 아닌 말도 사람에게 가는 쪽이 맞다고 보고 세기만 한다','낱말 목록이 앱마다 다른 이름으로 박히지 않는지(여러 앱이 쓴다)'],
branch='네 가지 `M3-1219-BE`(PR #694)에 이어서 커밋한다. 새 PR 은 만들지 않는다')
rv('R0-1219-CO','storeport','상담봇',693,'M1-1219-BH','a87e49c60000'[:8],'M1-1219-BH',AI+' · 상담봇 일감 **L5** · storeport PR **#693** **첫 판정**(CI 초록)',
'"열기만 했는데 저장된 설정이 바뀜 · 잠긴 네 종류를 풀 수 있음 · 적용 전에 안 보인 변경이 저장됨 · 다른 창의 것을 덮어씀 · 옛 설정이 안 열림"','`apps/careagent-admin/src/pages/who/**`','"누가 답하나" 네 단 화면 리뷰 — 매니저가 모르게 바뀌는 것이 없나','매니저가 여기서 고른 대로 봇이 움직인다.',
'1. 옛 설정 → 네 단으로 바꾸기 → 저장 → 다시 열기. 요약에 나온 것과 저장된 것이 같은지 칸마다.\n2. 처음 보는 매니저의 눈으로 375 폭에서 읽고 헷갈리는 글 다섯까지.\n3. 20분 안에.\n'+RT,'상담봇 관리자의 "누가 답하나".')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip(); H=T[11:16]
plan(T,f'12-21 {H} WIB — 상담봇 두뇌(L2)는 리뷰가 "AI 가 잘못 알아들으면 환불 · 알레르기 글에 봇이 답함(38개 중 8개)"을 찾아 되돌아옴 → L3 과 한 묶음(#694)으로 고침. 맥북은 무거운 검사 이름표를 뗐고 도는 검사 0. Wing 결제 화면들은 #692 한 묶음으로 리뷰 중.','발부 M3-1219-BF(L2 blocker · L3 와 한 PR) · M1-1219-BJ(W1 리뷰 · M2 에서 옮김) · M1-1219-BK(relay #395 리뷰 · M2 에서 옮김) · R0-1219-CO(#693 리뷰)','그 안에서 ai 와 대화도 해보고싶어.')
hand([(r'^허브\(진행 → 큐\) · .*$',f'허브(진행 → 큐) · {H} WIB:'),
(r'^- M0: .*$','- M0: BM(relay #393 좁은 재확인) → **BN(W2 · #691 + #694 위에서)** / 맥북 이름표 뗌(04:58 JST · 도는 검사 0 · `HEAVY_FALLBACK_MBP` off)'),
(r'^- M1: .*$','- M1: **BJ(W1 #691 리뷰)** → BK(relay #395 리뷰) → 다음은 #694 리뷰'),
(r'^- M2: .*$','- M2: BK 마무리(넓은 화면 나 · storeport #692) → BM(storeport #690 리뷰) → **BO(W3 · #692 + #691 위에서)**'),
(r'^- M3: .*$','- M3: BE 마무리(L3 · storeport #694) → **BF(L2 blocker 를 #694 에 · #689 는 닫을 것)** → L7'),
(r'^- R0: .*$','- R0: **CM(#692 리뷰 · #685 를 품음)** → CN(relay #394 리뷰) → **CO(L5 #693 리뷰 · 머지는 #694 뒤)**'),
(r'^- 다음 ID.*$','- 다음 ID: M0-1219-BO · M1-1219-BL · M2-1219-BQ · M3-1219-BG · R0-1219-CP')])

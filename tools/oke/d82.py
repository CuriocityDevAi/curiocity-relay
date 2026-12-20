exec(open('/home/claude/oke/lib.py').read())
import subprocess
def ren(h,a,b):
    assert not os.path.exists(f'status/claims/{a}.json'),a
    s=open(f'queue/{h}/{a}.md').read().replace(a,b); w(f'queue/{h}/{b}.md',s); os.remove(f'queue/{h}/{a}.md')
ren('r0','R0-1219-CK','R0-1219-CN')
rv('R0-1219-CL','storeport','Wing',685,'M0-1219-BG','fdf59b96','M0-1219-BG','네 R0-1219-CE 의 **blocker 1** · 오케가 네가 적은 한 줄을 옮김(이제 올라감 · 02:55 WIB) · storeport PR **#685** **재판정(좁게)**','"작은 폰에서 취소 실패 글이 가림 · CI 빨강"','`apps/wing/src/wing/cancel/form.tsx`','Wing 취소 실패 글 재확인','그 한 줄만 본다.','1. 375×667 · 375×553 · 320×568 두 언어, 크롬 · WebKit. 10분 안에. 새 흠은 nit 로만.\n'+RT,'없음.')
rv('R0-1219-CM','storeport','Wing',692,'M2-1219-BK','(지금 head)','M2-1219-BK','🔴 **Kyu 12-21 00:40 JST 넓은 화면 시안 "좋아."** · **M2-1219-BK**(넓은 화면 나 · 픽업 · QR · 완료 · 취소) storeport PR **#692** **첫 판정**',
'"폰 화면이 달라짐 · 주문 · 결제 · 취소가 전과 다르게 됨 · 노트북에서 QR 이나 낼 금액을 못 봄 · QR 을 못 읽음 · 두 언어 가운데 하나가 빠짐 · 시험에서 확인하던 것이 빠짐"','`apps/wing/src/wing/{pickup,qris,cancel}/**`','Wing 넓은 화면 나 리뷰 — 노트북에서 결제와 완료까지','이것이 들어가면 노트북에서도 새 디자인으로 주문 한 바퀴를 다 걷는다.',
'1. `WIDE.md` 통과 기준 1 ~ 4 를 이 화면들에. 1280 × 720 에서 QR 과 낼 금액이 같이 보이는지.\n2. #685 의 고친 줄(취소 실패 글이 단추 묶음 안)이 이 가지에도 살아 있는지.\n3. 결제가 끝난 순간 · 시간이 끝난 순간의 화면. 25분 안에.\n'+RT,'노트북에서 픽업 고르기 · QR · 완료 · 취소.')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip(); H=T[11:16]
plan(T,f'12-21 {H} WIB — **머지: Wing 넓은 화면 가(#688 · 첫 화면 · 메뉴 · 상세 · 장바구니)**. 픽업 · QR · 완료 · 취소(#685)는 한 줄 고쳐 올라감 → 좁은 확인. 넓은 화면 나(#692) · 누가 답하나(L5 · #693) · W1(#691) 올라옴.','머지 #688 · 발부 R0-1219-CL(#685 좁은 재확인) · R0-1219-CM(#692 리뷰) · R0-1219-CK → CN','나는 wing 을 바뀐 디자인으로 빨리 써보고 싶고')
f='ledger/plan.json';p=json.load(open(f))
for t in p['kyu_todo']:
    if t['id']=='K-1221-02': t['what']+=' 🔴 노트북 폭(#688)도 들어갔다: 창을 넓히면 머리줄 · 첫 화면 · 메뉴 3칸 · 상세 · 장바구니가 시안의 넓은 배치가 되고, 좁히면 폰 화면이 된다.'
open(f,'w').write(json.dumps(p,ensure_ascii=False,indent=2)+'\n')
hand([(r'^허브\(진행 → 큐\) · .*$',f'허브(진행 → 큐) · {H} WIB:'),
(r'^- M1: .*$','- M1: BH 마무리(L5 · storeport #693) → BI(relay #392 좁은 재확인)'),
(r'^- R0: .*$','- R0: **CJ(L2 #689 리뷰)** → **CL(#685 좁은 재확인 fdf59b96)** → **CM(#692 리뷰)** → CN(relay #394 리뷰)'),
(r'^- \*\*머지됨\(18:16 ~ 18:33Z\)\*\*: ','- **#688 머지됨(넓은 화면 가)** · **머지됨(18:16 ~ 18:33Z)**: '),
(r'^- 다음 ID.*$','- 다음 ID: M0-1219-BO · M1-1219-BJ · M2-1219-BQ · M3-1219-BF · R0-1219-CO')])

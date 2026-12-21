exec(open('/home/claude/oke/lib.py').read())
import subprocess
rv('M1-1219-BX','storeport','상담봇',703,'R0-1219-CX','7ed29c63','R0-1219-CX','🔴 Kyu 결정 "한 달 한도 10달러" · storeport PR **#703**(한 달 쓴 돈을 껐다 켜도 기억) **첫 판정** · #701 위(그 뒤 머지)',
'"서버를 껐다 켜면 쓴 돈이 0 · 장부를 못 읽어도 AI 를 부름 · 앱끼리 돈이 섞임 · 쓴 돈 파일에 열쇠나 손님 글 · 파일 권한이 600 이 아님 · CI 빨강"','`apps/careagent-brain/src/real-ai/budget-gate.ts` · 쓴 돈 파일','한 달 한도 기억 리뷰 — 껐다 켜도 10달러가 지켜지나','진짜 열쇠를 넣기 전 마지막 확인이다.',
'1. 9.9달러 · 껐다 켬(임시 DB 도 새로) · 0.2달러 → 막힘. 장부 죽음 · 파일 깨짐 · 파일 지움 → 어떻게 되는지(지우면 잊는 것은 PR 이 적은 약점 — 위험 정도만).\n2. 자카르타 달 바뀜.\n3. 20분 안에.\n'+RT,'없음.')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip(); H=T[11:16]
plan(T,f'12-21 {H} WIB — **머지: `ds wing on` 이 상담봇도 같이 켜 Wing 안 대화(relay #402)** — 묻기 · 답 창 · 넘김 · 최소화가 설계심에서 된다(답은 아직 "매장이 확인" 만 → M3 가 가짜 AI 로 · #704). 진짜 AI 스위치(#701) · 한 달 쓴 돈(#703) main 맞춤 끝 → CI · #703 리뷰.','머지 relay #402 · 발부 M1-1219-BX(#703 리뷰)','그 안에서 ai 와 대화도 해보고싶어.')
hand([(r'^허브\(진행 → 큐\) · .*$',f'허브(진행 → 큐) · {H} WIB:'),(r'^- M1: .*$','- M1: **BX(#703 한 달 쓴 돈 리뷰)**'),(r'M1-1219-BX · M2','M1-1219-BY · M2')])
f='ledger/plan.json';p=json.load(open(f))
for t in p['kyu_todo']:
    if t['id']=='K-1221-02': t['how']+=' · 🔴 상품을 열고 바로 담기를 누르면 아무 일 없이 끝날 수 있다(고치는 중) — 2~3초 뒤에 누른다 · 상품 화면 아래 묻기 칸도 보인다(`ds wing on` · 답은 아직 "매장이 확인" 만)'
open(f,'w').write(json.dumps(p,ensure_ascii=False,indent=2)+'\n')

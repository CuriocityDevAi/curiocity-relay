exec(open('/home/claude/oke/lib.py').read())
import subprocess
NV='- 🔴 `--no-verify` · 훅 끄기는 중간 커밋에도 쓰지 않는다.'
def cu(i,pr,br,extra,files,first):
    mk(i,'storeport','Wing','storeport **#'+pr+'** APPROVE 받음 · 밑의 PR(#696 · #695)이 squash 로 main 에 들어가 **main 과 부딪힘**',
    '리뷰가 본 것 말고 새 기능을 더하지 않는다.','`git diff origin/main...origin/'+br+'` · 이 PR 의 리뷰 리포트',
    'storeport #'+pr+' 를 main 에 맞추기','리뷰는 통과했다. 밑의 PR 들이 main 에 합쳐지며 같은 파일이 부딪혔다. 풀고 CI 를 돌린다.',
    '1. 네 가지에 origin/main 을 합친다. 부딪힌 곳은 **main 쪽(이미 리뷰 · 머지된 것)을 바탕으로 이 PR 의 변경만 다시 얹는다.**\n2. 합친 뒤 `git diff origin/main --stat` 이 이 PR 의 파일뿐인지.\n'+extra+'3. Wing 단위 시험 · 이 PR 의 e2e 를 다시. 🔴 20분 안에 push.\n'+NV,
    '- PR 본문에 "main 맞춤" 한 줄.',files,first,branch='네 가지 `'+br+'`(PR #'+pr+')에 이어서')
cu('M2-1219-BT','697','M2-1219-BQ','2-1. R0-1219-CQ 가 적은 시험 한 줄(글자 수 기대값 10 → 9)도 고친다.\n','이 PR 의 파일 · 부딪힌 파일.','M2-1219-BT · storeport #697 · head <sha> · main 과 차이 = 이 PR 만 · 시험 · CI')
cu('M0-1219-BR','698','M0-1219-BP','','이 PR 의 파일 · 부딪힌 파일.','M0-1219-BR · storeport #698 · head <sha> · main 과 차이 = 이 PR 만 · 시험 · CI')
mk('M1-1219-BT','relay','설계심','R0-1219-CS 의 **blocker 1**(relay #399 · 1회째)','코어 · 다른 앱 설정.','`r0/R0-1219-CS-report.md`(고칠 줄)',
'설계심 — 은행 칸이 POS 의 QR 주문(초안 주문)을 읽게','POS QR 주문은 "초안 주문" 인데 은행 칸이 초안을 빼는 목록을 읽었다. 한 줄이다.',
'1. `sim/apps/one-shop/fake-pay.json` 의 POS `key_from` 을 리뷰대로 · 그 시험 자료.\n2. `ds store on` 으로 POS QRIS → 은행 칸에 청구서 → [돈 냈어요] → POS 결제됨. 다른 스택이 같은 포트에 있으면 끄고 한다(네 것만).\n3. 20분 안에.\n'+five5,'- PR 본문에 한 줄.','`sim/apps/one-shop/fake-pay.json` · 그 시험 자료.','M1-1219-BT · relay #399 · head <sha> · 은행 칸 POS 청구서 · 돈 냈어요 → 결제됨 · CI',branch='네 가지 `M1-1219-BR`(PR #399)에 이어서')
rv('R0-1219-CT','storeport','상담봇',699,'M3-1219-BI','1eb3ae81','M3-1219-BI',AI+' · 상담봇 일감 **L7** · storeport PR **#699** **첫 판정**(CI 는 #694 머지 뒤)',
'"시험 비용이 손님 비용과 섞임 · 같은 글에 비용이 두 번 · 앱을 바꾸면 남의 대화가 보임 · 판 5 설정 화면이 달라짐 · 375 에서 글이 깨짐 · CI 빨강"','`apps/careagent-brain/src/trial/**` · `apps/careagent-admin/src/pages/trial/**`','시험해 보기 리뷰 — 답한 단 · 까닭 · 비용이 맞게 보이나','Kyu 가 진짜 AI 를 켜고 처음 볼 화면이다. 까닭이 쉬운 말인지가 중요하다.',
'1. 세 언어 글 열 개로 단 · 까닭 · 비용 카드. 까닭을 처음 보는 매니저가 이해하는지 다섯 줄 의견.\n2. 메뉴를 다녀와도 대화가 남고 앱마다 따로인지.\n3. 25분 안에.\n'+RT,'상담봇 관리자 [시험해 보기].')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip(); H=T[11:16]
plan(T,f'12-21 {H} WIB — **머지: Wing 상품 화면 묻기 칸(W3 #696)**. W4 답 창(#698) · 상품 화면 픽업 고르기(#697) APPROVE → main 맞추기 뒤 CI · 머지. 진짜 AI 잇는 자리(#700) APPROVE. 두뇌(#694) main 맞춤 끝 → heavy 뒤 머지. 시험해 보기 L7(#699) 리뷰.','머지 #696 · 발부 M2-1219-BT(#697 main 맞춤) · M0-1219-BR(#698 main 맞춤) · M1-1219-BT(relay #399 한 줄) · R0-1219-CT(L7 #699 리뷰)','그 안에서 ai 와 대화도 해보고싶어.')
hand([(r'^허브\(진행 → 큐\) · .*$',f'허브(진행 → 큐) · {H} WIB:'),
(r'^- M0: .*$','- M0: **BR(#698 W4 main 맞춤)** → 다음 = L8 뒷부분(스위치 · L7 머지 뒤)'),
(r'^- M1: .*$','- M1: **BT(relay #399 POS QR 한 줄)**'),
(r'^- M2: .*$','- M2: **BT(#697 main 맞춤 + 시험 한 줄)** → 다음 = 장바구니에 고른 픽업 · 상품 화면에 남은 수'),
(r'^- M3: .*$','- M3: 비어 있음 / #694 main 맞춤 끝(72c2ac26 · heavy 대기) · #699(L7) 리뷰 중'),
(r'^- R0: .*$','- R0: **CT(L7 #699 리뷰)**'),
(r'^- 다음 ID.*$','- #696 머지됨(68ed628). APPROVE · 대기: #694(heavy) · #700(#694 뒤) · #697 · #698(main 맞춤 뒤 CI) · #693(#694 뒤).\n- 다음 ID: M0-1219-BS · M1-1219-BU · M2-1219-BU · M3-1219-BK · R0-1219-CU')])

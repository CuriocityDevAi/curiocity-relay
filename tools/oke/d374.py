exec(open('/home/claude/oke/lib.py').read())
import subprocess
ME='- 🔴 Air 부하가 높다: 시험은 한 번에 하나만(`VITEST_MAX_FORKS=1 VITEST_MIN_FORKS=1`) · 관련 시험만 · **상시 설계심은 켜고 끄지 않는다**(시험 서버는 빈 포트에 따로) · 남의 프로세스는 끄지 않고 네가 켠 것만 끈다 · 진짜 AI · 진짜 WhatsApp · 진짜 결제 0.\n- `check:pr` 는 돌리지 않고 관련 시험 + 타입 검사 + lint 뒤 push(전체는 CI). 첫 push 30분 안. 계획서 표는 고치지 않는다.\n- 🔴 relay 는 공개 저장소다: 구멍을 뚫는 법은 storeport PR 에만.\n'
YES='🔴 **Kyu 12-25 22:22 KST "너가 권장한거 전부 YES"** · 계획서 일감 '
ME2=ME
F='6a5217795871615e59eb082601c5074ce73a9633'
BASE='\n- 🔴 바탕 = `origin/OKE-1226-G-bundle`(지금까지 만든 것이 모두 든 묶음). **PR 의 base 도 그 가지로 연다**(main 이 아니다).'
K7='🔴🔴 **Kyu 12-26 07:03 KST "결제를 하고 나면 … 감사합니다. xx 내용으로 주문이 완료되었습니다. … 그 다음메세지로, 주문 상세내역 보기, 물품 준비상태 보기 버튼이 있어서, 고객이 원할때마다 언제든 클릭을 하면 상태를 알려줄 수 있도록"**'
IN='0. 이 PR 은 이미 묶음 #888 에 쌓였다. **main 에는 네 판정 뒤에만 간다.** 25분 안에 판정부터.\n'
BAR='- **판정의 자**: 막는 것 = main 보다 나빠진 것 · 돈이 틀림 · 손님이 풀 길 없이 갇힘 · 안전. 자세한 것과 글의 보기는 storeport PR 에만 적는다.\n'
NB='- **판정의 자**: 막는 것 = main 보다 나빠진 것 · 돈이 틀림 · 손님이 풀 길 없이 갇힘 · 안전. 자세한 것은 storeport PR 에만 적는다.\n'
N='7ff443e1e286ab55a806caf15d4b146aa6a992b1'
GN='\n- 🔴 바탕 = `origin/OKE-1226-G-next`('+N[:8]+'). **PR 의 base 도 그 가지로 연다**(main 이 아니다).'
DV='🔴 **Kyu 12-28 00:27 KST "고객에게 주소를 입력받아서, 직원이 배송을 시켜서 배달앱에 넘길수 있도록 …" · 00:45 "원해."** · 계획서 storeport #903 '
ON='🔴 **Kyu 12-28 00:15 KST "더 해야하는데 중간에 그만두어서 남겨뒀던 일들을 찾아봐줘. 그런것들 마무리할수있도록"** · 대사표 `m1/M1-1219-GZ-report.md` 10절 '
mk('M1-1219-HD','storeport','Wing',DV+'— R0-1219-IZ 가 **CHANGES**(blocker 2 · nit 8) → 계획서 고침','없음(문서만)','storeport PR #903 의 R0-1219-IZ 리뷰 전문(그대로 붙일 글이 거기에만 있다) · relay `r0/R0-1219-IZ-report.md`','Wing 배달 계획서에 리뷰가 준 줄 넣기','배달 계획서를 리뷰해 보니, 그대로 만들면 손님의 배달 정보가 본인이 아닌 사람에게 보일 수 있는 곳이 둘 있었다. 아직 만들기 전이다. 리뷰가 준 줄을 계획서에 넣어, 뒤 일감(S3 · S4 · W1 · W3)이 처음부터 막고 만들게 한다. **문서만 고친다.**','1. 리뷰의 B-1 · B-2 를 그대로 넣는다(S4 · W3 · S3 · W1 줄의 확인 조건과 파일 · 대사표 6번과 합계 줄).\n2. 차례: "W2 는 M2-1219-GN 뒤에" 를 "**W1 부터** 뒤에" 로. (M2-1219-GN = #902 는 묶음 #906 으로 main 에 가는 중이다.)\n3. nit 8개를 저마다 맞는 일감 줄에 한 줄씩 넣는다. nit 3(선물이라 받는 사람 번호를 적으면 포인트와 결제 완료 글이 그 사람에게 감 → 번호 칸을 둘로: 주문한 사람 · 받는 사람)은 **넣는 것으로 정한다**(오케 결정 · 되돌리기 = 칸을 하나로).\n4. 이미 나간 S1(M1-1219-HC) · S2(M0-1219-GJ)의 줄이 바뀌면 리포트 첫머리에 무엇이 바뀌었는지 적는다.\n5. PR #903 가지 `M1-1219-HB` 에 그대로 push 한다(새 PR 아님). 약점을 뚫는 법은 relay 리포트에 적지 않는다.\n'+ME,'- 배달 계획서가 리뷰를 통과할 꼴이 된다.','`docs/plans/wing-delivery-handoff-20261228.md` 하나','M1-1219-HD · storeport #903 · head · blocker 2/2 반영 · nit 8/8 반영',branch='가지 `M1-1219-HB`(PR #903 에 이어서 push · 새 PR 없음)')
mk('R0-1219-JA','storeport','상담봇',ON+'**2번**(Chatwoot 연결 기록이 메모리라 껐다 켜면 받아 둔 글을 잊는다)','묶음 #906(#901 이 `web-chat/serve.ts` · `config/hours.ts` 를 고침) — 그 파일은 만지지 않는다','relay `m1/M1-1219-GZ-report.md` 10절 2번 · `apps/careagent-brain/README.md`(켜기 전에 바꾸라고 적은 곳) · `apps/careagent-brain/src/chatwoot/log.ts` · 이미 DB 에 적는 다른 기록(`web-chat/postgres-book.ts` · `handoff/postgres-tickets.ts`)의 꼴','상담봇: Chatwoot 에서 받은 글의 기록을 DB 에 — 껐다 켜도 안 잊게','상담봇을 손님에게 켜기 전에 남은 일이다. 봇은 Chatwoot 에서 온 글을 "이미 받았다" 고 메모리에만 적어 둔다. 서버를 껐다 켜면 잊어서, 같은 글에 두 번 답하거나 받아 둔 글을 놓칠 수 있다. 이미 다른 기록이 쓰는 것과 같은 방식으로 DB 에 적는다.','1. 지금 메모리 기록이 지키는 것(같은 글 두 번 안 받기 등)을 먼저 시험으로 적고, DB 판이 같은 시험을 통과하게 한다.\n2. 새 migration 은 봇 DB 의 다음 번호로(지금 022 ~ 024 가 있다). 두 번 돌려도 같다.\n3. DB 가 죽었을 때: 서버가 꺼지지 않고, 글을 잃지 않는 쪽으로(#785 가 한 방식과 같게).\n4. 시험 환경과 폰 시험은 전과 똑같이 돈다(DB 주소가 없으면 메모리 그대로).\n5. 기록이 며칠 뒤 지워지는지는 이미 있는 설정을 따른다. 손님 글의 내용은 적지 않는다(번호 · 시각만 — 지금 메모리 기록이 무엇을 담는지 보고 같은 만큼만).'+GN+'\n'+ME,'- 봇 서버를 껐다 켜도 받은 글을 기억한다.','`apps/careagent-brain/src/chatwoot/log.ts` · 새 DB 판 파일 · 새 migration · 그 시험','R0-1219-JA · storeport #<번호> · head · 껐다 켠 뒤에도 기억 · DB 없으면 전과 같음',['같은 글에 두 번 답함','DB 가 죽으면 서버가 꺼짐','손님 글 내용이 기록에 남음'])
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'묶음 N storeport #906 · 계획서 고침 M1-1219-HD · Chatwoot 기록 DB R0-1219-JA','그런것들 마무리할수있도록 . 뭐가 있는지부터 보자.')
hand([(r'^- M1: .*$','- M1: **HC(배달 S1)** → HD(계획서에 리뷰 줄)'),(r'^- M0: .*$','- M0: **GJ(배달 S2)**'),(r'^- R0: .*$','- R0: **JA(Chatwoot 받은 글 기록을 DB 에)**'),(r'다음 ID: .*$','다음 ID: M0-1219-GK · M1-1219-HE · M2-1219-GP · M3-1219-CM · R0-1219-JB')])
open('ledger/handoff-20261228.md','a').write('''
## 12-28 02:00 KST
- 🟢 #901(R0-1219-IY · nit 4) · #902(M0-1219-GI · nit 3) APPROVE → G-next = `b88b16bb`(#899 · #900 · #901 · #902) → **묶음 N = storeport #906**(가지 OKE-1226-N-bundle · base main). CI 초록이면 squash(expectedHeadSha `b88b16bb939908895ee4a8e2ec177fa5ded57a65`) → 낱개 #899 ~ #902 닫기 → G-next 를 main 과 맞춤(`-s ours` · 먼저 차이 0 확인).
- 오케 자리(/home/claude/storeport · 부품 설치 없음)에서 `phone-test.test.mjs` 는 늘 2개 빨강("봇 서버의 부품이 없다") — 합치기 전에도 같다. 무시.
- #903 배달 계획서 = R0-1219-IZ CHANGES(blocker 2 = 손님 배달 정보가 남에게 보일 수 있는 곳 · nit 8) → M1-1219-HD 가 넣는다. 🔴 S3 · S4 · W1 · W3 는 HD 뒤에 낸다. W1 부터 #902 뒤.
- 발부: R0-1219-JA(GZ 10절 2번).
''')

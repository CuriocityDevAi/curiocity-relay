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
DV='🔴 **Kyu 12-28 00:27 KST "고객에게 주소를 입력받아서, 직원이 배송을 시켜서 배달앱에 넘길수 있도록 …" · 00:45 "원해."** · 계획서 `docs/plans/wing-delivery-handoff-20261228.md` 일감 '
ON='🔴 **Kyu 12-28 00:15 KST "더 해야하는데 중간에 그만두어서 남겨뒀던 일들을 찾아봐줘. 그런것들 마무리할수있도록"** · '
FIX='🔴 push 를 막던 `apps/careagent-admin/tests/server.test.ts` 는 고쳐졌다(storeport #927 · `origin/OKE-1226-G-next` = a1826ea5 에 들어 있음 · 고치기 전 168 ~ 264초 실패 → 뒤 1 ~ 3초 통과). **먼저 `git fetch` 하고 `origin/OKE-1226-G-next` 를 네 가지에 합친 뒤 push 한다.**'
mk('R0-1219-JS','storeport','상담봇',ON+'상담봇 운영 G7 — M3-1219-CQ 가 storeport **#933** 에 **CHANGES**(blocker 1 · nit 3 · "한 줄이면 고쳐진다")','만든 M2 는 W3 를 하는 중이라 네가 넣는다. 가지 `M2-1219-HD` 는 지금 아무도 안 만진다. M0 가 G6(#934 · `serve/config-cli.ts`)을 올리는 중 — 그 파일은 건드리지 않는다','storeport PR #933 의 M3-1219-CQ 리뷰 전문(고칠 줄이 적혀 있다) · relay `m3/M3-1219-CQ-report.md`','상담봇 상자 파일(#933) — 설정 명령(G6)이 들어와도 상자 만들기가 멈추지 않게 한 줄','상자 파일 자체는 되는데, 같이 들어갈 설정 명령(G6)이 합쳐지면 상자 만들기가 멈춘다고 리뷰가 찾았다. 한 줄이면 고쳐진다. 미리 고쳐 두면 둘을 쌓을 때 안 깨진다.','0. 🔴 **시간 규칙: 25분.** `--no-verify` 는 쓰지 않는다. '+FIX+' (가지 `M2-1219-HD`)\n1. 리뷰의 blocker 1 을 적힌 줄대로. 먼저 재현(G6 의 파일이 있을 때 멈추는 것 · `origin/M0-1219-HC` 를 임시로 합쳐 보면 된다 — 그 합친 것은 push 하지 않는다) → 고친 뒤 통과.\n2. nit 3 가운데 한두 줄이면 되는 것만 같이.\n3. PR #933 의 가지에 그대로 push(새 PR 아님). 🔴 Railway 를 건드리지 않고 어디에도 올리지 않는다.\n'+ME,'- 손님에게 달라지는 것 없음.','리뷰가 가리킨 파일 하나(+ 시험)','R0-1219-JS · storeport #933 · 새 head · blocker 1/1 · G6 과 합쳐도 통과',['Railway 에 무엇을 만들거나 바꿈','G6 의 파일을 고침'])
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'#933 고침 R0-1219-JS','타이트하게 자동작업')
hand([(r'^- R0: .*$','- R0: **JS(#933 에 리뷰 줄 하나)**'),(r'다음 ID: .*$','다음 ID: M0-1219-HD · M1-1219-HO · M2-1219-HF · M3-1219-CR · R0-1219-JT')])
open('ledger/handoff-20261228.md','a').write('''
## 12-28 10:10 KST
- CHANGES: #933(M3-1219-CQ · blocker 1 = G6 #934 가 합쳐지면 상자 만들기가 멈춤 · 한 줄 · nit 3 · `migrate` 는 빈 · 이미 된 · 반쯤 된 DB 에서 자료를 안 지움) → R0-1219-JS(만든 M2 는 W3 중). 그 뒤 M3 가 그 줄만 재확인.
- 도는 중: M0-1219-HC(G6 · 00:33Z · #934 열림) · M1-1219-HN(00:51Z) · M2-1219-HE(W3 · 00:51Z).
- 🟡 묶음 Q #926: pos-shard 2 가 00:40Z 쯤부터 도는 중 · 나머지 둘 대기.
''')

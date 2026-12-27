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
mk('M0-1219-GZ','storeport','상담봇',ON+'상담봇 운영 G3 — 네 M0-1219-GY 가 코드는 끝냈는데 push 가 두 번 막혔다(head 03096cac · 이 맥에만)','M2-1219-GZ 가 push 를 막는 `careagent-admin` 시험을 고치는 중이다 — 그 파일은 건드리지 않는다','네 리포트 `m0/M0-1219-GY-report.md` 의 "푸는 법" · 작업 폴더 `~/projects/storeport-wts/M0-1219-GY` · PR 본문 `.git/worktrees/M0-1219-GY/PR_BODY.md`','상담봇 운영 G3 올리기 — 막힌 push 를 다시 (코드는 고치지 않는다)','봇이 하나만 일하게 하는 코드는 이미 다 짜여 있고 이 맥에만 있다. push 할 때 저절로 도는 시험이 붐비는 맥에서 시간 초과로 막았다. 무거운 CI 한 바퀴가 방금 끝났으니 다시 올린다.','0. 🔴 **시간 규칙: 40분.** 코드는 고치지 않는다. `--no-verify` 는 쓰지 않는다.\n1. 먼저 M2-1219-GZ 의 고침이 `origin/OKE-1226-G-next` 에 들어왔는지 본다(`git fetch` → `apps/careagent-admin/tests/server.test.ts` 가 바뀌었는지). 들어왔으면 그것을 네 가지에 합친 뒤 push. 아직이면 네 리포트의 "푸는 법" 대로(`npm_config_workspace_concurrency=1`) push.\n2. 올라가면 PR 을 base `OKE-1226-G-next` 로 연다(본문은 준비된 파일).\n3. 또 막히면: 막은 시험의 이름과 그때 맥 부하(`uptime`)를 적고 멈춘다. 세 번 넘게 하지 않는다.\n'+ME,'- 손님에게 달라지는 것 없음.','없음(push 와 PR 만)','M0-1219-GZ · storeport #<번호> · head · push 됨/막힘(시험 이름 · 부하)',['코드를 고침','훅을 건너뜀'])
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'G3 push 다시 M0-1219-GZ','타이트하게 자동작업')
hand([(r'^- M0: .*$','- M0: **GZ(G3 의 막힌 push 다시)**'),(r'다음 ID: .*$','다음 ID: M0-1219-HA · M1-1219-HM · M2-1219-HA · M3-1219-CN · R0-1219-JQ')])
open('ledger/handoff-20261228.md','a').write('''
## 12-28 08:25 KST
- 🎉 **묶음 P #920 머지 = storeport main `c0da7f66`**(#910 #911 #912 #915 #914 #913 #916 #917 #918 #919 · CI 모두 초록 · 다시 돌린 것 1). 배포 때: **봇 먼저 · 주문 서버 나중**. 손님에게 달라지는 것 = 결제 뒤 글의 상품 이름 · 값 답의 "세금 별도".
- **G-next = `b9bda73c`**(main 과 맞춤) → 🟡 **묶음 Q = storeport #926**(#922 #921 #923 #924 · 33 파일 · feature-map · one-road 초록) CI 도는 중.
- 🔴 M0-1219-GY(운영 G3)도 push 가 막힘(head 03096cac 은 그 맥에만): 1차 `packages/careagent-contracts/tests/flow-brain.test.ts` 시간 초과 · 2차 `careagent-admin/tests/server.test.ts`(바탕에서도 떨어짐 · 맥 부하 15 ~ 40). → M0-1219-GZ(push 다시 · 코드 안 고침).
- 🔧 판단: 지금 병목은 코딩이 아니라 **맥 부하 때문에 push 가 안 되는 것**. 무거운 CI 가 도는 동안 허브 다섯이 같이 돌면 push 훅이 시간 초과. 새 만들기 일감을 더 쌓지 않고, 막힌 것을 올리는 데 집중한다. Kyu 에게: CI 러너나 허브 일부를 Mac mini 로.
- 도는 중: M2-1219-GZ(23:06Z) · M3-1219-CM(22:28Z · 상한 23:28Z) · R0-1219-JO(22:36Z · 상한 23:36Z) → JP · M1-1219-HL(23:02Z).
''')

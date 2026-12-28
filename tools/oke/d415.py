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
G='eaf696a7326ca6092752777d1e3013b6543d75fe'
GND='\n- 🔴 바탕 = `origin/OKE-1226-G-next`('+G[:8]+'). **PR 의 base 도 그 가지로 연다**(main 이 아니다).'
TM='0. 🔴 **시간 규칙**: **20분에 첫 push(되는 만큼) · 45분에 PR 과 리포트.** push 가 막히면 막은 시험의 이름을 리포트 첫머리에(`--no-verify` 는 쓰지 않는다).\n'
C0='0. CI 는 묶음이 main 으로 갈 때 돈다. 여기서는 판정만. **20분 안에.**\n'
KB='🔴 **Kyu 12-28 10:10 KST "wing 의 진행률이 궁금한데, 기본기(medusa에서제공하는 기능들) 를 더 추가한다고 했었는데" · 10:32 "올려줘"**(오케가 낸 7줄: 검색 → 주문 상세 → 내 정보 고치기 → 포인트 보기 → 주문 상태 → 결제 칸 미리 채우기 → 종류 · 사이트맵) · 근거 = relay `r0/R0-1219-IW-report.md` 대사표 '
COMMON='- 🔴 **있는 것을 쓴다**(Kyu 09-18 "코어 · 스타터에 이미 있는 기능은 최대한 활용하고 새로 만들지 않는다"): 코드 전에 PR 본문 맨 위에 "코어에 있음 / 스타터에 있음(막아 둠) / 새로 필요" 세 줄 대사표를 적는다. Medusa 는 2.17.2 다 — `.claude/skills/building-storefronts` 와 `MEDUSA-UPSTREAM.md` 를 읽고 `node_modules/@medusajs/*` 로 확인한다.\n- 네 언어(ID · EN · KR · JP)의 글 열쇠가 같다. 🔴 다른 허브도 `wing/i18n/messages/` 에 글을 더한다 — **새 열쇠는 이 일감의 이름으로 된 묶음 하나 아래에만 넣고 기존 줄의 차례를 바꾸지 않는다.**\n- 색은 뜻 이름 변수만(`--accent` 등 · 날 hex 금지). 폰 화면만 본다. 숫자만 넣는 칸은 숫자패드.\n- 착지 전에 진짜 브라우저(Playwright)로 폰 크기 스샷을 PR 에. 못 했으면 "미검증".\n'

mk('M2-1219-HM','curiocity-relay','도구','🔴🔴 **Air 디스크 여유 0.2GB**(허브 상태의 disk-low · 12-28 03:09Z · 같은 날 21:40Z(전날 밤)에는 18.5GB · 자동 청소는 "지움 0 · 남김 402") → **Kyu 12-28 12:23 KST "작업끝난 폴더 치우는 일감은 너가 자동으로 처리해줘"**','다른 허브 넷이 지금 돌고 있다 — 그 폴더와 그들이 띄운 것은 건드리지 않는다. `scripts/worktree-sweep.mjs` 는 네가 만든 것(M2-1219-EL)','`scripts/worktree-sweep.mjs` 와 `docs/worktree-sweep.md`(지금 규칙 = 48시간 조용해야 치움 · 하루 100개 · 확인 못 하면 남김 · 승인 대본은 `--keep-approved` 로 담고 치움) · `~/.hub-runner/worktree-sweep-removed.ndjson`','Air 디스크 비우기 — 끝난 일감 폴더 치우기 (지금 0.2GB)','허브들이 도는 맥(Air)의 디스크가 거의 찼다. 이대로면 허브 작업과 Kyu 의 `ds wing on` 이 실패한다. 끝난 일감 폴더가 402개 남아 있는데 자동 청소는 "48시간 조용해야 치운다" 는 규칙 때문에 하나도 못 지웠다(일감이 하루에 수십 개씩 나온다). Kyu 가 끝난 폴더를 치우는 것을 맡겼다.','0. 🔴 **시간 규칙: 10분 안에 "어디가 얼마" 를 허브 리포트 첫머리에 먼저 push**(중간 리포트) · 40분에 끝. 디스크가 차서 push 가 안 되면 가장 안전한 것(1번의 가)부터 치워 숨통을 튼다.\n1. **먼저 잰다**(지우기 전): 디스크 여유 · 일감 폴더들의 합 · 그 안의 다시 만들 수 있는 것(`node_modules` · `.next` · `.medusa`)의 합 · 일감 폴더 밖에서 큰 것 열 줄(로그 · 캐시 · 시험 DB 등 — 이름과 크기만).\n2. **치운다 — 이 차례로, 여유가 20GB 를 넘으면 멈춘다**:\n   가. 끝난 일감 폴더 안의 다시 만들 수 있는 것(`node_modules` · `.next` · `.medusa`)만. "끝난" = 그 가지의 PR 이 머지됐거나 닫혔고, 허브 claims 가 done 이고, 폴더에 커밋 안 된 것 · 진행 중인 rebase/merge 가 없다.\n   나. 그 "끝난" 폴더 자체를 네 도구의 길(`git worktree remove` · 지우기 전에 되살리기 줄을 적음 · 승인 대본은 `--keep-approved` 로 담은 뒤)로. 48시간 규칙은 **PR 이 머지됐거나 닫힌 것에 한해** 2시간으로 줄여도 된다 — 줄이면 도구와 시험 · 문서를 같이 고쳐 PR 로(자동 청소가 내일부터 스스로 하게).\n3. 🔴 **건드리지 않는 것**: 지금 도는 허브의 폴더(claims 가 started) · PR 이 열려 있는 가지의 폴더 · 커밋이나 push 안 된 것이 있는 폴더 · `hub-*` 상주 폴더 · 상시 설계심과 Kyu 가 켠 것 · Postgres(DB 지우기 · 설정 — 크기만 적는다) · 다른 사람의 프로세스 · iCloud Archive · 일감 폴더 밖의 어떤 것도(크기만 적고 Kyu 에게 넘긴다). 확인 못 하면 남긴다. `rm -rf` 를 폴더 통째로 쓰지 않는다(도구의 길로만).\n4. 끝에 다시 잰다: 여유 GB 앞 → 뒤 · 지운 폴더 수 · 남긴 수와 까닭 세 줄 · 일감 폴더 밖에서 Kyu 가 정할 큰 것.\n5. relay 는 공개다 — 리포트에 진짜 주소 · 이름 · 비밀번호를 적지 않는다(폴더는 일감 ID 로).\n'+ME,'- 손님에게 달라지는 것 없음. Kyu: `ds … on` 과 허브가 디스크 때문에 멈추지 않는다.','Air 의 끝난 일감 폴더(지우기) · 규칙을 고치면 `scripts/worktree-sweep.mjs` · 그 시험 · `docs/worktree-sweep.md`','M2-1219-HM · 디스크 여유 N → N GB · 지운 폴더 N(되살리기 줄 N) · 남긴 N · 규칙 고침(relay #<번호>/안 함) · Kyu 가 정할 큰 것 N',['도는 허브나 열린 PR 의 폴더를 지움','push 안 된 커밋을 잃음','Postgres 나 Kyu 가 켠 것을 건드림'])
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'Air 디스크 비우기 M2-1219-HM','작업끝난 폴더 치우는 일감은 너가 자동으로 처리해줘')
hand([(r'^- M2: .*$','- M2: **HL(relay #439 ds on 모양 리뷰)** → HM(Air 디스크 비우기 · Kyu 12:23)'),(r'다음 ID: .*$','다음 ID: M0-1219-HG · M1-1219-HU · M2-1219-HN · M3-1219-CV · R0-1219-KA')])
open('ledger/handoff-20261228.md','a').write("""
## 12-28 12:30 KST
- 🔴 **Kyu 12:23 "작업끝난 폴더 치우는 일감은 너가 자동으로 처리해줘"** = 끝난 일감 폴더 치우기는 오케 위임 안(앞으로도 묻지 않고 낸다). → M2-1219-HM(HL 뒤 · 먼저 재기 → 다시 만들 수 있는 것 → 끝난 폴더 · 머지되거나 닫힌 PR 에 한해 48시간 → 2시간 · 일감 폴더 밖과 Postgres 는 크기만).
""")
x=open('ledger/open-requirements.md').read()
k='| 07:56 "메뉴에서 my account 가 맨 밑에'
row='| 12:23 "작업끝난 폴더 치우는 일감은 너가 자동으로 처리해줘"(Air 디스크 0.2GB) | M2 | handoff 12:30 | M2-1219-HM 발부 | — (도구) |\n'
assert k in x
open('ledger/open-requirements.md','w').write(x.replace(k,row+k,1))

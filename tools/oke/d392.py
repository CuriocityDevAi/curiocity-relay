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
G='c7bbfd1915d3fda91561267cdb016815f12cae08'
GN7='\n- 🔴 바탕 = `origin/OKE-1226-G-next`('+G[:8]+' · 운영 G1 · G2 가 들어 있다). **PR 의 base 도 그 가지로 연다**(main 이 아니다).'
TM='0. 🔴 **시간 규칙**: 무거운 걷기 시험과 서버 띄우기는 하지 않는다 — 단위 시험만. **20분에 첫 push(되는 만큼) · 45분에 PR 과 리포트.** push 때 저절로 도는 시험이 막으면 그 시험의 이름을 리포트 첫머리에 적는다(`--no-verify` 는 쓰지 않는다).\n'
mk('M3-1219-CM','storeport','상담봇','🔴 **Kyu 12-28 07:27 KST "m3 허브 써도 됨"** · '+ON+'상담봇 켜기 전 남은 것 · 계획서 `docs/plans/careagent-go-live-20261228.md` 일감 **G4**','M0-1219-GY 가 G3(`serve/one.ts` · `serve/stop.ts`)을 한다 — 너는 `serve/ai.ts` 와 그 시험만. `serve.ts` · `serve/brain.ts` 는 건드리지 않는다(꼭 필요하면 멈추고 리포트)','계획서 G4 줄과 "같은 파일" 규칙 · 돈의 한도(계획서와 relay `ledger/handoff-20261228.md` 6절: AI 는 Console 월 $10 · 시험 서버 $3) · G2 코드(`apps/careagent-brain/src/serve/`) · storeport #921 의 M2-1219-GX 리뷰(nit 2 가운데 이 파일에 걸린 것)','상담봇 운영 G4 — 진짜 AI 스위치와 한도 (기본 꺼짐 · 진짜 AI 는 부르지 않는다)','운영에서 진짜 AI 를 켜고 끄는 스위치와, 돈이 한도를 넘지 않게 막는 장치를 만든다. 스위치는 기본 꺼짐이고 켜는 것은 Kyu 만 한다. 이 일감은 **진짜 AI 를 한 번도 부르지 않는다** — 가짜 AI 로만 시험한다.',TM+'1. 계획서 G4 줄 그대로: `serve/ai.ts` — 스위치(기본 꺼짐) · 하루 · 한 달 한도 · 한도를 넘으면 AI 없이 사람에게 넘김.\n2. 시험(가짜 AI 로만): 꺼짐이면 부름 0 · 한도 직전과 직후 · 한도를 넘은 뒤 손님이 갇히지 않고 직원에게 간다 · 열쇠 값이 화면과 로그에 안 나온다.\n3. 🔴 진짜 AI 주소로 나가는 부름이 시험 중 0 인 것을 리포트에 적는다.'+GN7+'\n'+ME,'- 손님에게 달라지는 것 없음(스위치는 꺼져 있고 켜는 것은 Kyu 만).','`apps/careagent-brain/src/serve/ai.ts` 와 그 시험','M3-1219-CM · storeport #<번호> · head · G4 · 진짜 AI 부름 0 · 남은 것 N',['진짜 AI 를 부름(돈)','한도를 넘은 손님이 답 없이 갇힘','열쇠 값이 로그에 나옴'])
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'운영 G4 M3-1219-CM','m3 허브 써도 됨')
hand([(r'다음 ID: .*$','다음 ID: M0-1219-GZ · M1-1219-HL · M2-1219-GZ · M3-1219-CN · R0-1219-JO')])
open('ledger/handoff-20261228.md','a').write('''
## 12-28 07:30 KST · Kyu 돌아옴
- 🔴 **Kyu 07:27 "m3 허브 써도 됨"** → M3 를 쓴다. 첫 일감 M3-1219-CM(운영 G4 · `serve/ai.ts` · 진짜 AI 부름 0).
- Kyu 07:27 "1번"(포털 PR 머지 여부에 대한 답) → test-portal #147 머지를 시도(결과는 아래 절).
- Kyu 가 회원가입 실기 안내를 요청 → 한 단계씩(`ds wing off` 부터).
''')

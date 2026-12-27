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
G='30cdaa19ec6d24a9110d1cff36ad392c84535e00'
GN9='\n- 🔴 바탕 = `origin/OKE-1226-G-next`('+G[:8]+'). **PR 의 base 도 그 가지로 연다**(main 이 아니다).'
mk('M2-1219-GZ','storeport','도구','🔴 **Kyu 12-28 00:15 KST "타이트하게 자동작업"** · 오늘 60분 상한에 걸린 일감 여섯(GH · GN · HE · GU · GY · HK 의 뒤 커밋)의 뿌리 = 네 `m2/M2-1219-GY-report.md` 가 찾은 것: push 때 도는 `apps/careagent-admin/tests/server.test.ts` 가 이 맥의 파일 감시(`fseventsd`)를 기다리다 떨어진다','M1 은 Wing 화면 · M0 · M3 는 `careagent-brain/serve/` · R0 는 commerce-core — `apps/careagent-admin/tests/` 는 지금 아무도 안 만진다','네 리포트 `m2/M2-1219-GY-report.md`("까닭의 증거" = `FSEventStreamStart` 에서 기다림 · 감시 하나 켜는 데 0.16 ~ 78초) · `apps/careagent-admin/tests/server.test.ts`(`vite.listen()`) · `who.test.tsx`(5초 초과 둘) · `.husky/pre-push`','push 를 막는 관리자 화면 시험 고치기 — 시험이 파일 감시를 켜지 않게','오늘 허브 일감 여섯 개가 "코드는 다 짰는데 push 가 안 돼서" 한 시간을 날렸다. 네가 까닭을 찾았다: push 할 때 저절로 도는 관리자 화면 시험이 맥의 파일 감시 기능을 켜려고 기다리는데, 맥이 붐비면 그것만 78초가 걸리고 시험은 5초 안에 끝나야 한다. 시험은 파일 감시가 필요 없으니 켜지 않게 고친다. 이것이 풀려야 다른 허브들이 막히지 않는다.','0. 🔴 **시간 규칙**: **15분에 첫 push · 35분에 PR 과 리포트.** 이 일감도 같은 훅에 걸린다 — 고친 뒤에는 통과해야 한다. 그래도 막히면 `--no-verify` 를 쓰지 말고 무엇이 막는지 리포트에 적고 멈춘다.\n1. `server.test.ts`: 시험에서 띄우는 vite 가 파일 감시를 켜지 않게(예: `server.watch: null` 또는 같은 뜻의 설정 · 2.17.2 가 아니라 이 패키지의 vite 판에서 되는 것을 `node_modules` 로 확인). 시험이 재던 것(서버가 뜨고 답한다)은 그대로 잰다.\n2. `who.test.tsx` 의 5초 초과 둘과 "화면 요소를 못 찾음" 하나: 감시 탓이면 같이 풀린다. 아니면 까닭을 한 줄로 적고, 기다림을 늘리는 것이 맞으면 늘린다(시험이 재는 것을 느슨하게 하지 않는다).\n3. 같은 식으로 감시를 켜는 시험이 다른 패키지에도 있는지 `grep` 으로 찾아 목록만 적는다(고치는 것은 이 패키지만).\n4. 증거: 고치기 전 · 뒤로 그 시험을 세 번씩 돌린 시간.\n5. 🔴 끝나면 네 가지 `M2-1219-GY` 의 가지(head 52687544 · 이 맥에만 있음)에 이 고침을 합치고 push 해 PR 을 연다(base `OKE-1226-G-next`). 그것까지가 이 일감이다.'+GN9+'\n'+ME,'- 손님에게 달라지는 것 없음. 허브들의 push 가 붐비는 맥에서도 막히지 않는다.','`apps/careagent-admin/tests/server.test.ts` · `who.test.tsx`(시험 파일만)','M2-1219-GZ · storeport #<고침 PR> · #<W1 남은 것 PR> · head 둘 · 고치기 전 · 뒤 시간 · 다른 패키지의 같은 시험 N',['시험이 재던 것을 안 재게 됨','제품 코드를 고침'])
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'push 를 막는 시험 고치기 M2-1219-GZ','타이트하게 자동작업')
hand([(r'^- M2: .*$','- M2: **GZ(push 를 막는 careagent-admin 시험이 파일 감시를 켜지 않게 → 그 뒤 GY 가지 push)**'),(r'^- M1: .*$','- M1: **HL(회원 화면 다듬기)**'),(r'다음 ID: .*$','다음 ID: M0-1219-GZ · M1-1219-HM · M2-1219-HA · M3-1219-CN · R0-1219-JQ')])
open('ledger/handoff-20261228.md','a').write('''
## 12-28 08:10 KST
- 🔴🔴 **오늘 60분 상한의 뿌리를 찾음**(M2-1219-GY 리포트): push 때 도는 `apps/careagent-admin/tests/server.test.ts`(vite 를 띄움)가 맥의 `fseventsd` 답을 기다림 — 감시 하나 켜는 데 0.16 ~ 78초 · 시험은 5초 한도. 맥이 붐빌수록 심하다(허브 5 + CI 러너 + 상시 설계심 + 시험 Wing). GW · GY · HK 뒤 커밋이 같은 파일에 막힘. → 고침 M2-1219-GZ(시험이 감시를 안 켜게 → GY 가지 push 까지).
- 착지: M1-1219-HK = storeport #925(W2 · head e2c14bea · 뒤 커밋 f4249e23 과 스샷은 push 막혀 그 맥에만 · 남은 것 6 · 🔴 켜기 전: 빈 장바구니 화면 아래 "배달은 하지 않습니다" 가 남음). 리뷰는 GZ 가 풀린 뒤 M1 이 뒤 커밋을 올리면.
- 착지(반쪽): M2-1219-GY = 코드 2/2 는 그 맥에(head 52687544) · push 0 · 🔴 남는 것: 배달인 채로 주소만 바꾸면 QR 화면이 못 알아봄.
- 🟡 묶음 P #920: heavy-mac-pos-shard (2) 만 도는 중(같은 맥이라 느림).
- 도는 중: M0-1219-GY(G3 · 22:22Z) · M3-1219-CM(G4 · 22:28Z) · R0-1219-JO(22:36Z) → JP · M1-1219-HL(23:02Z).
- 🔧 Kyu 에게 말할 것: 허브 5 + CI 가 한 맥(Air)에서 돌아 push 훅이 막힌다. Mac mini(12-24 도착)로 CI 러너나 허브 일부를 옮기면 풀린다.
''')

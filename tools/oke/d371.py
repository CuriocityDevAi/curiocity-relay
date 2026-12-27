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
mk('M1-1219-HA','curiocity-relay','relay','🔴 **Kyu 12-28 00:36 KST "응 다해봐도 됨."**(relay 비공개 준비 넷을 허브가 빌 때 · 회원 스위치를 시험 Wing 에서 먼저) · 조사 `r0/R0-1219-IU-report.md` 2절 · 5절 1번','없음','`r0/R0-1219-IU-report.md` 2절(줄이는 법 표) · `.github/workflows/sim-charter-check.yml` · `sim-unit.yml` · `build-index.yml` · `ledger-check.yml`','relay 자동 검사가 코드가 바뀔 때만 돌게','relay 를 비공개로 바꾸면 GitHub 자동 검사가 유료가 된다. 지금은 일감 · 상태 기록 커밋마다 검사가 돌아 한 달 약 220달러 어치다(커밋 12,189개 중 코드를 건드린 것은 289개). 코드가 바뀔 때만 돌게 해서 비공개로 바꿔도 돈이 거의 안 들게 한다. **공개 설정은 바꾸지 않는다.**','1. `sim-charter-check` · `sim-unit` 의 main push 는 검사할 코드(`sim/**` · `scripts/**` · `examples/**` · `.github/**` · `package.json` · 잠금 파일)가 바뀐 커밋에서만 돈다. PR 에서는 전과 같이 돈다(머지 규칙이 요구하는 검사 이름이 "기다리는 중" 으로 남아 PR 이 막히지 않는지 확인 — 막히면 건너뛴 실행이 통과로 찍히는 꼴로).\n2. `build-index`: index 를 읽는 곳(tower · 상태판 · 포털 · 러너 · ledger-sync)이 몇 분 안의 새 값을 필요로 하는지 먼저 찾는다. 필요 없으면 한 시간에 한 번 + 손으로 돌리기. 필요하면 그대로 두고 까닭을 적는다(읽는 쪽을 고치는 것은 다음 일감).\n3. 최근 30일에 `build-index` 842번 · `ledger-check` 422번 실패했다. 까닭을 로그 몇 건으로 갈라 적고, 몇 줄로 고쳐지는 것(동시 push 충돌에 다시 해 보기 등)만 고친다.\n4. 고친 뒤 계산으로 한 달 분이 얼마가 되는지 표로(전 39,696분). 실측은 머지 뒤 하루가 지나야 하니 "미검증" 으로 적는다.\n5. 🔴 러너 · launchd · 열쇠 · 저장소 설정은 건드리지 않는다. 검사를 약하게 하거나 빼지 않는다(도는 때만 바꾼다).\n'+ME,'- 자동 검사 횟수가 줄어 비공개 전환의 돈 걱정이 없어진다.','`.github/workflows/sim-charter-check.yml` · `sim-unit.yml` · `build-index.yml` · `ledger-check.yml` 과 그 시험','M1-1219-HA · relay #<번호> · head · 한 달 분 39,696 → N(계산) · PR 검사는 전과 같음',['PR 이 검사 대기로 영영 안 머지됨','코드가 바뀐 커밋인데 검사가 안 돎','index 가 낡아 tower · 러너가 틀린 것을 봄'])
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'relay 검사 횟수 줄이기 M1-1219-HA','응 다해봐도 됨.')
hand([(r'^- M1: .*$','- M1: **GZ(상담봇 남은 일 대사표)** → HA(relay 검사가 코드 바뀔 때만)'),(r'다음 ID: .*$','다음 ID: M0-1219-GI · M1-1219-HB · M2-1219-GO · M3-1219-CM · R0-1219-IX')])
open('ledger/handoff-20261228.md','a').write('''
## 12-28 00:55 KST
- 🟢 Kyu 00:36 "응 다해봐도 됨." = ① 회원 스위치(WING_LOGIN_OPEN)를 메일 발송 없이 **시험 Wing 에서** 먼저 켜 Kyu 가 써 본다 ② relay 비공개 준비 넷을 허브가 빌 때 한다. 비공개로 **바꾸는 것**은 여전히 직전에 Kyu 에게 다시 묻는다.
- 발부: M1-1219-HA(준비 1 = 검사가 코드 바뀔 때만). 준비 2 ~ 4(포털 읽기 · POS · storeport 읽기 · 설치 명령)는 허브가 비면. 회원 스위치는 R0-1219-IW 가 막히는 곳을 알려 준 뒤 `ds wing on` 에 넣는 일감으로(Kyu 실기 안내까지).
- Kyu 가 물은 것: CareAgent 사업 가능성 · MEROS 처럼 POS 까지 이은 경쟁자. 답함: 인니 POS(majoo · ESB · Moka · iSeller)는 WhatsApp 을 붙이는 중 · 채팅 쪽(Cekat · respond.io · SleekFlow)은 주문 · 결제 링크까지 감 · 둘을 한 몸으로 내세운 새 업체도 있음 → "MEROS 만의 것" 은 아니다. 숲속 공개 뒤 수치를 보고 정하자고 함.
''')

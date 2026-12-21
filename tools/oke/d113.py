exec(open('/home/claude/oke/lib.py').read())
import subprocess
K='🔴 **Kyu 12-21 11:23 JST "air 에서 wing 설계심 켜는건 telegram 에서 명령어로 켤수 있도록 해줘. 이미 텔레그램에서 ds on 이라는 명령어가 있는데 윙만 맥북프로에서 켜는건 이상하잖아?"**'
mk('M0-1219-BX','relay','설계심',K,'`ds on`(상시 POS 설계심) 동작 · 열쇠 명령.','`scripts/ds.sh` 의 `cmd_tg` · `scripts/ds-core.mjs` 의 `parseCommand` · `scripts/cmds/commands.txt`(22~27줄 `ds app on/off/status` 는 지금 mbp · air 만) · `scripts/cmds/cmds.sh` · `docs/sim/ds.md`',
'텔레그램에서 `ds wing on` · `ds store on` · `ds care on` 켜고 끄기','상시 설계심은 텔레그램에서 켜는데 다른 앱(Wing · 가게 한 벌 · 상담봇)은 맥북 터미널에서만 켜진다. 맥북이 없어도 폰 텔레그램으로 켜고, 폰 Safari 로 바로 볼 수 있게 한다.',
'1. 텔레그램 글 `ds <앱> on|off|status`(예: `ds wing on` · `ds store on` · `ds care status`)를 해석해 Air 에서 터미널과 **같은 길**(sim-up)로 실행. 허용 목록(allowlist) 검사는 지금처럼.\n2. 켜는 데 몇 분 걸리므로 먼저 "켜는 중" 한 통, 다 뜨면 주소(`https://air-m1.taild09147.ts.net/…`)와 함께 한 통. 실패하면 까닭 한 줄.\n3. 🔴 **`ds <앱> key` 는 텔레그램에서 받지 않는다**(열쇠가 대화 기록에 남는다) — "열쇠는 터미널에서만" 한 줄로 답.\n4. 같은 문을 쓰는 앱이 켜져 있으면(예: `ds on` 켜진 채 `ds wing on`) 지금 터미널처럼 까닭을 말한다.\n5. `commands.txt` 의 `ds app on/off/status` 줄에 telegram 자리 · 도움말(`ds help`) · `docs/sim/ds.md`.\n6. 시험: 해석 · 허용 밖 · key 거절 · 가짜 sim-up 으로 켜고 끄기.\n- 🔴 25분에 push · 30분에 PR.',
'- PR 본문: 텔레그램 대화 예시 셋(켜기 · 상태 · key 거절).','`scripts/ds.sh` · `scripts/ds-core.mjs` · `scripts/cmds/{commands.txt,cmds.sh}` · `docs/sim/ds.md` · 그 시험.','M0-1219-BX · relay #<번호> · head <sha> · 텔레그램 앱 on/off/status · key 거절 · 허용 밖 거절 · CI',
['한 사람이 연달아 `ds wing on` 을 두 번 보낼 때','켜는 도중 `ds wing off`','Air 러너가 이 명령을 실행할 때 허브 정리 대상이 되지 않는지(`hand_over` 의 unset 처럼)','명령 글에 이상한 앱 이름 · 셸 문자(`; rm`)'],
branch='새 가지 `M0-1219-BX` 를 relay main 에서 · PR 하나')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'발부 M0-1219-BX(텔레그램에서 ds wing/store/care on)','air 에서 wing 설계심 켜는건 telegram 에서 명령어로 켤수 있도록 해줘')
f='ledger/plan.json';p=json.load(open(f));p['kyu_todo'].insert(0,{"id":"K-1221-05","title":"텔레그램에서 ds wing on → 폰 Safari 로 Wing 보기","what":"M0-1219-BX 가 만든다(텔레그램에서 다른 앱 켜기). 머지되면 맥북 없이 폰으로 Wing · 상담봇 · 가게 한 벌을 켜고 본다.","how":"머지 뒤 오케가 안내","status":"held","quote":"air 에서 wing 설계심 켜는건 telegram 에서 명령어로 켤수 있도록 해줘"}) if not any(t['id']=='K-1221-05' for t in p['kyu_todo']) else None
open(f,'w').write(json.dumps(p,ensure_ascii=False,indent=2)+'\n')
hand([(r'^- M0: .*$','- M0: BW(#706 리뷰) → **BX(텔레그램에서 ds wing/store/care on · Kyu 11:23 요청)**')])

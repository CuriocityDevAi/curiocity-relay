exec(open('/home/claude/oke/lib.py').read())
import subprocess
ME='- 이미 있는 자기 허브 워크트리를 쓴다 · `VITEST_MAX_FORKS=1 VITEST_MIN_FORKS=1` · 설계심을 켜고 끄지 않는다 · 남의 프로세스는 끄지 않는다 · 진짜 AI · 진짜 WhatsApp 호출 0.\n'
mk('M0-1219-EO','storeport','상담봇','🔴 **Kyu 12-24 22:43 JST "빨리 AI 를 붙여보고싶어"** · #788 의 CI 빨강(`2419e21a`) 마무리','M1-1219-EH(`src/ladder/**`) · R0-1219-GH(`src/brain.ts`) · M2-1219-EP(`src/facts.ts`)','m0/M0-1219-EN-report.md(있으면) · CI 기록: `heavy-mac-cd` 4개 빨강',
'#788 마무리 — CI 빨강 넷','M0-1219-EN 이 한 시간에 닿았다. 남은 것만 이어서 끝낸다. EN 이 이미 다 끝냈으면 확인만 하고 5분 안에 닫는다.',
'0. 먼저 앞 일감이 올리지 못한 커밋이나 고친 파일이 자기 워크트리에 있는지 본다. 있으면 이어서 쓴다.\n1. `shop-answers.test.ts` "일본어도 빈칸만 쓰면 가게의 답이 나간다": 글씨(`lettering`) 물음이 이제 사람에게 간다. 규칙이 **맞게** 보낸 것인지(커스텀은 다른 언어에서 어디로 가나) 정하고, 맞으면 시험의 예를 평범한 물음(보관 · 주차)으로 바꾼다. 틀리면 규칙을 좁힌다.\n2. `handoff.test.ts` "손님 25명" 셋이 60초를 넘김: main(#787 뒤 165초)보다 묶음이 412초로 느려졌다. **일본어 규칙이 글 하나를 얼마나 느리게 하는지** 전후로 잰다. 일본어 글자가 없는 글은 일본어 정규식을 아예 돌리지 않게 하면 다른 언어는 그대로다. 규칙 탓이 아니라 맥북이 붐빈 탓이면 근거를 적고 다시 돌린다.\n3. 앞 리뷰의 두 글자(`%℃`)와 알레르기 넷이 들어갔는지 확인.\n'+ME+'- main 을 합치고 25분에 push. 시험을 끄거나 시간 제한을 늘려 초록으로 만들지 않는다.','- PR 본문 = 네 빨강의 까닭과 고침 · 글 하나 시간 전후.','`src/gates/{in-gate,japanese}.ts` · 그 시험 · `shop-answers.test.ts` 한 곳','M0-1219-EO · storeport #788 · CI 빨강 넷',['일본어 규칙이 모든 언어의 답을 느리게 함','시험을 느슨하게 해서 초록이 됨'])
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'#788 CI 빨강 넷(일본어 글씨 물음 1 · 시간 초과 3) → M0-1219-EO(EN 다음) · #791 안 된다는 말 지키기(e3de9759 · CI 도는 중)','응 진행해줘')
hand([(r'^- M0: .*$','- M0: **EN → EO(#788 CI 빨강 넷)**'),(r'다음 ID: M0-1219-EO','다음 ID: M0-1219-EP')])

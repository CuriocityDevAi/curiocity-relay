exec(open('/home/claude/oke/lib.py').read())
import subprocess
mk('M3-1219-CJ','curiocity-relay','tower','🔴 **Kyu 12-21 23:45 JST "2. 맥북에서도 돌리자. 맥북은 요즘에 메모리 한가해."** · 12-20 19:13 JST 맥북을 무거운 CI 에 다시 씀 · 12-22 00:12 JST "TOWER 에서 맥북 CI 가 모니터링이 되나?"','tower 는 맥북 러너를 GitHub 목록으로 보여 준다(R0-1219-BY). 하지만 맥북 러너가 꺼지면 "꺼짐(정상)" 회색 — 이제 맥북도 상시 CI 이므로 꺼지면 경보여야 한다.','`scripts/watch/ci-runners.mjs` · `gh-truth.mjs` · `ci-watch-render.mjs` · `collect-view.mjs`',
'tower — 맥북 CI 러너도 꺼지면 빨간 경보','Kyu 가 맥북을 다시 CI 에 쓰기로 했다. 지금 tower 는 맥북 러너가 꺼져도 "정상"이라고 회색으로 보여서, 맥북이 잠들거나 러너가 죽어도 아무도 모른다.',
'1. storeport 의 맥북 러너 두 개(무거운 · 가벼운)는 iMac 처럼 "늘 켜져 있어야 함"으로 판정: 꺼지면 빨간 OFF + ci-alerts.\n2. fork 의 맥북 러너는 지금처럼 꺼져 있는 게 정상(회색) — 어느 러너가 상시인지는 `runner-config.json` 같은 설정 한 곳에서 정하게(코드에 이름 박지 않기).\n3. 맥북 러너가 일하는 중이면 그 잡 이름이 맥북 칸에 보이는지 확인.\n- 🔴 공개 리포 — 사람 이름 · 비밀값 금지 · 러너 이름의 사람 이름은 지금처럼 떼고 보여 준다 · 10분에 첫 push · `--no-verify` 금지.',
'- PR 본문에 tower 화면 전/후(맥북 켜짐 · 꺼짐 흉내).','`scripts/watch/ci-runners.mjs` · `gh-truth.mjs` · `ci-watch-render.mjs` · `collect-view.mjs` · 설정 파일 1개 · 그 시험','M3-1219-CJ · relay #<번호> · head <sha> · 맥북 러너 경보 · 시험',['맥북 storeport 가벼운 러너만 꺼졌을 때','fork 맥북 러너가 꺼졌을 때(회색 유지)'])
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'M3-1219-CJ(tower 맥북 러너 경보) 쌓음','TOWER 에서 맥북 CI 가 모니터링이 되나?')
hand([(r'M3-1219-CJ · R0','M3-1219-CK · R0')])

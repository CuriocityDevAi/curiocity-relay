exec(open('/home/claude/oke/lib.py').read())
import subprocess
mk('M0-1219-DC','storeport','CI','🔴 **Kyu 11-19 "CI 건강(잘 도는지·오래 걸리는지 …)도 오케가 상시 감시·조치"** · 12-22 00:58 JST "맥북 프로를 잘 활용해 ci" · M2-1219-CZ 실측: `heavy-mac-pos` 가 맥북 M1 에서 55분 한도에 걸려 110개 중 102개만 돌고 끊김 · iMac 도 50분 33초(여유 4분)','시험이 늘 때마다 한도에 걸려 가짜 빨강이 난다.','`m2/M2-1219-CZ-report.md` · `.github/workflows/ci.yml` heavy-mac-pos · `.github/scripts/route-heavy.sh`',
'heavy-mac-pos 한도 초과 막기','무거운 검사가 55분 한도에 거의 닿아, 느린 맥이 맡으면 시험이 맞아도 빨강이 난다. 리뷰 통과한 PR 이 이것 때문에 한 시간씩 늦어진다.',
'1. 무엇이 오래 걸리는지 파일별 시간 상위 10(최근 성공 실행 로그).\n2. 고침 후보 중 돈 0 · 검사 빼지 않는 것으로: (가) heavy-mac-pos 를 2조각으로 나눠 iMac · 맥북에 동시에 (나) 느린 시험 몇 개만 빠르게 (다) 한도를 늘리기(마지막 수단 · 70분 이하). 권장안 하나를 PR 로, 나머지는 본문에 3줄.\n3. `main-ci-green` 이 요구하는 검사 이름은 그대로.\n- 🔴 검사 빼기 · 클라우드 한도 · 머지 규칙 바꾸지 않음 · 진행 중 실행 취소 0 · 10분에 첫 push · `--no-verify` 금지.',
'- PR 본문에 전/후 예상 시간.','`.github/workflows/ci.yml`(heavy-mac-pos 쪽) · 필요하면 느린 시험 파일 1~3개','M0-1219-DC · storeport #<번호> · head <sha> · heavy-mac-pos 시간 · CI',['나눈 두 조각이 시험을 빠짐없이 다 도는지(파일 수 합)'])
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'머지 #748(로그인 전 흐름 시험 · 실패 원인 = 맥북 M1 에서 55분 한도 초과 · 시험 0 실패) · 발부 M0-1219-DC(heavy-mac-pos 한도 초과 막기)','계속 자동작업을 진행해줘')
hand([(r'^- M0: .*$','- M0: **DC(heavy-mac-pos 55분 한도 초과 막기)**'),(r'^- M2: .*$','- M2: CZ #748 머지 · 비었음'),(r'M0-1219-DC','M0-1219-DD')])

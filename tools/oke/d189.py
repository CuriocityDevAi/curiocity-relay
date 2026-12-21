exec(open('/home/claude/oke/lib.py').read())
import subprocess
mk('M2-1219-CY','curiocity-relay','Wing','🔴 **Kyu 12-21 23:57 JST 폰 실기 1~5 지적**(대화창 구분 · 손잡이 끌기 · 딱딱한 네모 · 흐르는 답 · 작은 V/X) · 12-22 00:01 B 카드+A 말풍선 선택 · 품질 일(오케 판단)','Kyu 가 아침에 폰으로 볼 1~9 를 먼저 기계로 걸어 본다.','`ledger/handoff-20261221.md` 끝 "Kyu 아침 폰 실기 안내" 1~9',
'Kyu 아침 실기 1~9 미리 걸어 보기 (Playwright · 폰 크기)','Kyu 가 폰으로 확인하기 전에 같은 순서를 기계로 걸어서, 깨진 곳이 있으면 먼저 알고 고칠 수 있게 한다.',
'1. Air 설계심 Wing(`ds wing` 과 같은 main 빌드 · 이미 켜져 있으면 그대로 · 없으면 로컬 main 빌드로) 을 iPhone 크기 Playwright 로 열어 안내 1~9 를 순서대로: 스샷 + 정상/비정상 한 줄씩.\n2. 끌어내리기(5)는 터치 끌기로 · 뒤 화면 스크롤 위치가 그대로인지 숫자로.\n3. 흐르는 답(6)은 0.2초 간격 스샷 3장.\n4. 깨진 곳은 고치지 말고 리포트 첫머리에 · 스샷은 relay `reports/m2/M2-1219-CY/` 에(가게 사진 · 로고가 나오면 그 스샷은 올리지 말고 "가게 자료 화면"이라고만).\n- 🔴 Air 의 실제 Postgres · 방화벽 · 권한 바꾸지 않음 · 진짜 LLM · WhatsApp 0 · 30분 안에.',
'- 리포트에 1~9 표(정상/비정상 · 스샷 파일명).','relay `reports/m2/M2-1219-CY/` 스샷 · 리포트만 (storeport 코드 수정 0)','M2-1219-CY · 실기 1~9 미리 걷기 · 정상 n / 비정상 n',['폰 크기(390×844)인지'])
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'발부 M2-1219-CY(Kyu 아침 실기 1~9 Playwright 미리 걷기)','계속 자동작업을 진행해줘')
hand([(r'^- M2: .*$','- M2: **CY(아침 실기 1~9 미리 걷기)**'),(r'M2-1219-CY','M2-1219-CZ')])

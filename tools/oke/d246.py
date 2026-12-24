exec(open('/home/claude/oke/lib.py').read())
import subprocess
rv('R0-1219-FN','storeport','상담봇',774,'M1-1219-DQ','cdaf316be48a8a76026262e9ff0b2fbeb999eecf','M1-1219-DM','🔴 **Kyu 12-24 22:48 JST "가게 자료를 내가 더 줘야해?"** · 12-25 00:29 "아침까지" · storeport PR **#774** 재판정(blocker 1 고침 확인)','"한국어 · 일본어로 적은 금액이 경고 없이 승인됨 · 평범한 말에 헛경고가 늘어남"','지식 화면','#774 재리뷰 — 고친 줄만','통과하면 지식이 남는 일감(F1)을 시작한다. 10분이면 끝낸다.','1. `2a3c0c18` 뒤 바뀐 줄만. 리뷰(m0/M0-1219-DX-report.md)의 5문장 + 새 금액 문장 10개.\n2. "만"이 든 평범한 말 10개("만들어요" · "하나만" 등)에 헛경고가 없는지.\n3. 올리기 직전 head 를 다시 확인한다.\n- 🔴 `VITEST_MAX_FORKS=2 VITEST_MIN_FORKS=1` · 남의 프로세스는 끄지 않는다.\n'+RT,'상담봇.')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'#774 고침 올라옴(cdaf316b · CI 초록) → 재리뷰 R0-1219-FN · storeport main CI 초록','오늘 작업 계속 진행해줘. 아침까지.')
hand([(r'^- R0: .*$','- R0: **FM(느린 시험) → FN(#774 재리뷰)**'),(r'· R0-1219-FN$','· R0-1219-FO')])

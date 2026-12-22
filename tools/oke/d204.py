exec(open('/home/claude/oke/lib.py').read())
import subprocess
rv('R0-1219-EQ','curiocity-relay','설계심',410,'M2-1219-DD','46954a903fb32c37d7cd0d1d83ebfd906800aa9e','M2-1219-DC','🔴 **Kyu 12-21 23:57 JST "how big is the size?" 에 답 못 함** · relay PR **#410** 재판정 (R0-1219-EP blocker 1 고침 확인)','"크기 넣기 실패 시 설계심이 통째로 안 뜸(R0-1219-EP blocker)"','설계심 boot.json','#410 재리뷰 — blocker 고친 줄만','고친 줄이 맞으면 머지하고 Kyu 가 폰에서 크기 답을 본다.','1. R0-1219-EP 에 적은 줄대로 고쳐졌는지 · 실패해도 부트가 계속되는지.\n2. 고친 줄 밖은 다시 보지 않는다 · sim-unit 한 번 빨강(말풍선 동시 저장 시험)은 이 PR 과 무관한지만 확인.\n'+RT,'설계심.')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'M2-1219-DD 착지(#410 blocker 고침) → R0-1219-EQ 재리뷰','A안으로 하자')
hand([(r'^- R0: .*$','- R0: **EQ(relay #410 재리뷰)**'),(r'R0-1219-EQ','R0-1219-ER')])

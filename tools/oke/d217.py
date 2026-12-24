exec(open('/home/claude/oke/lib.py').read())
import subprocess
rv('R0-1219-EV','storeport','Wing',759,'M1-1219-DC','968133be154337ce6234a7512a782dc54f1f855d','M1-1219-DB','🔴 **Kyu 12-24 16:17 JST "기존 wing화면에 영향을 주지 않는 두번째 레이어"** · storeport PR **#759** 재판정 (R0-1219-EU blocker 1 고침 확인)','"두 줄 넘는 질문 뒤 ✕ 로 닫으면 뒤 화면이 당겨짐(R0-1219-EU blocker)"','Wing ask','#759 재리뷰 — blocker 고친 줄만','고친 줄이 맞으면 머지하고 Kyu 가 폰과 노트북에서 본다.','1. R0-1219-EU 에 적은 줄대로 고쳐졌는지 · 두 줄 · 네 줄 질문 → ✕ · 되돌리기 위치 불변 시험(좌표 누름)이 초록인지.\n2. 고친 줄 밖은 다시 보지 않는다.\n'+RT,'Wing.')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'M1-1219-DC 착지(#759 여러 줄 닫힘 고침) → R0-1219-EV 재리뷰','진행')
hand([(r'^- R0: .*$','- R0: **EV(#759 재리뷰)**'),(r'R0-1219-EV','R0-1219-EW')])

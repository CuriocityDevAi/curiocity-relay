exec(open('/home/claude/oke/lib.py').read())
import subprocess
rv('R0-1219-EK','storeport','CI',749,'M0-1219-DC','01d206ca283ce749fdf09cf24f2df3e22f4a88d1','M0-1219-DC','🔴 **Kyu 11-19 "CI 건강 … 오케가 상시 감시·조치"** · 12-22 00:58 "맥북 프로를 잘 활용해 ci" · heavy-mac-pos 55분 한도 초과(M2-1219-CZ) · storeport PR **#749** 첫 판정','"main-ci-green 이 요구하는 heavy-mac-pos 이름이 사라져 모든 머지가 막힘 · 두 조각 파일 수 합이 전체보다 적음 · 조각 하나 실패해도 초록 · 맥북이 꺼져 있으면 두 조각이 iMac 에 줄 서서 오히려 느려짐 · 클라우드로 새어 나감"','CI 워크플로','#749 heavy-mac-pos 2조각 리뷰','잘못되면 모든 PR 머지가 막히거나 시험이 빠진 채 초록이 된다.','1. ruleset 이 요구하는 검사 이름 목록(PR 본문 또는 `gh api` 로)과 새 워크플로 이름 대조.\n'+RT,'CI.')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'발부 R0-1219-EK(#749 리뷰) · 조각 1 대기(맥북 꺼짐 → iMac 한 줄)','계속 자동작업을 진행해줘')
hand([(r'^- R0: .*$','- R0: **EK(#749 heavy 2조각 리뷰)**'),(r'R0-1219-EK','R0-1219-EL')])

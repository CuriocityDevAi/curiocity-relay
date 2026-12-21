exec(open('/home/claude/oke/lib.py').read())
import subprocess
rv('R0-1219-DU','storeport','상담봇',724,'M0-1219-CG','b9aaa031','M0-1219-CG · M0-1219-CH',AI+' · CareAgent 설계 일감 L6-2(흐름 그림 화면) · storeport PR **#724** **첫 판정**','"설정과 다른 길을 그림 · 칸을 눌러도 설정으로 안 감 · 폰 폭 깨짐"','`apps/careagent-admin/**` 흐름 그림 화면','#724 L6-2 리뷰','매니저가 볼 화면이다.','1. 설계서 "흐름 그림"(103줄~)과 스샷 대조.\n'+RT,'CareAgent 관리자.')
rv('M3-1219-CC','storeport','상담봇',723,'M2-1219-CG','9e27dc09','M2-1219-CG · M2-1219-CH',AI+' · CareAgent 설계 일감 Q2-1(품질 화면) · storeport PR **#723** **첫 판정**','"기록 없을 때 0 으로 보임 · 시험해 보기 글이 섞임 · 폰 폭 깨짐"','admin `src/pages/quality/**`','#723 Q2-1 리뷰','매니저가 봇 품질을 보는 화면이다.','1. 설계서 "품질 화면"(552줄~)과 스샷 대조.\n'+RT,'CareAgent 관리자.')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'머지 #721(Wing 반응 2) · 발부 R0-1219-DU(#724 L6-2) · M3-1219-CC(#723 Q2-1)','계속 작업 진행해줘.')
hand([(r'^- R0: .*$','- R0: DT #721 APPROVE → 머지 · **DU(#724 L6-2)**'),(r'^- M3: .*$','- M3: **CC(#723 Q2-1 리뷰)**'),(r'\*\*#722\(main 빨강 · 자전거 가게 시계\)\*\*','**#722(main 빨강 · 자전거 가게 시계)** · **#721(Wing 반응 2)**'),(r'M3-1219-CC · R0-1219-DU','M3-1219-CD · R0-1219-DV')])

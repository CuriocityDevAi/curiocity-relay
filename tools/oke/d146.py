exec(open('/home/claude/oke/lib.py').read())
import subprocess
K='🔴 **Kyu 12-21 21:10 JST "air 디스크는 왜 다 차있지? 이상하네? 바로 확인해보고 필요없는거 정리부터 하자."** (= 정리 승인 · 범위는 아래)'
mk('M3-1219-CB','relay','설계심',K,'Air 디스크 빈 자리 913MB(M0-1219-CG 리포트 · push 중 197MB) · 시험 DB 공유 메모리 32칸 중 27 참(주인 없는 옛 시험 Postgres) · R0-1219-DO 진단.','`m0/M0-1219-CG-report.md` "무엇에 막혔고" · `r0/R0-1219-DO-report.md` 결론 2',
'🔴 Air 디스크 · 시험 DB 정리(최우선)','Air 디스크가 거의 차서 허브가 다 만든 커밋 3개를 못 올리고 있고, 설계심 켜기도 실패할 수 있다. 무엇이 차지했는지 보고 필요 없는 것을 치운다.',
'1. **먼저 재기**: `df -h /` · 큰 폴더 상위 20(`du -xh` · 홈 · /tmp · /private/var/folders · Library/Caches · ~/.hub-runner · 워크트리 폴더들 · 설계심 상시 폴더 · node_modules · .next · pnpm store · Docker · 로그) · 공유 메모리 `ipcs -m` · 떠 있는 postgres 프로세스와 그 데이터 폴더.\n2. **치워도 되는 것(Kyu 승인 범위)**: ① 주인 없는 시험용 Postgres(시험이 만든 임시 데이터 폴더 · 지금 어떤 시험도 안 쓰는 것) — 프로세스 멈추고 그 임시 폴더 지우기 · 공유 메모리 반환 확인 ② 다시 만들 수 있는 것: 빌드 캐시(.next/cache · turbo 캐시 · vitest/playwright 임시) · `pnpm store prune` · 오래된 /tmp 시험 폴더 · 회전된 큰 로그(최근 7일은 남김).\n3. 🔴 **지우지 않는 것**: 허브 워크트리 안의 코드 · **push 안 된 커밋이 있는 워크트리/가지 전부**(특히 M0-1219-CG 4ff6a5f8 · M1-1219-CH 6c23fb5e · M2-1219-CG 4bc1585c) · 설계심 상시 서버 데이터 · 채널 저장소 · 실제 가게 데이터 · 열쇠 · ~/.hub-runner 의 상태 파일 · 지금 도는 설계심(Kyu 가 쓰는 중일 수 있음). 애매하면 지우지 말고 목록에만.\n4. 끝에 다시 재기: 디스크 빈 자리 전/후 · 공유 메모리 칸 전/후.\n5. 그다음 같은 맥에서 남은 세 커밋을 push 할 수 있는지 한 번만 시험(`git push` 는 하지 말고 pre-push 의 시험 DB 띄우기만 · 예: careagent-brain 의 시험 하나).\n- 🔴 25분 안에 리포트 · 지운 것 목록(경로 · 크기)은 리포트에 · 비밀값 · 가게 자료 경로는 적지 않음.',
'- 리포트 첫 줄: 디스크 전→후 · 공유 메모리 전→후 · 지운 GB.','Air 파일 정리만(코드 · PR 없음).','M3-1219-CB · Air 정리 · 디스크 <전>→<후> · 공유 메모리 <전>→<후> · 지운 <n>GB',
['허브가 지금 쓰는 임시 DB 를 지우지 않는지(R0 가 #722 리뷰 중)','지운 뒤 설계심 ds wing on 이 되는지는 Kyu 가 확인'],
branch='가지 없음 · 정리만 · relay 리포트')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'발부 M3-1219-CB(Air 디스크 · 시험 DB 정리 · Kyu 21:10 승인)','air 디스크는 왜 다 차있지? 이상하네? 바로 확인해보고 필요없는거 정리부터 하자.')
hand([(r'^- M3: .*$','- M3: **CB(🔴 Air 디스크 · 시험 DB 정리 · Kyu 승인)**'),(r'M3-1219-CB · R0','M3-1219-CC · R0')])

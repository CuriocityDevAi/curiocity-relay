exec(open('/home/claude/oke/lib.py').read())
import subprocess
def up(i,old,sha,title,branch_old):
    mk(i,'storeport','상담봇','🔴 Air 정리 끝(M3-1219-CB · 디스크 15GB · 시험 DB 자리 27칸) · `'+old+'` 의 커밋 `'+sha+'` 이 이 맥에만 있음','지난 일감은 다 끝났고 push 만 막혔었다.','`queue/'+old[:2].lower()+'/'+old+'.md` · `'+old[:2].lower()+'/'+old+'-report.md`',
       title+' — 남은 커밋 올리기','정리로 push 를 막던 두 가지가 풀렸다. 다 만든 일을 올려 리뷰받게 한다.',
       '1. 이 맥의 `'+branch_old+'` 워크트리에서 커밋 `'+sha+'` 를 origin/main 위로 얹고(충돌이면 main 쪽 동작을 살리고 3줄) push · PR(지난 리포트의 "PR 본문에 쓸 것").\n- 🔴 10분에 push · `--no-verify` 금지.','- 지난 일감의 PR 본문 그대로.','지난 일감과 같은 파일.','%s · storeport #<번호> · head <sha> · CI'%i,['main 이 앞서 충돌할 때'],branch='가지 `'+branch_old+'` · PR 하나')
up('M0-1219-CH','M0-1219-CG','4ff6a5f8','L6-2 흐름 그림 화면','M0-1219-CG')
up('M2-1219-CH','M2-1219-CG','4bc1585c','Q2-1 품질 화면','M2-1219-CG')
up('M1-1219-CJ','M1-1219-CH','6c23fb5e','C2-1 서명 링크','M1-1219-CH')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'Air 정리 끝(15GB) · 발부 M0-1219-CH · M2-1219-CH · 큐 M1-1219-CJ(남은 커밋 올리기)','air 디스크는 왜 다 차있지? … 필요없는거 정리부터 하자.')
hand([(r'^- M0: .*$','- M0: **CH(L6-2 커밋 4ff6a5f8 올리기)**'),(r'^- M2: .*$','- M2: **CH(Q2-1 커밋 4bc1585c 올리기)**'),(r'^- M3: .*$','- M3: CB Air 정리 끝(빈 자리 0.49→15GB · 공유 메모리 30→5칸 · 17.3GB) → 쉼'),(r'M0-1219-CH · M1-1219-CJ · M2-1219-CH','M0-1219-CI · M1-1219-CK · M2-1219-CI')])

exec(open('/home/claude/oke/lib.py').read())
import subprocess
rv('M3-1219-CD','storeport','상담봇',725,'M1-1219-CI','8421481d','M1-1219-CI','🔴 **Kyu 12-21 21:23 JST "오타가 나서 안녕허세요 … 이정도의 말을 못알아듣는 수준이면 안되거든."** · R098 · storeport PR **#725** **첫 판정**','"잠긴 말(환불 · 알레르기 · 큰 주문 · 사람 부르기)의 오타가 봇 답으로 샘 · 짧은 말이 엉뚱한 질문으로 잡힘 · 한국어 손님에게 영어 안내"','`easy-answers.ts` · `answer.ts` · `web-chat/words.ts`','#725 오타 알아듣기 리뷰','Kyu 가 폰에서 직접 겪은 문제다. 잠긴 것이 새면 안 된다.','1. 오타 표 30개를 직접 돌리고, 잠긴 말 오타 10개를 새로 만들어 본다.\n2. "네" · "ㅇㅇ" · "?" 같은 짧은 말.\n'+RT,'CareAgent 답.')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'머지 #723(Q2-1 품질 화면) · #724(L6-2 흐름 그림 화면) · 발부 M3-1219-CD(#725 리뷰)','계속 작업 진행해줘.')
hand([(r'^- M3: .*$','- M3: CC #723 APPROVE → 머지 · **CD(#725 오타 리뷰)**'),(r'^- R0: .*$','- R0: DU #724 APPROVE → 머지 · 쉼'),(r'\*\*#721\(Wing 반응 2\)\*\*','**#721(Wing 반응 2)** · **#723(Q2-1)** · **#724(L6-2)**'),(r'M3-1219-CD · R0','M3-1219-CE · R0')])

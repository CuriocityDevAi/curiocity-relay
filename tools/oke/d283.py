exec(open('/home/claude/oke/lib.py').read())
import subprocess
ME='- 되도록 이미 있는 자기 허브 워크트리를 쓴다 · 🔴 Air 부하가 높다: 시험은 한 번에 하나만(`VITEST_MAX_FORKS=1 VITEST_MIN_FORKS=1`) · 관련 시험만 · 설계심을 켜고 끄지 않는다 · 남의 프로세스는 끄지 않는다 · 진짜 AI · 진짜 WhatsApp 호출 0.\n'
rv('M1-1219-EL','storeport','상담봇',790,'M2-1219-EQ','fca8e3318f11d81047d87443b4f20fae42e401a4','M2-1219-EO','🔴 **Kyu "현재 상담봇이 상당히 제한적으로 답변 …"** · storeport PR **#790** 재판정(M1-1219-EI 의 blocker 1) · **머지되면 바로 Kyu 가 진짜 AI 로 잰다**','"틀린 답을 답함으로 셈 · 결과 파일에 비밀값이 실림"','상담봇 관리자 시험 화면','#790 재리뷰 — 바뀐 줄만','M2 가 고친 줄만 본다. M2 가 리포트를 마무리하는 중이라 head 가 바뀌었으면 새 head 로 본다. 20분이면 끝낸다.','1. `7c5b2a32` 뒤 바뀐 줄만(main 합친 것 빼고).\n2. 네 나쁜 답 32개 다시 · "다 나갔다" 꼴 새로 10개.\n3. 결과 파일에 막힌 글과 까닭이 실리는지 · 열쇠나 비밀값이 안 실리는지.\n4. 네가 적은 Kyu 순서 11단계가 바뀐 화면과 그대로 맞는지 한 번 따라가며(가짜 AI) 고칠 말이 있으면 리포트에 새 표로.\n'+ME+RT,'상담봇.')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'#788 일본어 들어오는 문 머지 · #790 고침(fca8e331 · CI 초록) → 재리뷰 M1-1219-EL · #793 G5 앞 대화 6줄 PR 올림(R0-1219-GJ) · M0-1219-EP 도는 중','응 진행해줘')
hand([(r'^- M1: .*$','- M1: **EL(#790 재리뷰)** → #793 리뷰 예정'),(r'M1-1219-EL','M1-1219-EM')])

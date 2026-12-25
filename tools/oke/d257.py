exec(open('/home/claude/oke/lib.py').read())
import subprocess
ME='- 🔴 Kyu 가 이 맥의 Wing 설계심을 쓰는 중일 수 있다. 끄거나 다시 켜지 않는다 · `VITEST_MAX_FORKS=1 VITEST_MIN_FORKS=1` · 남의 프로세스는 끄지 않는다 · 진짜 AI · 진짜 WhatsApp 호출 0.\n'
rv('M0-1219-EF','storeport','상담봇',772,'M2-1219-EG','281100c02f8decc55679d340f901c45de17e894c','M2-1219-DP','🔴 **Kyu 12-24 22:43 JST "빨리 AI 를 붙여보고싶어"** · storeport PR **#772** 마지막 판정(한국어 조각내기를 싼 AI 길에서 뺌)','"이 PR 때문에 main 보다 틀린 값이 더 나감 · 아는 상품 질문이 사람에게 감"','brain 답 계단','#772 마지막 재리뷰 — 줄인 규칙','일곱 번째다. 규칙을 줄였으므로 "한국어 조각내기가 정말 빠졌는지"와 "main 보다 나빠지는 글이 있는지"만 본다. main 에도 있는 구멍과 싼 AI 비율이 떨어진 것은 blocker 가 아니다.','1. `11dc58a9` 뒤 바뀐 줄만. 한국어가 조각으로 나뉘어 아는 말이 되는 길이 코드에 남았는지.\n2. 앞 리뷰들의 글 묶음 시험이 다 들어 있는지 · 고치기 전 코드에서 빨강인지.\n3. 새 글 15개(한국어 8 · 인니어 4 · 영어 3)로 main 과 견준다.\n4. 올리기 직전 head 를 다시 확인한다(M2 가 이어서 #782 를 고치는 중).\n'+ME+RT,'상담봇.')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'relay #421 답 파일 잇기 APPROVE → 머지(관리자와 Wing 을 껐다 켜야 적용) · #772 줄인 규칙(281100c0) → 마지막 재리뷰 M0-1219-EF','응 진행해줘')
hand([(r'^- M0: .*$','- M0: **EF(#772 마지막 재리뷰)**'),(r'다음 ID: M0-1219-EF','다음 ID: M0-1219-EG')])

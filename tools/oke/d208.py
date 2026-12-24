exec(open('/home/claude/oke/lib.py').read())
import subprocess
mk('M2-1219-DF','storeport','Wing','🔴 **Kyu 12-24 10:57 JST "wing 에서 수정할게 있어 1. 언어: 기본을 영어로 바꿔줘 (인니어가 아니라)"**','⚠️ 기존: 기본 언어 = 인니어(`/id`). 바뀜: 처음 들어오는 손님 · 주소에 언어가 없을 때 = 영어. 손님이 고른 언어 · 주소에 `/id` `/ko` `/ja` 가 있으면 그대로. 대화창(상담봇) 첫 인사 · 안내 문구도 같은 기본을 따름.','`apps/wing` 언어 설정(기본 locale · 미들웨어 · 언어 고르기) · 상담봇 웹 대화의 기본 언어 · 설계심 안내 주소',
'Wing 기본 언어를 영어로','손님이 처음 Wing 에 들어오면 지금은 인니어로 뜬다. Kyu 가 기본을 영어로 바꾸라고 했다.',
'1. 기본 locale = en · 루트 `/` 와 언어 없는 주소는 `/en` 으로.\n2. 이미 고른 언어(쿠키 등)와 `/id` 주소는 그대로 동작.\n3. 상담봇 웹 대화가 화면 언어를 받는지 · 받지 않으면 기본만 en 으로.\n4. 시험: `/` → `/en` · `/id` 유지 · 언어 고르기 뒤 유지 · 기존 Wing 시험 초록.\n5. relay 안 Kyu 안내 문서의 설계심 주소 `/id` → `/en` 은 리포트에 줄만 적는다(relay 는 오케가 고침).\n- 🔴 대화창 모양(`chat-smoke` · 말풍선)은 건드리지 않는다 — 곧 Kyu 디자인 다음 일감이 같은 파일을 쓴다 · 10분에 첫 push · 20분에 PR.',
'- PR 본문 = 바뀐 동작 표(주소 → 뜨는 언어).','Wing 언어 설정 · 미들웨어 · 그 시험 (대화창 컴포넌트 제외)','M2-1219-DF · storeport #<번호> · Wing 기본 언어 영어',['iPhone Safari 언어가 한국어일 때도 처음엔 영어인지(브라우저 언어 따라가기가 있으면 리포트)'])
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'relay #412 ds 이름 머지(R0 APPROVE) · Kyu 10:57 Wing 기본 언어 영어 → M2-1219-DF · 상담봇 살아나는 창 · 고정 팝업은 오케 시안 먼저','wing 에서 수정할게 있어')
hand([(r'^- M2: .*$','- M2: **DF(Wing 기본 언어 영어)**'),(r'M2-1219-DF','M2-1219-DG')])

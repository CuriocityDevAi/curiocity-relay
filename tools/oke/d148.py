exec(open('/home/claude/oke/lib.py').read())
import subprocess
K='🔴 **Kyu 12-21 21:23 JST (폰 실기) "오타가 나서 안녕허세요 라고 하니까, The shop will check and reply to you in this chat 이라고 나왔어. 즉, 정확하게 안녕하세요만 인식을 한거야. 이정도의 말을 못알아듣는 수준이면 안되거든. 즉 수준을 높여야겠어..."**'
mk('M1-1219-CI','storeport','상담봇',K+' · 같은 화면: 한국어로 물었는데 넘김 안내 "I can\'t answer this one here." · "The shop is checking. The reply will come here." 가 영어','#708 한국어 쉬운 질문 · 손님 언어 인사(머지됨). 진짜 AI 가 켜지면 알아듣기는 AI 가 한다 — 이번은 가짜 AI · 규칙 단계.','`packages/careagent-contracts/src/easy-answers.ts` · `apps/careagent-brain/src/answer.ts` · `apps/careagent-brain/src/web-chat/words.ts`',
'오타 · 비슷한 말 알아듣기 + 넘김 안내를 손님 언어로','Kyu 가 Wing 에서 "안녕허세여" 한 글자 오타에 사람에게 넘어갔다. 이 정도 말은 알아들어야 한다. 그리고 한국어 손님에게 영어 안내가 나오면 안 된다.',
'1. 규칙 단계 알아듣기를 너그럽게: 한글 자모 단위 비슷함(편집 거리) · 띄어쓰기 · 어미 변형(요/여/용 · 세요/세여) · 흔한 오타. 인사 · 영업시간 · 위치 · 값 · 메뉴 · 픽업에 적용. 한 · 영 · 인니 각각.\n2. 🔴 너그럽게 하다 잠긴 것(환불 · 알레르기 · 큰 주문 · 사람 부르기)이 봇 답으로 새지 않게 — 잠긴 것 판정은 지금보다 느슨해지면 안 됨.\n3. 넘김 안내 · "가게가 확인 중" 줄 · 손님 화면 글을 손님이 쓴 언어로(한 · 영 · 인니 · 설정에 없으면 영어).\n4. 시험: 오타 30개 표(맞게 답 / 잠긴 것은 그대로 사람).\n- 🔴 push 가 Air 시험 DB 자리 때문에 막히면(M3-1219-CB 정리 중) 커밋은 남기고 리포트로 끝 · 10분에 첫 push · `--no-verify` 금지.',
'- PR 본문 확인 항목: 폰 Wing 묻기 칸에 "안녕허세여" · "영업시간 알려주세여" → 한국어로 답.','위 세 파일과 그 시험.','M1-1219-CI · storeport #<번호> · head <sha> · 오타 30개 표 · 잠긴 것 그대로 · 안내 손님 언어 · CI',
['"환불해주세여" 같은 잠긴 말의 오타가 봇 답으로 가지 않는지','짧은 말("네", "ㅇㅇ")이 엉뚱한 쉬운 질문으로 잡히지 않는지'],
branch='새 가지 `M1-1219-CI` 를 storeport main 에서 · PR 하나')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'발부 M1-1219-CI(오타 알아듣기 · 넘김 안내 손님 언어)','이정도의 말을 못알아듣는 수준이면 안되거든. 즉 수준을 높여야겠어')
hand([(r'^- M1: .*$','- M1: CH C2-1(Air 에만 · 정리 뒤 push) · **CI(오타 알아듣기 · 안내 손님 언어 · Kyu 21:23)**'),(r'M1-1219-CI · M2','M1-1219-CJ · M2')])
import json
L=open('ledger/reqs.jsonl').read().splitlines();b=json.loads(L[-1])
for i,t,q in [("R098","CareAgent 오타 · 비슷한 말 알아듣기(안녕허세여)","오타가 나서 안녕허세요 라고 하니까 … 이정도의 말을 못알아듣는 수준이면 안되거든. 즉 수준을 높여야겠어"),("R099","Wing 채팅 입력창 — 하나의 박스(ChatGPT · Claude 수준 자연스러움)","Ask a follow-up 이라고 되어있는 부분인데, 네모난 박스가 어색하게 쳐져있어 … 좌측 ASK 와 우측 화살표까지 모두 포함하는 박스여야하지 않았을까? 디자인적으로 너가 제안해줘."),("R100","Wing 머리줄 — MENU 없애고 언어 드롭다운(ID/EN/KR/JP) · cart 도 누르기 쉽게","좌측 상단의 MENU 를 없에고,그 자리에 언어를 넣자. 근데, ID/EN/KR/JP 까지 되었으면해 … 드롭다운 … 근처만 눌러도 눌리고 눌렸다는 느낌이 … 우측상단의 cart 도 마찬가지.")]:
  r=dict(b);r.update({"id":i,"cat":"Wing","title":t,"asked_at":"2026-12-21T19:23:00+07:00","last_asked_at":"2026-12-21T19:23:00+07:00","source":"chat 12-21 21:23 JST","priority":"P0","prompt_ids":["M1-1219-CI"] if i=="R098" else [],"text_versions":[{"at":"2026-12-21T19:23:00+07:00","text":q}]})
  L.append(json.dumps(r,ensure_ascii=False))
open('ledger/reqs.jsonl','w').write('\n'.join(L)+'\n')

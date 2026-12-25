exec(open('/home/claude/oke/lib.py').read())
import subprocess
ME='- 🔴 Kyu 가 이 맥의 설계심(Wing 이나 상담봇 관리자)을 쓰는 중이다. 끄거나 다시 켜지 않는다 · 디스크 여유가 4GB 안쪽이다: 새 워크트리 대신 있는 것을 쓰고 끝나면 자기 것만 치운다 · `VITEST_MAX_FORKS=1 VITEST_MIN_FORKS=1` · 남의 프로세스는 끄지 않는다 · 진짜 AI · 진짜 WhatsApp 호출 0.\n'
mk('M2-1219-EK','storeport','상담봇','🔴 **Kyu 12-22 18:09 JST "이렇게 답답한걸 원하지않아"** · #782 재리뷰 CHANGES(R0-1219-FZ · blocker 1 = 쉼표 한 글자) · CI `heavy-mac-cd` 빨강(a9d2dd7e)','M0-1219-EI(#785 · 직원 답) 와 파일이 다름','PR #782 와 그 리뷰 · r0/R0-1219-FZ-report.md',
'#782 마지막 고침 — 쉼표 하나 · 인사는 첫인사에만 · CI','쉼표가 든 평범한 질문이 맞는 답을 두고도 사람에게 간다. 한 글자를 빼면 풀린다.',
'1. PR #782 가지(`M2-1219-EE`)에 이어서 `[,&+]` → `[&+]`. 리뷰의 묶음(질문 앞에 "처음 사 보는데, ")을 시험에.\n2. "Halo!" 는 손님이 인사했을 때만(리뷰의 한 줄). 답마다 붙지 않는지 세 번 묻는 시험.\n3. CI `heavy-mac-cd` 가 이 head 에서 왜 빨강인지 기록에서 찾는다. 이 PR 탓이면 고치고, 붐빈 탓이면 어느 시험인지 적는다.\n4. main 을 합치고 샘 숫자를 한 번만 다시.\n'+ME+'- `--no-verify` 금지 · 30분에 push · 더 넓히지 않는다.','- PR 본문의 표.','`src/ladder/text.ts` · 그 시험','M2-1219-EK · storeport #782 · 쉼표 · 인사 · CI',['쉼표를 빼서 새로 새는 글'])
rv('R0-1219-GA','storeport','상담봇',785,'M0-1219-EI','dd4ba20360abb4646bb1f7fd89c472369f2dc0ed','M0-1219-EI','🔴 **Kyu 12-24 23:02 JST "그것을 wing 의 상담봇이 다시 전달해주는 방식"** · storeport PR **#785** 첫 판정(R0-1219-FW 가 남긴 틈 셋)','"같은 답이 두 번 뜸 · 답이 조용히 사라짐 · 직원이 갔다고 잘못 앎 · 평소 답이 느려짐"','brain 직원 답','#785 직원 답 남은 틈 리뷰','틈을 찾은 허브가 고침을 확인한다. DB 가 안 끊기는 평소 길이 전과 같은지가 먼저다.','1. 평소 길(끊김 없음)이 전과 같은지.\n2. FW 의 끊기는 순간 표를 다시 돌려 두 번 0 · 사라짐 0 · 잘못 앎 0.\n3. 새 표나 칸이 있으면 올리기와 되돌리기.\n4. 올리기 직전 head 를 다시 확인한다(M0 이 마무리 중일 수 있음).\n'+ME+RT,'상담봇.')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'🔴 #784 머지(지식 F1 ~ F4 끝) → Kyu 가 진짜 답을 적을 수 있음(순서 알림) · #782 쉼표 하나 + CI → M2-1219-EK · #785 직원 답 남은 틈 → R0-1219-GA','가게 자료를 내가 더 줘야해?')
hand([(r'^- M1: .*$','- M1: 비어 있음'),(r'^- M2: .*$','- M2: **EJ(Air 디스크 세기만) → EK(#782 쉼표 · CI)**'),(r'^- R0: .*$','- R0: **GA(#785 리뷰)**'),(r'· M2-1219-EK ·','· M2-1219-EL ·'),(r'· R0-1219-GA$','· R0-1219-GB')])
f='ledger/handoff-20261225.md';s=open(f).read()
s=s.rstrip('\n')+'\n- 13:09 KST: #784 머지 = 지식 F1 ~ F4 끝. Kyu 에게 적는 순서를 알림(`ds off` → `ds care on` → 지식 → 맨 위 Toko Kue Zuvelo 확인 → 저장 · 승인 → `ds care off` → `ds wing on`). 순서 정본 = r0/R0-1219-FY-report.md. Air 디스크 여유 3.6GB → M2-1219-EJ 가 세는 중(지우기는 Kyu 답 뒤).\n'
open(f,'w').write(s)

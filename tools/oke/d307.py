exec(open('/home/claude/oke/lib.py').read())
import subprocess
q='queue/m0/M0-1219-FA.md'; t=open(q).read()
a='''0. **같이 볼 작은 PR**: storeport **#810**(가지 `OKE-1226-A-hook` · head 9b4ad267 · 오케가 만듦) — 올리기 전 훅이 두뇌의 고친 시험만 돌게. 5분: 고친 시험이 깨지면 막히는지 · 다른 패키지는 전과 같은지. 판정은 #810 에 따로 올리고 리포트 첫 줄 아래에 `#810 APPROVE` 또는 `#810 CHANGES` 로 적는다.
'''
i=t.index('1. 공식 문서로'); t=t[:i]+a+t[i:]; open(q,'w').write(t)
mk('M2-1219-FG','storeport','상담봇','🔴 **Kyu 12-25 22:19 KST "상담봇이 더 똑똑해지는 방향으로 진행이 되어야해"** · 말투(M2-1219-EY · FC)가 60분에 두 번 걸려 **아직 GitHub 에 없다**','M0-1219-FB(C4 · brain.ts)','queue/m2/M2-1219-EY.md · queue/m2/M2-1219-FC.md · 이 맥의 로컬 가지 `M2-1219-EY`','말투 올리기 — 새로 짜지 말고 올리기만','이 맥에만 있는 일을 GitHub 에 올린다. 올리기 전 시험이 20분 넘게 걸리던 것을 #810 이 줄였다.','1. 로컬 가지 `M2-1219-EY`(커밋 안 된 것 포함)에 main 을 합친다. #810 의 `.husky/pre-push` 가 들어왔는지 본다. 아직이면 `origin/OKE-1226-A-hook` 을 합친다.\n2. push 하고 PR 을 연다. 덜 끝난 요구가 있으면 PR 본문에 적고 그대로 올린다.\n3. 관련 시험만 돌린다. main 과의 충돌이 크면 풀지 말고 가지만 올린다 — 오케가 합친다.\n- 진짜 AI 호출 0 · 설계심과 남의 프로세스는 건드리지 않는다. 20분에 끝낸다.','- PR 본문 = 실제 답 20개 전후(네 말).','M2-1219-EY 가 고친 파일','M2-1219-FG · storeport #<번호> · head · 말투 올림 · push 에 걸린 분',['값이나 품절 말이 바뀜','AI 라고 밝히는 말이 사라짐'],branch='가지 `M2-1219-EY` 에 이어서 · PR 하나')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'올리기 전 훅이 20분 넘게 걸려 일감이 60분에 걸림 → 두뇌는 고친 시험만(#810 · 전체는 CI) → 리뷰는 M0-1219-FA 에 같이 · 말투 올리기 M2-1219-FG','밤낮가리지않고 진행하길 원하고, 내가 명시적으로 그만하자 라고 하기까지 진행해줘.')
hand([(r'M2-1219-FG · M3','M2-1219-FH · M3'),(r'→ 🔴 FE\(#808 C2 리뷰\)','→ 🔴 FE(#808 C2 리뷰) → FG(말투 올리기)')])

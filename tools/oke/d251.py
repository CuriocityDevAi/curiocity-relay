exec(open('/home/claude/oke/lib.py').read())
import subprocess
mk('M0-1219-EC','storeport','상담봇','🔴 **Kyu 12-25 09:15 KST "응 진행해줘"** · 12-24 23:02 "그것을 wing 의 상담봇이 다시 전달해주는 방식" · 계획서 W4(W1 = #770 머지됨)','M1-1219-DS(`answers-file.ts` · `serve-admin.ts` · 준비된 질문 단추) · M2-1219-ED(`src/ladder/**`)와 겹치면 그 줄은 두고 리포트에 · #778 위에 쌓는다','`docs/plans/staff-whatsapp-relay-20261225.md` W4(165줄) · m0/M0-1219-EB-report.md',
'W4 — 손님에게 못 띄운 답을 직원에게 알리기','손님이 상담창을 X 로 닫았거나 답이 실패하면 직원은 답이 갔다고 믿는다. 못 간 것을 직원에게 알려 다른 길로 연락하게 한다.',
'1. 계획서 W4 줄: 실패로 끝난 물음 · X 로 닫은 대화. Wing 이 닫힘을 상담봇에 알리는 약속 한 줄을 더한다.\n2. "보냈어요" 는 실패했을 때만 직원에게 보낸다(오케 권장안 · Kyu 답 전이라 한 곳에서 바꿀 수 있게).\n3. 최소화 · 탭 숨김 · 새로고침은 닫힘이 아니다. 닫힘 알림이 실패해도 Wing 화면은 전과 같이 닫힌다.\n4. 가짜 직원 폰으로 e2e(390 · 1280).\n- 🔴 **Kyu 가 지금 이 맥에서 Wing 을 켜고 진짜 AI 를 써 보는 중일 수 있다.** 메모리를 아낀다: `VITEST_MAX_FORKS=1 VITEST_MIN_FORKS=1` · e2e 는 한 번 · 켜져 있는 설계심을 건드리지 않는다.\n- 진짜 AI · 진짜 WhatsApp 호출 0 · `--no-verify` 금지 · 10분에 첫 push · 50분에 PR.','- PR 본문 = 닫힘 꼴마다 직원이 받는 글 표.','`src/handoff/**` · 상담 약속의 닫힘 한 줄 · Wing ask 의 닫기 · 그 시험','M0-1219-EC · storeport #<번호> · W4 못 간 답 알리기',['최소화나 새로고침을 닫힘으로 봄','닫힌 뒤 답이 다른 손님에게 감'])
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'#778 W3 답장으로 맞추기 CI 초록 → 리뷰 R0-1219-FR 대기 · W4 못 간 답 알리기 M0-1219-EC · Kyu 가 Air 의 Wing 을 해 보는 중일 수 있어 허브 시험은 가볍게','응 진행해줘')
hand([(r'^- M0: .*$','- M0: **EC(W4 못 간 답 알리기)**'),(r'다음 ID: M0-1219-EC','다음 ID: M0-1219-ED')])

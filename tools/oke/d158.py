exec(open('/home/claude/oke/lib.py').read())
import subprocess
mk('M0-1219-CK','storeport','CI','🔴 **Kyu 11-19 "CI 건강(잘 도는지·오래 걸리는지·막히면 GitHub 클라우드로 넘기기)도 오케가 상시 감시·조치"** · 12-21 22:56 JST storeport 대기 13~15개 · 그중 `ci-summary` main 다수 · 진행 1개뿐','CI 줄이 왜 이렇게 밀리는지 원인부터.','`.github/workflows/` 전부 · `gh run list -R CuriocityDevAi/storeport --limit 60`',
'CI 줄 밀림 진단(+작은 고침)','PR 4개가 리뷰는 통과했는데 자동 검사 줄에서 30~50분씩 기다린다. Kyu 실기가 그만큼 늦어진다.',
'1. 지난 3시간 실행 목록으로: 어떤 일이 어느 실행기에서 몇 분 · 같은 커밋에 같은 일이 여러 번 도는지(`ci-summary` main 이 머지마다 몇 번 뜨는지) · 오래된 실행이 새 커밋 뒤에도 안 취소되는지.\n2. 원인이 워크플로 설정 한두 줄(중복 트리거 · concurrency 취소 · 가벼운 일을 클라우드 실행기로)이면 PR 로 고친다. 무거운 검사 자체를 빼거나 머지 규칙(ruleset)을 바꾸는 것은 하지 않고 리포트에 제안만.\n- 실행 중인 남의 실행을 취소하지 않는다 · 10분에 첫 push · `--no-verify` 금지.',
'- PR 본문에 전/후 예상 대기 시간 표.','`.github/workflows/*` 중 원인 파일만','M0-1219-CK · storeport #<번호 또는 없음> · CI 줄 원인 · 고침/제안',['같은 커밋에 실행이 몇 번 뜨는지 실제 목록으로'])
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'발부 M0-1219-CK(CI 줄 밀림 진단)','계속 작업 진행해줘')
hand([(r'^- M0: .*$','- M0: CJ #715 CHANGES → **CK(CI 줄 밀림 진단)**'),(r'M0-1219-CK · M1-1219-CM','M0-1219-CL · M1-1219-CM')])

exec(open('/home/claude/oke/lib.py').read())
import subprocess
mk('M3-1219-CI','storeport','CI','🔴 **Kyu 12-21 23:45 JST "1. 승인"** (= M0-1219-CK 제안 1 "상담봇 시험을 관련 PR 에서만") · CI 줄 30~50분 밀림','가장 큰 원인: 상담봇 시험(careagent-contracts · careagent-brain)이 모든 PR 에서 8~14분.','`m0/M0-1219-CK-report.md` 제안 1 · `.github/workflows/` · 머지 규칙 `main-ci-green`',
'CI — 상담봇 시험은 상담봇 관련 PR 에서만','상담봇을 안 건드린 PR(Wing 화면 등)이 상담봇 시험 때문에 줄에서 기다린다. Kyu 가 빼도 된다고 승인했다.',
'1. careagent-contracts · careagent-brain 시험은 그 둘 또는 그것들이 쓰는 공용 패키지 · CI 파일 자체가 바뀐 PR 에서만 돈다. main push 에서는 지금처럼 늘 돈다.\n2. 🔴 `main-ci-green` 이 요구하는 검사 이름은 건너뛸 때도 **성공으로 보고**돼야 한다(워크플로 paths 필터로 통째로 안 뜨게 하면 머지가 영영 막힘 — job 안에서 건너뛰기).\n3. 무거운 검사 · 머지 규칙은 바꾸지 않는다.\n- 실행 중인 남의 실행 취소 0 · 10분에 첫 push · `--no-verify` 금지.',
'- PR 본문에 전/후: 상담봇 안 건드린 PR 한 번에 걸리는 분.','`.github/workflows/ci.yml`(또는 상담봇 시험이 있는 워크플로) · changes-filter 설정 · 그 시험 (`.github/scripts/route-heavy.sh` 는 #731 몫 · 건드리지 않음)','M3-1219-CI · storeport #<번호> · head <sha> · 상담봇 시험 거르기 · CI',['상담봇만 바꾼 PR · Wing 만 바꾼 PR · 공용 패키지 바꾼 PR 세 경우에 무엇이 도는지','건너뛴 PR 이 main-ci-green 에 막히지 않는지'])
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'Kyu 승인 ① 상담봇 시험 관련 PR 에서만 → M3-1219-CI · ② 맥북 가벼운 실행기 다시 켜기(Kyu 맥북 명령 1줄)','1. 승인')
hand([(r'^- M3: .*$','- M3: CH #731 APPROVE → **CI(상담봇 시험 거르기 · Kyu 승인)**'),(r'M3-1219-CI · R0','M3-1219-CJ · R0')])

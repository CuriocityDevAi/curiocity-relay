exec(open('/home/claude/oke/lib.py').read())
import subprocess
mk('M2-1219-CZ','storeport','로그인','🔴 **Kyu 12-21 15:08 JST "와츠앱같은 체널을 통해서 들어온 주문의 경우, 전화번호를 로그인 아이디로 쓰는 … (이 부분은 아주 중요해서 확인하는거야)"** · 로그인 전 흐름 시험 storeport PR #748(R0-1219-EJ APPROVE)','#748 의 `heavy-mac-pos` 가 실패(12-22 08:2x JST). 그 사이 L7 · L10 · L12 가 main 에 들어왔다.','PR #748 CI 실패 로그(heavy-mac-pos)',
'#748 CI 실패 원인 · 고침','로그인 전체를 걷는 시험이 리뷰는 통과했는데 무거운 검사에서 빨강이 났다. 시험 쪽 문제인지, 새로 들어온 L7 · L10 · L12 와 어긋난 것인지 가린다.',
'1. 실패 로그에서 어떤 시험이 · 왜 깨졌는지.\n2. origin/main merge(force 금지) 후 다시 돌려 봄.\n3. 시험 파일 쪽 문제면 시험만 고침 · **제품 코드가 틀린 것으로 보이면 고치지 말고 리포트 첫머리에**(공개 relay 에는 약점 자세한 설명 금지 · PR 참조).\n- `--no-verify` 금지 · 새 PR 금지 · 기존 가지 `M2-1219-CW`.',
'- PR 본문에 원인 한 줄.','#748 시험 파일만','M2-1219-CZ · #748 · head <sha> · 원인 · CI',['다른 시험 파일과 DB 를 같이 쓰는지(순서 의존)'])
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'#748 heavy-mac-pos 실패 → M2-1219-CZ 원인','계속 자동작업을 진행해줘')
hand([(r'^- M2: .*$','- M2: **CZ(#748 CI 실패 원인)**'),(r'M2-1219-CZ','M2-1219-DA')])

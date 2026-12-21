exec(open('/home/claude/oke/lib.py').read())
import subprocess
LG='🔴 **Kyu 12-21 15:08 JST "와츠앱같은 체널을 통해서 들어온 주문의 경우, 전화번호를 로그인 아이디로 쓰는 … (이 부분은 아주 중요해서 확인하는거야)"** · 15:11 "번호는 확인된 것만 계정에 잇기"'
for i,pr,br,nm in [('M0-1219-DA',746,'M0-1219-CW','L12 번호 로그인 화면'),('M1-1219-CX',747,'M1-1219-CW','L10 번호 확인 화면')]:
    mk(i,'storeport','Wing',LG+f' · {nm} storeport PR #{pr}(APPROVE · CI 초록)',f'#744(L7) 머지로 #{pr} 가 main 과 부딪힘.',f'PR #{pr}',
    f'#{pr} main 합치기',f'{nm}이 리뷰 · CI 를 다 통과했는데 L7 이 먼저 들어가면서 main 과 어긋났다.',
    f'1. 가지 `{br}` 에 origin/main merge · 부딪히면 main 쪽을 살리고 이 PR 내용만 얹는다.\n2. 시험 · `pnpm check:pr` 초록 → push(force 금지).\n- `--no-verify` 금지 · 새 PR 금지.',
    '- PR 본문에 부딪힌 파일.',f'#{pr} 가 건드린 파일만',f'{i} · #{pr} · head <sha> · main 합침 · CI',['합친 뒤 화면 다시 열기'])
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'머지 #744(L7) · #746 · #747 충돌 → M0-1219-DA · M1-1219-CX(main 합침) · M0-CZ: 맥북 02:50 JST 부터 꺼짐/잠듦 → 맥북 무거운 실행기 놂','계속 자동작업을 진행해줘')
hand([(r'^- M0: .*$','- M0: CZ 맥북 꺼짐 확인 → **DA(#746 main 합침)**'),(r'^- M1: .*$','- M1: **CX(#747 main 합침)**'),(r'M0-1219-DA · M1-1219-CX','M0-1219-DB · M1-1219-CY')])

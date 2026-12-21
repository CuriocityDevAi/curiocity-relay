exec(open('/home/claude/oke/lib.py').read())
import subprocess
mk('M3-1219-BZ','storeport','Wing','🔴 **Kyu 12-21 15:08 JST "조작감 … 이건 꼭 고쳐야 하거든."** · R096 · 진단 M0-1219-CC 결론 5 · 큰 이미지','Wing 반응 1(#720 · 빈 틀 · 눌림)은 리뷰 중.','`m0/M0-1219-CC-report.md` 결론 표 5 · 큰 이미지 줄 · 2절 Medusa 호출',
'Wing 반응 2 — 담기 · 상품 열기 서버 호출 · 사진 줄이기','담기는 서버에서만 약 200ms 를 Medusa 를 줄줄이 부르며 쓴다. 사진(#717)이 들어갔으니 사진 줄이기도 켠다.',
'1. 담기 · 상품 열기: 겹치는 Medusa 읽기 합치기 · 순서 필요 없는 것은 동시에.\n2. `images.unoptimized: true` → 사진 줄이기 켜기(설계심 앞단 경로에서 사진 깨지지 않게).\n3. 고친 뒤 한 번 재기(전/후).\n- 🔴 #720 이 아직 머지 전 — 같은 파일을 건드리면 #720 가지 위에 쌓지 말고 main 에서 겹치지 않는 파일만 · 겹치면 리포트로 끝.\n- 🔴 10분에 첫 push · 20분에 PR.',
'- PR 본문 확인 항목: 담기 전/후 ms · 사진 크기 전/후.','Wing 담기 · 상품 열기 서버 동작 파일 · `next.config` 이미지 설정 · 그 시험. (#720 의 목록 · 장바구니 화면 파일 제외)','M3-1219-BZ · storeport #<번호> · head <sha> · 담기 전/후 · 사진 크기 · CI',
['사진 줄이기 서버가 Air 에서 느리지 않은지'],branch='새 가지 `M3-1219-BZ` 를 storeport main 에서 · PR 하나')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'발부 M3-1219-BZ(Wing 반응 2)','이건 꼭 고쳐야 하거든.')
hand([(r'^- M3: .*$','- M3: BY #720 착지 → **BZ(Wing 반응 2 · 서버 호출 · 사진 줄이기)**'),(r'M3-1219-BZ · R0','M3-1219-CA · R0')])

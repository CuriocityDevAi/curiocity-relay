exec(open('/home/claude/oke/lib.py').read())
import subprocess
rv('R0-1219-EL','storeport','Wing',753,'M2-1219-DA','7992c74af360d0185c5f1a061ed8b97d0cd5dd99','M2-1219-DA','🔴 **Kyu 12-22 18:04 JST "상담봇이 보여지는 방식이 아직도 눈에 띄게 기존 wing의 화면과 구분되어 보이지 않아 … 회색 진한 연기 같게 배경 … 원래 배경도 살짝 보이는 고급감"** · 18:07 **"A안으로 하자"** · storeport PR **#753** 첫 판정','"대화창이 여전히 페이지와 구분 안 됨 · 흐림 없는 브라우저에서 뒤 글자가 비쳐 지저분 · 흰 글씨 대비 4.5 미만 · postcss 고침이 다른 Wing 화면 CSS 를 깨뜨림 · 날값 색(hex/rgba) 직접 사용"','Wing 대화창 CSS · tokens.css · postcss.config.js','#753 Wing 대화창 스모크 글래스 리뷰','Kyu 가 폰에서 처음 보는 화면이다. 구분 안 되거나 글씨가 안 읽히면 다시 고쳐야 한다.','1. iPhone 크기(390x844) 상품 화면에서 대화창 열기 · 접힌 줄 · 사람 연결 상자 스샷(Chrome · playwright WebKit 각각).\n2. 흰 글씨 · 옅은 글씨 대비 숫자 재확인(뒤가 흰색 · 상품 사진일 때).\n3. 빌드 CSS 에 `-webkit-backdrop-filter` 가 남는지 · postcss 고침이 다른 화면 CSS 를 바꾸지 않는지(빌드 CSS 비교).\n4. 색이 tokens.css 이름으로만 쓰였는지.\n'+RT,'Wing.')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'M2-1219-DA 착지(#753 스모크 글래스 · CI 초록 · Safari 흐림 미검증) → 발부 R0-1219-EL(#753 리뷰)','A안으로 하자')
hand([(r'^- R0: .*$','- R0: **EL(#753 스모크 글래스 리뷰)**'),(r'R0-1219-EL','R0-1219-EM')])

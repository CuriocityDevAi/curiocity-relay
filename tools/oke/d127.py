exec(open('/home/claude/oke/lib.py').read())
import subprocess
K='🔴 **Kyu 12-21 15:08 JST (폰 실기 · 일본에서 Air 설계심 Wing 접속) "조작감이 많이 떨어져. 반응이 느리고, 부드럽지 않은데, 그 이유는 무엇이지? … 개발기여서 그런건지, 아니면 인도네시아에 있어서 그런건지 … 이건 꼭 고쳐야 하거든."**'
mk('M0-1219-CC','storeport','Wing',K,'Wing 은 설계심에서 `next build` + standalone(NODE_ENV=production)으로 돈다(relay `sim/apps/wing/boot.json`). 개발 모드가 아니다.','relay `sim/apps/wing/boot.json` · `apps/wing/**` · `apps/wing/src/app/[countryCode]/(main)/**`',
'Wing 조작감 느림 — 진단만(고치지 않음)','Kyu 가 폰에서 Wing 이 느리고 덜 부드럽다고 했다. 원인이 거리(일본↔자카르타 Air) · Air 성능 · 서버가 매번 Medusa 에 묻는 구조 · 화면 코드(애니메이션 · 큰 이미지) 중 무엇인지 숫자로 가린다.',
'1. Air 안(127.0.0.1)과 Tailscale 주소 두 곳에서 같은 길을 잰다: 첫 화면 · 상품 누름 · 담기 · 장바구니 · 메뉴 열기. 각 단계 TTFB · 첫 그림 · 상호작용 가능 시각 · 서버 응답 수.\n2. 페이지 이동마다 Medusa API 를 몇 번 부르는지 · 캐시(no-store 여부) · 서버 컴포넌트가 막는 곳.\n3. 화면 쪽: 메뉴 · 담기 애니메이션 프레임(긴 작업 50ms+) · 이미지 크기 · JS 묶음 크기.\n4. 설계심이 화면에 끼워 넣는 것(말풍선 bridge 등)이 /id 직접 열기에도 붙는지.\n5. 결론 표: 원인 · 기여도(대략 ms) · 실서버(자카르타 손님 · 클라우드)에서도 남는지 · 고칠 방법 · 크기.\n- 🔴 **코드 고치지 않는다**(진단 PR 없음 · relay 리포트만). 진짜 결제 · AI 0.\n- 🔴 상시 설계심은 Kyu 가 지금 쓰는 중 — 끄거나 재시작하지 않는다. 재는 것은 읽기만.',
'- 리포트에 결론 표 + "Kyu 가 실서버에서 느낄 속도" 한 줄.','읽기 · 재기만. 파일 수정 없음.','M0-1219-CC · Wing 느림 진단 · 원인 1위 <무엇> · 실서버에서도 남는 것 <n>개',
['Kyu 폰은 일본 · Air 는 자카르타 — 거리만으로 한 번 왕복 ~100ms 가능','Tailscale 이 직접 연결인지 중계(DERP)인지'],
branch='가지 없음 · 진단만 · relay 리포트')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'발부(큐) M0-1219-CC(Wing 조작감 느림 진단)','조작감이 많이 떨어져. 반응이 느리고, 부드럽지 않은데, 그 이유는 무엇이지?')
hand([(r'^- M0: .*$','- M0: CB #713(L6-1) 착지 → **CC(Wing 조작감 느림 진단 · Kyu 15:08)**'),(r'M0-1219-CC · M1','M0-1219-CD · M1')])

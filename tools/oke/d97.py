exec(open('/home/claude/oke/lib.py').read())
import subprocess
mk('M3-1219-BK','relay','설계심',DB+'**6**','`sim/core/**` · one-shop 의 설정 값(relay #399 · M1 이 고치는 중) · storeport.',
'relay `docs/plans/sim-pos-wing-one-db-plan-20261220.md` 의 6 줄 · `sim/apps/one-shop/**` · `r0/R0-1219-CR-report.md`(직접 잰 POS 판매 → 재고)',
'한 DB 6 — 연동 다섯 가지 걷기 시험과 Kyu 안내','POS 와 Wing 이 한 DB 로 이어진 것을 사람이 아니라 시험이 매번 확인하게 하고, Kyu 가 `ds store on` 으로 무엇을 보면 되는지 쉬운 안내를 쓴다.',
'1. 계획서 6 줄의 다섯 가지(상품 · 사진 · 가격 · 재고 · 가게 이름 등 · 계획서 그대로)를 `sim/apps/one-shop/e2e/walks.json` 걷기로. 되는 것은 초록, 제품이 안 되는 것은 "아직 안 됨" 으로 적고 초록으로 꾸미지 않는다(예: Wing 상품 화면에 남은 수 안 보임).\n2. `docs/plans/store-guide.md`: Kyu 가 처음 보는 사람 기준으로 — 켜기 · 다섯 칸이 무엇인지 · POS 에서 팔고 Wing 에서 보기 · 은행 칸 · 끄기 · "이름을 바꿀 때 번역도 바꾼다".\n3. 걷기를 실제로 돌린 로그.',
'- PR 본문: 다섯 가지 표(초록 / 아직 안 됨).','`sim/apps/one-shop/e2e/**` · `docs/plans/store-guide.md`.','M3-1219-BK · relay #<번호> · head <sha> · 걷기 N/5 초록 · 아직 안 됨 N · 안내 · CI',
['일부러 Wing 쪽 값을 바꿔 걷기가 빨강이 되는지','다른 허브의 스택이 같은 포트에 있으면 기다리거나 다른 포트로(남의 것을 끄지 않는다)'],
branch='새 가지 `M3-1219-BK` 를 relay main 에서 · PR 하나')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'발부 M3-1219-BK(한 DB 6 걷기 + Kyu 안내)','계획서대로, DB 맞추도록 하자구.')
hand([(r'^- M3: 비어 있음 / ','- M3: **BK(한 DB 6 걷기 + Kyu 안내)** / '),(r'M3-1219-BK · R0','M3-1219-BL · R0')])

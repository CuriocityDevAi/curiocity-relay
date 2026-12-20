exec(open('/home/claude/oke/lib.py').read())
PL='relay main `docs/plans/sim-pos-wing-one-db-plan-20261220.md` 의 일감 표와 범용 5항 표 · relay `m1/M1-1219-BB-report.md`(묶음 리뷰 · "일감 2 · 4a 를 막나") · '
mk('M1-1219-BE','relay','설계심',DB+'**2**(묶음 relay #387 머지됨 778a2d4)','`sim/core/shell/**` · `sim/core/fakes/**`(R0-1219-BX)은 읽기만. 네 S2 가 `sim-up.mjs` 를 고쳤으면 그 가지 위에서 시작한다.',PL+'`scripts/sim-up.mjs`',
'한 DB 2 — 미리 구워야 하는 화면과 묶음 앱도 명령 하나로 켜기','POS 는 화면을 미리 구워야 켜지는데 지금 켜는 명령은 그런 앱을 거절한다. 이것이 되어야 POS 와 Wing 을 한 화면에 켤 수 있다.',
'1. 켜기 전에 설정(`build_sources`)대로 화면을 굽는다. 이미 같은 커밋으로 구워 둔 것이 있으면 다시 굽지 않는다.\n2. `sim-up.mjs:54 · 57 · 218` 이 자기 설정만 읽는다 → `loadAdapter` 로 바꿔 묶인 앱의 것도 본다. 칸마다 200 인지 확인.\n3. 통과 기준(표 그대로): 구운 화면이 있는 견본 앱이 켜지고 꺼짐 · 남은 프로세스 0.\n4. 굽는 동안 "굽는 중 · 몇 분" 을 보인다. 실패하면 까닭과 기록 자리를 말하고 남김없이 치운다.',
'- PR 본문: 확인 항목 · 선택 3줄.','`scripts/sim-up.mjs` · `sim/core/boot/__tests__/sim-up.test.mjs` · `.github/workflows/sim-unit-floor.txt`.','M1-1219-BE · relay #<번호> · head <sha> · 구운 앱 켜짐 · 묶음 켜짐 · 남은 프로세스 0 · charter 36 · CI',
['Wing · 상담봇이 전과 같은 빠르기로 켜지는지(초로 적기)','굽는 도중 끄기 · 두 번 켜기 · 메모리 모자람에서 남는 것 0','디스크가 쌓이지 않게 옛 구운 것을 지우는지 — 지금 쓰는 것은 안 지우는지'])
mk('R0-1219-BX','relay','설계심',DB+'**5**(묶음 relay #387 머지됨 778a2d4)','`scripts/sim-up.mjs`(M1-1219-BE) · `sim/core/shell/**` 은 읽기만.',PL+'`sim/core/fakes/pay.mjs` · `sim/apps/wing/**` 의 fake_pay 설정',
'한 DB 5 — 가짜 은행이 POS 와 Wing 의 QR 을 둘 다 보기','한 화면에 POS 와 Wing 을 놓으면 QR 이 양쪽에서 나온다. 지금 가짜 은행 칸은 한 곳의 청구서만 본다. 둘 다 보이고 어느 쪽 것인지 알 수 있어야 한다.',
'1. 설정에 청구서 출처를 여러 개 적을 수 있게 한다(`fake_pay` 틀). 하나만 적은 지금 설정은 그대로 된다.\n2. 은행 칸에 출처의 이름(설정이 적는 글자) · 금액 · 남은 시간.\n3. 통과 기준(표 그대로): 견본 청구서 두 곳이 은행 칸에 뜨고 [돈 냈어요] 한 번에 알림 1번.',
'- PR 본문: 확인 항목 · 선택 3줄.','`sim/core/fakes/pay.mjs` · `sim/core/fakes/__tests__/pay.test.mjs` · `specs/sim/manifest.schema.json` 의 `fake_pay` 틀 · `.github/workflows/sim-unit-floor.txt`.','R0-1219-BX · relay #<번호> · head <sha> · 두 곳 뜸 · 한 번 누르면 알림 1번 · 하나짜리 설정 그대로 · charter 36 · CI',
['두 곳의 청구서 번호나 금액이 같을 때 엉뚱한 쪽에 돈이 안 들어가는지','한 곳의 서버가 죽어도 다른 쪽은 되는지','[돈 냈어요] 를 빠르게 두 번 눌러도 알림 1번인지','만료된 청구서에 돈을 내면 어떻게 되는지'])
T="2026-12-20T23:41:00+07:00"
plan(T,None,'머지 relay #387(한 DB 1 묶음) · 발부 M1-1219-BE(한 DB 2) · R0-1219-BX(한 DB 5)','계획서대로, DB 맞추도록 하자구.')
hand([(r'^- M1: \*\*BC.*$','- M1: **BC(S2 · 16:35Z 시작)** → BD(로그인 표 구멍 한 줄 · S2 머지 전에) → BE(한 DB 2)'),
(r'^- R0: \*\*BW\(#679 리뷰\)\*\*','- R0: **BW(#679 리뷰)** → BX(한 DB 5 가짜 은행 여러 곳)\n- 한 DB: 1 머지됨(relay #387 · 778a2d4) · 2 · 5 뒤 → **4a**(묶으면 Wing 의 boot.json 이 안 돌아 화면 서버 8387 과 `wing-p8386.json` 을 4a 가 직접 만들어야 함 · 가게 서버는 8386)\n- storeport'),
(r'M1-1219-BE · M2-1219-BG','M1-1219-BF · M2-1219-BG'),(r'R0-1219-BX`?$|R0-1219-BX(?=\n)','R0-1219-BY')])

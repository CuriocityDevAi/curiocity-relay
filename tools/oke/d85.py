exec(open('/home/claude/oke/lib.py').read())
import subprocess
f='queue/m3/M3-1219-BF.md'; assert not os.path.exists('status/claims/M3-1219-BF.json'); s=open(f).read()
a='5. 정상 글을 얼마나'; assert a in s
s=s.replace(a,'6. 🔴 **#691(W1)이 main 에 먼저 들어갔다**(672c732). main 을 합치면 판정 판이 3 → 4 라 시험 두 줄이 빨강이 된다 — #691 본문대로: `tests/ladder.test.ts` 첫 시험 `v: 3` → `v: 4` · `tests/old-configs.test.ts` 견주기 전 `const d = { ...d0, v: 3 }`.\n'+a); open(f,'w').write(s)
rv('M1-1219-BL','storeport','Wing',692,'M2-1219-BK','7166c9a3','M2-1219-BK',"R0-1219-CM 의 **blocker 1**(#685 의 고친 줄이 빠짐) · 오케가 `fdf59b96` 과 main 을 합쳐 올림 · storeport PR **#692** **재판정(좁게)**",
'"작은 폰에서 취소 실패 글이 가림 · 합친 뒤 폰이나 노트북 화면이 달라짐 · CI 빨강"','`apps/wing/src/wing/cancel/form.tsx` · 합친 커밋 둘','Wing 결제 화면 묶음 재확인 — 취소 실패 글이 보이나',"R0 가 이미 다 봤다. 합친 커밋과 그 한 줄만 본다.",
'1. R0-1219-CM 리포트의 표(375×667 · 375×553 · 320×568 두 언어 · 크롬 · WebKit)를 그대로 다시.\n2. 합친 커밋 두 개가 #688 · #690 의 화면을 지우지 않았는지 `git diff` 로.\n3. 15분 안에. 새 흠은 nit 로만.\n'+RT,'노트북과 폰에서 픽업 · QR · 완료 · 취소.')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip(); H=T[11:16]
plan(T,f'12-21 {H} WIB — 머지: 작은 구멍 모음(#690 · 내린 상품 404 · 바깥 깃발 그림 0 · POS 주문 목록 픽업 칸) · Wing 안 대화 약속(W1 · #691) · tower 맥북 표시(relay #392). Wing 결제 화면 묶음(#692)은 #685 를 다 품어 좁은 확인으로.','머지 #690 · #691 · relay #392 · 닫음 #676 · #685 · 발부 M1-1219-BL(#692 좁은 재확인) · relay #393 에 리뷰가 준 한 줄(8952e8c)','나는 wing 을 바뀐 디자인으로 빨리 써보고 싶고')
hand([(r'^허브\(진행 → 큐\) · .*$',f'허브(진행 → 큐) · {H} WIB:'),
(r'^- M1: .*$','- M1: BK(relay #395 리뷰) → **BL(#692 좁은 재확인)** → 다음은 #694 리뷰'),
(r'^- M2: .*$','- M2: **BO(W3 · #692 + main 의 W1 위에서)**'),
(r'^- \*\*#688 머지됨\(넓은 화면 가\)\*\* · ','- **머지됨(20:20Z)**: #690(c53aa21) · #691 W1(672c732) · relay #392(8f01281) · 닫음 #676 · #685 / relay #393 = 8952e8c(리뷰가 준 `last` 한 줄) → CI 초록이면 머지 · **#688 머지됨(넓은 화면 가)** · '),
(r'^- 다음 ID.*$','- 다음 ID: M0-1219-BO · M1-1219-BM · M2-1219-BQ · M3-1219-BG · R0-1219-CP')])

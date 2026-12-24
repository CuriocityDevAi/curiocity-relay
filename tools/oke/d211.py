exec(open('/home/claude/oke/lib.py').read())
import subprocess
rv('R0-1219-ES','storeport','Wing',756,'M2-1219-DF','6dec5c2f17af4809ac249826bfcb385a76835178','M2-1219-DF','🔴 **Kyu 12-24 10:57 JST "언어: 기본을 영어로 바꿔줘 (인니어가 아니라)"** · storeport PR **#756** 첫 판정','"이미 언어를 고른 손님이 영어로 바뀜 · 폰 언어 따라가기와 섞여 엉뚱한 언어 · 상담봇 첫 인사가 다른 언어 · 날짜 · 돈 표기(Rp)가 영어 형식으로 깨짐 · 인니어 번역 키가 빠진 화면이 영어로 섞여 나옴"','Wing 언어 설정','#756 Wing 기본 언어 영어 리뷰','손님이 처음 보는 언어가 바뀐다. 이미 쓰던 손님의 언어가 바뀌면 안 된다.','1. 쿠키 없음 · id 쿠키 · ko 쿠키 · 폰 언어 ko 각각에서 첫 화면 언어(시험 또는 실행).\n2. 영어일 때 가격 · 날짜 표기(Rp · WIB)가 맞는지.\n'+RT,'Wing.')
mk('M2-1219-DG','curiocity-relay','설계심','🔴 **Kyu 12-24 10:57 JST "언어: 기본을 영어로 바꿔줘 (인니어가 아니라)"** · M2-1219-DF 리포트: 설계심 설정에 인니어가 따로 적혀 있음','없음','m2/M2-1219-DF-report.md "오케가 할 일" · `sim/apps/wing/boot.json:42` · `sim/apps/one-shop/boot.json:36`',
'설계심 Wing 기본 언어를 영어로','storeport 에서 Wing 기본 언어를 영어로 바꿨지만 Air 설계심 설정에 인니어가 따로 적혀 있어 그대로면 폰에서 안 바뀐다.',
'1. 두 boot.json 의 `WING_DEFAULT_LOCALE` `id-ID` → `en-US`.\n2. `sim/core/shell/intake.js` · `sim/core/fakes/pay-page.mjs` · `sim/verify/store-seed.test.mjs` 가 인니어 글을 기대하는지 확인 · 기대하면 언어를 정해 주거나 시험을 맞춘다(설계심 점검이 빨개지지 않게).\n3. sim-unit 초록.\n- 🔴 Air 설계심 켜고 끄지 않는다 · 10분에 첫 push · 20분에 PR.',
'- PR 본문 = 바꾼 줄 · 2번 확인 결과.','위 두 boot.json · 2번에서 필요한 파일만','M2-1219-DG · relay #<번호> · 설계심 기본 언어 영어',['ds on(one-shop)과 ds wing on 둘 다 영어로 뜨는지'])
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'M2-1219-DF 착지(#756 기본 언어 영어 · 주소 /id 그대로 = 나라) → R0-1219-ES 리뷰 · M2-1219-DG 설계심 기본 언어 두 줄','기본을 영어로')
hand([(r'^- R0: .*$','- R0: **ES(#756 리뷰)**'),(r'^- M2: .*$','- M2: **DG(설계심 기본 언어 영어)**'),(r'R0-1219-ES','R0-1219-ET'),(r'M2-1219-DG','M2-1219-DH')])

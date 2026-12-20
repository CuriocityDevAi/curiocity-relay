exec(open('/home/claude/oke/lib.py').read())
import subprocess
D='storeport `docs/plans/careagent-design-20261220.md` (**찾기로 그 절만**: L8 · T1 줄 · "기록과 시험해 보기" · "AI 비용 화면")'
mk('M0-1219-BS','storeport','상담봇',AI+' · 상담봇 일감 **L8 뒷부분**(시험해 보기의 진짜 AI 스위치)','`src/real-ai/**` 의 속(#700 · 고치지 않고 부르기만) · Wing 쪽 · 웹 창구.',
D+' · #700 · #699 본문과 리뷰(`m1/M1-1219-BS-report.md` nit 1: 한도 문은 앱마다 하나)',
'상담봇 시험해 보기 — 진짜 AI 켜기 스위치','Kyu 가 열쇠를 넣고 시험해 보기에서 스위치를 켜면 진짜 AI 가 답하고, 단 · 까닭 · 실제 비용이 보인다. "어느 정도 수준인지" 를 보는 마지막 조각이다.',
'1. 시험해 보기에 스위치: 열쇠 있음 · 한도 있음 · 이번 달 남은 돈을 보이고, 둘 중 하나라도 없으면 켤 수 없고 까닭을 말한다. **끔이 기본**, 앱마다 따로.\n2. 켜면 #700 의 RealAi 로 부른다. 한도 문은 앱마다 하나(리뷰 nit 1). 카드의 비용은 실제 값(단가표).\n3. 서버의 문도 같은 조건을 다시 본다(화면만 믿지 않음). 손님 길(웹 창구 · WhatsApp)은 스위치와 상관없이 늘 가짜.\n4. 시험은 녹음한 가짜 응답으로만 — 진짜 부름 0.\n5. Kyu 안내 5줄: `ds care key` 로 열쇠 → `ds care off/on` → 앱 고르기 → 스위치 → 글.',
'- PR 본문: 사진(끔 · 켤 수 없음 · 켬) · Kyu 실기 안내.','`apps/careagent-brain/src/admin-api/trial.ts` · `src/trial/**` 의 스위치 몫 · `apps/careagent-admin/src/pages/trial/**` 의 스위치 · 그 시험.',
'M0-1219-BS · storeport #<번호> · head <sha> · 끔 기본 · 열쇠 · 한도 없으면 못 켬 · 손님 길 가짜 · 진짜 부름 0 · CI',
['화면을 거치지 않고 서버 문을 바로 불러 켤 수 있는지','한도를 다 쓴 순간에 누른 글','다른 앱에서 켠 스위치가 이 앱에 번지는지','열쇠를 지운 뒤 켜진 채로 남는지'],
branch='가지 `M0-1219-BS` 를 **`M3-1219-BI`(PR #699 · L7)의 최신 head 에서** 따고 네 `M0-1219-BQ`(PR #700)를 합친다(둘이 main 에 들어갔으면 main 에서) · PR 하나 · 🔴 **#699 · #700 이 머지되기 전에는 이 PR 을 머지하지 않는다**(쌓은 가지 규칙)')
f='queue/m0/M0-1219-BS.md'; s=open(f).read().replace('## [DOC]','- 🔴 `--no-verify` · 훅 끄기는 중간 커밋에도 쓰지 않는다.\n\n## [DOC]',1); open(f,'w').write(s)
rv('R0-1219-CU','relay','설계심',400,'M1-1219-BT',subprocess.check_output("gh api repos/CuriocityDevAi/curiocity-relay/pulls/400 --jq .head.sha",shell=True,text=True).strip(),'M1-1219-BT','네 R0-1219-CS 의 **blocker 1**(relay #399) · M1 이 relay PR **#400** 으로 고침 · **재판정(좁게)** — #399 와 #400 을 같이',
'"은행 칸에 POS 청구서가 안 뜸 · 돈 냈어요 뒤 POS 가 결제됨이 안 됨 · 하나짜리 앱이 달라짐 · CI 빨강"','`sim/apps/one-shop/fake-pay.json`','은행 칸 POS QR 재확인 — 직접 켜서','네가 적은 한 줄이다. 직접 켜서 본다.',
'1. #400 가지로 `ds store on` → POS QRIS → 은행 칸 → [돈 냈어요] → POS 결제됨.\n2. #399 와 #400 에 각각 첫 줄 판정. 15분 안에.\n'+five5,'`ds store on` · 은행 칸에 POS QR.')
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip(); H=T[11:16]
plan(T,f'12-21 {H} WIB — W4 답 창(#698) main 맞춤 끝 → CI 뒤 머지. 시험해 보기 L7(#699) APPROVE. 진짜 AI 스위치(L8 뒷부분) 발부 — 이것과 #694 · #699 · #700 이 들어가면 Kyu 가 열쇠를 넣고 진짜 AI 를 시험해 볼 수 있다.','발부 M0-1219-BS(L8 뒷부분 · 스위치) · R0-1219-CU(relay #399 + #400 재확인)','어느정도 수준인지 알고싶거든.')
hand([(r'^허브\(진행 → 큐\) · .*$',f'허브(진행 → 큐) · {H} WIB:'),(r'^- M0: .*$','- M0: **BS(L8 뒷부분 · 시험해 보기 진짜 AI 스위치 · #699 + #700 위 · 그 둘 머지 전엔 머지 금지)** / BR = #698 main 맞춤 끝(3587b0a5)'),
(r'^- R0: .*$','- R0: **CU(relay #399 + #400 재확인)** / #699 L7 APPROVE'),(r'M0-1219-BS · M1','M0-1219-BT · M1'),(r'R0-1219-CU$','R0-1219-CV')])

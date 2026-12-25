exec(open('/home/claude/oke/lib.py').read())
import subprocess
ME='- 되도록 이미 있는 자기 허브 워크트리를 쓴다 · 🔴 Air 부하가 높다: 시험은 한 번에 하나만(`VITEST_MAX_FORKS=1 VITEST_MIN_FORKS=1`) · 관련 시험만 · 설계심을 켜고 끄지 않는다(Kyu 가 지금 쓸 수 있음) · 남의 프로세스는 끄지 않는다 · 진짜 AI · 진짜 WhatsApp 호출 0.\n'
mk('M0-1219-ES','storeport','상담봇','🔴 **Kyu 12-24 22:43 JST "빨리 AI 를 붙여보고싶어"** · #796 네 리뷰 CHANGES(blocker 1 = 물은 날이 아닌 오늘 시각이 나감)','M2-1219-ES(`src/facts.ts`) · R0-1219-GM(`src/brain.ts` · `easy.ts`)','https://github.com/CuriocityDevAi/storeport/pull/796#pullrequestreview-6507004088 · m0/M0-1219-ER-report.md',
'#796 고침 — 일본어로 물은 날과 다른 시각이 나가는 것','날을 말하는 낱말은 끝이 없다. 막을 낱말을 더하는 대신, **날을 알아들었을 때만 시각을 말하게** 한다. R0 은 다른 일을 하고 있어 네가 고친다. 리뷰는 M1 이 한다.',
'1. PR #796 가지(`R0-1219-GL`)에 이어서. 리뷰의 줄을 시험으로(고치기 전 빨강).\n2. 규칙: 일본어로 영업시간 · 픽업을 물은 글은, 아는 요일(月~日 · 日曜 · 今日 · 明日 따위)이거나 **날을 가리키는 말이 하나도 없다고 확인되는 짧은 꼴**(何時まで · 営業時間は)일 때만 시각을 내보낸다. 숫자 + 日 · 月 · 週 · 모르는 때의 말이 있으면 사람에게.\n3. nit 1(`お代は結構です`) · nit 4(흔한 맺음말이 막힘).\n4. 일본어 32개 점수(답함 10)가 떨어지지 않는지 · 날 말 40개(가나 · 한자 · 명절 · 영어 섞음)로 새는 수 0.\n5. 다른 언어 차이 0. 같은 구멍이 인니어 · 영어 · 한국어에 있는지("lusa" · "27일" · "besok lusa" · "next Monday")도 재어 **고치지 말고** 적는다.\n'+ME+'- main 을 합치고 30분에 push.','- PR 본문 = 날 말 40개 표 · 점수 전후 · 다른 언어에서 본 구멍.','`src/gates/{out-gate,japanese}.ts` · 그 시험','M0-1219-ES · storeport #796 · 물은 날의 시각만',['모르는 날 말에 오늘 시각이 나감','날을 안 물은 보통 물음까지 사람에게 감'])
T=subprocess.check_output("TZ=Asia/Jakarta date +%Y-%m-%dT%H:%M:00+07:00",shell=True,text=True).strip()
plan(T,None,'#796 CHANGES(일본어로 "내일"을 다른 말로 물으면 오늘 시각이 나감) → M0-1219-ES · M1-1219-EQ · M2-1219-ES · R0-1219-GM 도는 중','응 진행해줘')
hand([(r'^- M0: .*$','- M0: **ES(#796 고침)**'),(r'다음 ID: M0-1219-ES','다음 ID: M0-1219-ET')])

src=open('/home/claude/oke/q.py').read(); exec(src[:src.index("w('queue/m1/M1-1218-A.md'")])
KW='🔴 **Kyu 12-19 23:32 JST "wing 은 뼈대붙이기를 시작해줘. 그냥 지금부터 당장하고, 월요일 오전 11시까지 쉼없이 진행해주면되."** · `ledger/wing-autorun-20261219.md`'
def wing(i,s,title,why,req,files,nov,first):
    hub=i[:2].lower()
    x=build(i,hub,'',f'{KW} · 일감표 **{s}**(storeport #617 `docs/plans/wing-starter-fit-20261219.md` 6절)',nov,
     f'storeport 가지 `M1-1219-I` 의 `docs/plans/wing-starter-fit-20261219.md`(3 · 4 · 5 · 6절) · `docs/plans/wing-pickup-reservation.md` · relay `ledger/decision-wing-careagent-20261117.md`',
     title,why,req+'\n- 진짜 결제 · 진짜 메시지 · 진짜 LLM 호출 0. 배포 설정 · 비밀값은 바꾸지 않는다. DB 마이그레이션은 새 표나 새 칸만 더하고 되돌리는 길도 시험한다.\n- 기존 POS 시험이 전과 같이 초록이어야 한다.',
     '- PR 본문: 확인 항목 · 선택 3줄.',files,first)
    x=x.replace('리포 **curiocity-relay** · 새 가지','리포 **storeport** · 새 가지').replace('분류: 설계심','분류: Wing',1).replace('- 계획서 9절  줄은 오케가 고친다(파일 겹침 막기).\n','').replace(five,'')
    w(f'queue/{hub}/{i}.md',x)

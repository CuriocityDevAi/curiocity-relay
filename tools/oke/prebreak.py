# 만드는 허브에게 리뷰 기준을 미리 준다 (Kyu 12-21 00:15 JST "재작업이 필요없도록")
def prebreak(x,points):
    b='\n## 내기 전에 (리뷰가 이것으로 되돌린다 · 먼저 스스로 깨뜨려 본다)\n'+''.join(f'- [ ] {p}\n' for p in points)
    b+='- 위 항목마다 실제로 해 본 것과 결과를 리포트에 한 줄씩. 못 해 본 것은 "미검증". 못 고친 것은 숨기지 말고 첫머리에.\n- 10분만 쓴다. 범위 밖의 새 구멍은 고치지 말고 "다음 일감으로"에 적는다.\n'
    assert x.count('\n## [DOC]')==1 and '## 내기 전에' not in x
    return x.replace('\n## [DOC]',b+'\n## [DOC]')

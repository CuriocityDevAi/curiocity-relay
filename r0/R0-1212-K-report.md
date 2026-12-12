R0-1212-K · #256 · APPROVE · blocker 0 · nit 3

리뷰 코멘트: https://github.com/CuriocityDevAi/curiocity-relay/pull/256#issuecomment-7645647492
대상 head: 6f97691d · 코드 수정·머지·iMac 접속·재시작 없음

## 결과
- 시험 병합(main 4cad7d521, #255 포함): 충돌 없음 · scripts/__tests__ 387/387 · scripts/test 854/875 (실패 21은 main 단독과 같은 목록 · 새 실패 0)
- 터미널 tower 기본값 유지: 기동 1회 + r · 실패 중 60초 재시도 · 성공 뒤 1시간 0회
- GitHub API 시간당: 러너 한가 약 350(모의) · 바쁨·조회자 없음 약 1,100(계산) · 바쁨·TUI 켬 약 2,000~2,350(계산) / 한도 5,000
- Claude 토큰 소비: 0 (서버 경로에서 claude·Anthropic API 호출 못 찾음)
- gitRefresh 대기: 10초 상한 · 무한 대기 없음
- 머지 뒤 자동 재시작: gitRefresh → launchctl kickstart -k 코드 확인 (실제 iMac 동작은 미확인)

## nit (비차단)
1. gh 조회 중복 방지 없음: 동시 3회 호출 시 gh 18 → 54. 2배 겹침이면 최악 약 4,400(계산)
2. 재시도 fetch 가 매달리면 매 tick 5초 대기 (PR 설명은 "최대 5초")
3. waitGitRefresh 는 겹침을 줄일 뿐 완전히 막지 않음

## 머지 뒤 확인
- `git fetch -q origin ci-watch-state && git show FETCH_HEAD:state.json | grep -A4 '"ghFetch"'` → ok: true, okAt 2~3분 이내

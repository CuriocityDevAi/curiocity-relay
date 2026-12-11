M3-1211-A · T-LEGEND pass · 테스트 151/151 · #223 push 8304fbf9d

## 결과
- PR #223 (https://github.com/CuriocityDevAi/curiocity-relay/pull/223) · OPEN · MERGEABLE · CI charter/dup-gate pass · 머지 안 함
- origin/main 병합: 충돌 없음
- 머리줄 표시 폭(터미널 112): 일반 111 · f 111. "실기 대기 30 (손 24 · 자동 6)" 유지, 합 일치
- 방법: 구분자 공백 제거. 그래도 넘칠 때만 f 라벨의 중복 건수 → 원장 sha → 경과 시간 순으로 뺌

## 지시와 다르게 한 것
- 수정 파일 = scripts/watch/reqs-view.mjs (지시서는 scripts/tower.mjs). 머리줄을 만드는 renderHeader 가 reqs-view.mjs 에 있어 tower.mjs 로는 고칠 수 없었음. 테스트 파일은 수정 없음
- push = fix/tower-step-waiting (실행 지시의 "HEAD:main 으로만"과 충돌). 지시서의 "main push 금지 · PR head 에 이어서 커밋"을 따름. 새 브랜치 안 만듦

## --once 두 장
- 전체 출력은 PR #223 본문에 첨부 (폭 112 주입)
- 일반: ─ 요구 (92건·미완 74·미발부 2·보류 4·재언급 15!·실기 대기 30 (손 24 · 자동 6)) [f] 전체·4일 전 ⚠ 원장 지연
- f:    ─ 요구 (92건·미완 74·미발부 2·보류 4·재언급 15!·실기 대기 30 (손 24 · 자동 6)) [f] 실기 대기만 ⚠ 원장 지연

## 검증
- 지정 묶음: 수정 전 150/151 → 후 151/151
- reqs-view·tower.mjs 참조 테스트 18파일: 300/302. 실패 2(ci-watch-m2-1129-k · tower-m2-1203-e)는 origin/main 에서도 실패
- 대화형 터미널 실기: 미검증

## 이연 순증감
- 0 (해소 1: T-LEGEND 폭 · 신규 1: main 의 기존 테스트 실패 2파일, 미수정)
- 참고: 실데이터에 "원장 지연(4일 전)" 경고가 떠 있음 (원인 미조사)

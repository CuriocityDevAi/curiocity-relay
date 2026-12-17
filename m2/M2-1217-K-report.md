M2-1217-K · 착지 · relay PR #321 · ds watch 연결 · 시험 48/48

쉬운 말 결론
1. Air 에서 `ds watch off` · `ds watch on` · `ds watch status` 를 치면 이제 "없는 명령"이 아니라 감시 장치로 바로 넘어갑니다.
2. 감시 장치가 없는 기기면 설치 방법 한 줄을 알려 주고 멈춥니다(종료 1). 다른 `ds` 명령은 그대로입니다.
3. 시험 48개 · PR CI 3개 모두 초록. 머지는 오케 몫 · Kyu 는 Air 에서 cmds 다시 설치 후 `ds watch status` 로 '감시 장치: 켜짐' 확인만 하면 됩니다.

## 결과
- PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/321 · 가지 M2-1217-K · 커밋 af1b2efdc (worktree ~/projects/curiocity-relay-wts/M2-1217-K)
- 건드린 파일: scripts/cmds/cmds.sh · scripts/cmds/commands.txt · scripts/__tests__/cmds.test.mjs (install.sh 출력 문구는 이제 맞아서 무변경)
- 실제 감시 장치 · launchctl · ~/.peer-watch-relay · ~/.curiocity-cmds 무접촉 (시험은 임시 HOME + 가짜 ds.sh)

## 실제로 친 명령 · 종료 코드 · 합계
- `bash -n scripts/cmds/cmds.sh` → 0
- `bash scripts/cmds/cmds.sh --check` → 0 · "목록 20줄 = 함수 1:1"
- `node --test scripts/__tests__/cmds.test.mjs scripts/__tests__/cmds-install.test.mjs` → 0 · tests 48 · pass 48 · fail 0 · skipped 0 (새 시험 2개 포함)
- `gh pr checks 321 --watch` → 0 · charter pass · dup-gate pass · sim-unit pass
- Kyu 실기(Air 에서 `ds watch status`) = 미검증 (PR 본문 확인 항목에 1줄)

## 선택지 · 채택 · 이유
- A) Air 에서만(로컬 파일) / B) 맥북프로에서 ssh 로 Air / C) 텔레그램까지
- 채택 A: 발부가 로컬 ~/.peer-watch-relay 경로 + "이 기기에 설치돼 있지 않아요" 안내를 지정 · 감시 장치는 Air 에만 있음
- 텔레그램 ds watch off 는 이미 미룬 항목(docs/plans/sim-stage2-plan-20261217.md)이라 범위 밖 · 맥북프로 원격은 필요해지면 on_air 한 줄

## 덧붙임
- 목록 이름 칸 폭 11→15 (세 낱말 이름 "ds watch status" 줄맞춤) · 시험의 이름→함수 변환을 replaceAll 로 고침 · 텔레그램 ds 시험은 watch 줄 제외
- 첫 git fetch 가 러너 fetch 와 겹쳐 ref 잠금 오류 1회 → 3초 뒤 재시도로 해결

## 이연 순증감
- 새로 미룬 것 0 − 끝낸 미룬 것 1(plan held order 4 "ds watch off 없는 명령") = **−1**

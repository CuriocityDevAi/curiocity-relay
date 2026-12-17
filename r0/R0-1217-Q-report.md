R0-1217-Q · relay #316 CHANGES blocker 1 nit 3 · 본 head 61b73324993509ebd62b29b0b424cfbae5a2d04f

쉬운 말 결론
1. 앞 리뷰 구멍(끝 조건 없는 단계가 통째로 사라짐)은 막혔다. 고장 낸 사본 8개를 전부 시험이 잡았다. 그런데 새 구멍이 하나 나왔다. 오케가 항목의 "무엇을 기다리나"를 새로 적어도, 옛 끝 조건이 이미 참이면 기계가 오케가 새로 적은 내용을 덮어쓴다(예: 포인트 0 덮임 항목의 "#600 리뷰 → Kyu 실기" 단계가 지워짐).
2. 지금 main 에 그대로 돌리면 닫히는 항목 0개다(main 항목에 id 가 없어 손대지 않음). 이행한 뒤 돌리면 닫힘 0 · 다음 단계로 넘어감 11 · 지워지는 단계 0이다. 넘어가는 11개 중 H-1217-02 · 03 은 낡은 조건(#596) 때문에 잘못 넘어간다. 오케가 이미 지운 storeport #594 · iMac 가벼운 러너 항목은 다시 닫으려 하지 않는다.
3. 네, 머지 전에 이행을 다시 해야 한다. plan.json 이 main 과 충돌한다. 그런데 이행 스크립트가 리포 밖에 있고 제목으로 조건을 정하는 방식이라, 그대로 다시 돌리면 같은 낡은 조건이 다시 붙는다. 그래서 이 구멍을 먼저 고쳐야 한다. 오케가 새로 넣은 필드 없는 항목은 이행 스크립트가 받아 준다(manual 로).

## PR 리뷰
- 리포 · PR 두 번 확인: `gh repo view` → CuriocityDevAi/curiocity-relay · `gh pr view 316` → head 61b7332 · 제목 일치
- 같은 계정이라 request-changes 가 막혀 COMMENT 리뷰로 올림(본문 첫 줄 `판정: CHANGES`)
- 리뷰 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/316#pullrequestreview-6382862226 (commit_id 61b7332 확인)

## blocker 1 (분류: 오케 틱이 쓴 plan.json 변경을 덮어씀)
- resolves_when 은 이행 때 한 번 붙고, 오케는 after · waiting_for 만 고친다. 옛 조건이 참이면 `{...rest, ...then}` 이 새 기록을 덮어쓴다(ledger-sync.mjs:85-90).
- 재현: main cf7b4f1 plan 사본 → 이행 → syncPlan(실제 gh 읽기만). H-1217-02 의 after M2-1217-O · task 가 "오케: storeport #596 머지 뒤 닫기 확인" · oke 로 바뀐다. H-1217-03 도 같다. PR head 의 plan.json 도 같은 꼴이다.
- 고칠 방향(권장): ledger-check 가 pr/claim 조건의 번호가 after/waiting_for 에 없으면 오류로 잡게 한다(→ sync 는 건드리지 않음). 이행 스크립트를 리포에 넣는다. 머지 직전 dry-run 에서 바로 넘어가는 항목은 0개이거나 오케가 하나하나 확인한 것이어야 한다.

## nit 3
1. 이행 스크립트가 리포 밖에 있다(/private/tmp/…/mig/migrate.mjs).
2. 이행 스크립트가 규칙 밖 held 의 wait_kind=kyu 를 'unknown' 으로 바꾼다. "다른 칸은 그대로" 약속과 어긋난다(지금 main 에는 해당 항목 없음).
3. ref 로 닫는 일은 wait_kind 와 상관없이 일어나는데, ref 검사는 wait_kind=kyu 일 때만 한다.

## 실제로 친 명령 · 종료 코드 · 합계
- worktree: `git -C ~/projects/curiocity-relay worktree add --detach ~/projects/curiocity-relay-wts/R0-1217-Q origin/main` → `git switch -c R0-1217-Q` → `git reset --hard 61b7332`(PR head 읽기 전용 · 커밋 · push 없음)
- `node --test scripts/__tests__/ledger-check.test.mjs scripts/__tests__/ledger-sync.test.mjs scripts/__tests__/tower-export-waits.test.mjs` → exit 0 · tests 42 · pass 42 · fail 0
- 망가뜨리기 시험(scratch 사본 · 커밋 없음 · ledger-sync+ledger-check 시험 31개): 기준 exit 0 31/31. 8개 변이 모두 exit 1 — held skip 제거 fail 1(H-09) · kyu_todo skip fail 1 · then.resolves_when 검사 fail 2 · 중복 id 표시 fail 1 · 항목 bad 표시 fail 3 · nit4 되돌림 fail 1 · nit1 되돌림 fail 2 · nit2 되돌림 fail 1
- `git merge-tree --write-tree origin/main HEAD` → exit 1 · CONFLICT ledger/plan.json(main 의 plan.json 커밋 5개가 PR 이후에 들어옴)
- `node scripts/ledger-sync.mjs --dry-run --state-dir <scratch>/state --work-dir <scratch>/state/relay` (main cf7b4f1 그대로) → exit 0 · closed 0
- `node scripts/ledger-check.mjs --plan <main 사본> --mode pr` → 오류 69(전부 id · resolves_when 없음) · 이행 뒤 오류 0 · 경고 0 · kyu_todo 15 · held 19
- 이행(M1 mig/migrate.mjs · 사본에만) → 빠진 제목 0 · 기존 칸 변경 0 · 다른 최상위 칸 변경 0
- dry-run(이행 사본 · syncPlan+realFacts · 쓰기 없음) → exit 0 · 닫힘 0 · 다음 단계 11(H-01 02 03 04 06 09 10 15 16 18 19) · 지워지는 단계 0
- PR CI(61b7332): ledger-check · charter · dup-gate · sim-unit 모두 SUCCESS · mergeable UNKNOWN(merge-tree 로는 충돌)
- 로그: /private/tmp/claude-501/s/258232608666/scratchpad/{t1.log, mut-*.log, dry-cli.log, dry-mig.log, mig-table.md, repro.mjs, review.md}

## 지키지 않은 것 · 미검증
- ledger-sync 설치 · launchctl 실행 없음 · relay main · plan.json 에 쓰기 없음 · 코드 수정 없음
- 채널 조건(K-1217-02 proposal-picked)은 dry-run 에서 채널 clone 을 쓰지 않아 null(닫지 않음)로만 확인했다. 미검증.

## 이연 순증감
- 새로 미룬 것 0 − 끝낸 미룬 것 0 = **0**

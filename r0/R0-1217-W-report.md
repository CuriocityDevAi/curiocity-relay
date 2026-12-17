R0-1217-W · relay #316 CHANGES blocker 1 nit 3 · 본 head fa2ccaabf3b2d800f127a679694cc99fb0038ea3

쉬운 말 결론
1. 시험에서는 구멍이 막혔다. 하지만 **지금 main 에서는 같은 구멍이 다시 열린다**. 오케는 기다림 글에 끝난 단계("M1-1217-L 착지 → M0-1217-K 재리뷰")도 함께 적는다. 그래서 옛 번호가 글에 남고, 검사가 그 항목을 통과시킨다.
2. 머지 직후 첫 회차에 기계는 닫힘 0 · 다음 단계로 7 · 지움 0 을 한다. 7개 중 5개(H-03 05 07 08 12)는 맞다. **H-1217-16 · H-1217-17 은 오케가 이미 앞으로 옮긴 기록을 한 단계 뒤로 덮어쓴다.** M1 이 "맞게 넘어간다"고 한 2건 중 H-17 이 오늘 main 기준으로 잘못 넘어간다.
3. 네, 머지 직전에 이행을 다시 해야 한다(plan.json 이 main fc4f4251b 와 또 충돌한다). 다만 먼저 검사 규칙을 고쳐야 한다. 권장: after 에 일감·PR 번호가 있으면 조건 번호가 after 에 있어야 한다. 고친 뒤 머지 직전 명령: `git merge origin/main -X theirs -- 뒤 git show origin/main:ledger/plan.json > /tmp/p.json && node scripts/ledger-migrate.mjs /tmp/p.json --out ledger/plan.json && node scripts/ledger-check.mjs --mode pr`

⚠ 세 번째 판정이 CHANGES 다. 원장 H-1217-16 에 적힌 오케 기록에 따르면 발부하지 말고 Kyu 에게 넘긴다. 풀 수 있는 사람: Kyu(계속할지 결정) → M1(after 우선 검사 한 줄 + 시험 2개).

## PR 리뷰
- 두 번 확인했다: `gh repo view` → CuriocityDevAi/curiocity-relay · `gh pr view 316` → 316 · head fa2ccaabf3b2d800f127a679694cc99fb0038ea3 · 제목 일치
- request-changes 는 같은 계정이라 막혔다("Can not request changes on your own pull request"). 그래서 COMMENT 리뷰로 올리고 본문 첫 줄에 `판정: CHANGES` 를 적었다.
- 리뷰 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/316#pullrequestreview-6383425948 (commit_id fa2ccaa 확인 · curiocity-relay/pull/316 확인)

## blocker 1 (분류: 오케 기록을 덮어씀)
- 원인: `staleConds`(ledger-check.mjs) 는 조건 번호가 after **또는** waiting_for 에 있으면 통과시킨다. 지금 main 의 H-16 은 after=R0-1217-W · 조건 claim:M1-1217-M:done, H-17 은 after=M0-1217-K · 조건 claim:M1-1217-L:done 이다. 두 조건 모두 참인데, 옛 번호가 waiting_for 에 기록으로 남아 있어 검사를 통과하고 덮어쓰인다.
- 권장(규칙): after 에 번호가 있으면 after 로 판정하고, 번호가 없을 때만 waiting_for 를 본다. 지금 main 에 적용하면 이렇다:
  - H-16 · 17 → manual 이 된다.
  - 나머지 → 통과한다.
  - H-14 → after 에 번호가 없어 waiting_for 로 판정하고 통과한다.

## 앞 지적 확인
- 앞 blocker(픽스처): ✔ · nit1 이행 스크립트 리포에 ✔ · nit2 규칙 밖 kyu 그대로 ✔ · nit3 ref 검사 전체 held ✔

## nit 3(후속)
1. changes 줄의 옛 waiting_for 가 120자에서 잘린다.
2. staleConds 가 kyu_todo 의 pr/claim 조건은 보지 않는다.
3. ledger-check.yml 이 ledger-migrate 시험을 돌리지 않는다(M1 이연 그대로).

## 실제로 친 명령 · 종료 코드 · 합계
- worktree: `git -C ~/projects/curiocity-relay worktree add --detach ~/projects/curiocity-relay-wts/R0-1217-W fa2ccaabf…`(읽기 전용 · 커밋 · push 없음)
- `node --test scripts/__tests__/ledger-{check,sync,migrate}.test.mjs scripts/__tests__/tower-export-waits.test.mjs` → exit 0 · tests 53 · pass 53 · fail 0
- 망가뜨리기(scratch git archive 사본 · held staleConds 줄을 `if (false)` 로) → exit 1 · tests 53 · pass 51 · fail 2(R0-1217-Q 재현 sync 시험 · check 시험)
- `node scripts/ledger-migrate.mjs <origin/main 61dfffee6 plan 사본> --out <사본2>` → exit 0 · kyu_todo 17 · held 17 · 빠진 제목 0 · 규칙 낡음 0 · 검사 오류 0. 별도 비교 스크립트로 확인: 기존 칸 변경 0 · 최상위 칸 변경 0.
- `node scripts/ledger-check.mjs --plan <사본2> --mode pr` → exit 0 · 오류 0 · 경고 0
- dry-run(사본2 · syncPlan+realFacts · status=main 사본 · 채널 clone · 쓰기 없음) → exit 0 · 닫힘 0 · 다음 단계로 7(H-03 05 07 08 12 16 17) · 지워지는 held 0 · K-1217-03 proposal-picked=false
- `git merge-tree --write-tree origin/main HEAD` → exit 1 · CONFLICT ledger/plan.json(main fc4f4251b 틱)
- `gh pr checks 316` → charter · dup-gate · ledger-check · sim-unit 모두 pass
- 미검증: CLI `ledger-sync.mjs --dry-run` 경로(직접 syncPlan 으로 대신했다)
- 로그: /private/tmp/claude-501/s/903647323064/scratchpad/{mut1.log, dry.log, mig-plan.json, cmp.mjs, dry.mjs, review.md}

## 지킨 것
- ledger-sync 설치 · launchctl 없음 · relay main · plan.json 쓰기 없음 · 코드 수정 · 커밋 없음 · 러너 폴더는 fetch 만

## 이연 순증감
- 새로 미룸 2(nit 1 changes 120자 잘림 · nit 2 kyu_todo staleConds; nit 3 은 M1 이 이미 미룬 것) − 끝낸 미룬 것 0 = **+2**

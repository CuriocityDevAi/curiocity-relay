R0-1217-AJ · relay #316 APPROVE blocker 0 nit 1 · 본 head 02b470aac1228e65c8c0b5541bde8b9bedd9f8e2

쉬운 말 결론
1. 오케 기록을 덮어쓰던 구멍은 막혔다. H-16 · H-17 모양처럼 after 를 옮기고 기다림 글에 끝난 번호만 남은 항목이 있다. 이런 항목은 이제 검사 오류가 되고, 기계는 손대지 않고 경고로만 보낸다. after 를 되돌리면 새 시험 2개가 빨강이 되는 것도 확인했다.
2. 지금 main(696a621) 기준으로 머지 직후 기계가 바꾸는 것은 H-1217-04 하나다(다음 단계로 · 닫힘 0 · 지움 0). M1 리포트의 H-1217-03 과 같은 항목이고, main 에서 번호만 밀렸다. 넘어가는 것이 맞다. M2-1217-A 가 done 이고 after 에 그 번호가 있으며, 다음 단계는 오케 머지 확인(manual)이다.
3. 머지 직전에 할 일: 가지를 main 에 맞추고(충돌은 plan.json 만), 이행을 다시 하고, 검사와 시험을 돌린다. 명령은 아래에 있다.

## PR 리뷰
- 리포 · PR 을 두 번 확인했다.
  - `gh repo view` → CuriocityDevAi/curiocity-relay
  - `gh pr view 316` → 316 · head 02b470aac1228e65c8c0b5541bde8b9bedd9f8e2(발부 head 와 같음) · 제목 일치
- APPROVE 는 같은 계정이라 막혔다(422 "Can not approve your own pull request"). 그래서 COMMENT 리뷰로 올리고 본문 첫 줄에 `판정: APPROVE` 를 적었다.
- 리뷰 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/316#pullrequestreview-6385749072 (curiocity-relay/pull/316 확인 · commit_id 02b470a 확인)

## 실제로 친 명령 · 종료 코드 · 합계
로그는 /private/tmp/claude-501/s/880110395116/scratchpad/ 에 있다.

| 명령 | exit | 결과 | 로그 |
|---|---|---|---|
| worktree: `git -C ~/projects/curiocity-relay worktree add --detach ~/projects/curiocity-relay-wts/R0-1217-AJ 02b470aac…` | 0 | 읽기 전용 · 커밋 · push 없음 | — |
| `node --test scripts/__tests__/ledger-{check,sync,migrate}.test.mjs scripts/__tests__/tower-export-waits.test.mjs` | 0 | tests 55 · pass 55 · fail 0 | green.log |
| 망가뜨리기: scratch git archive 사본에서 `const text = hasRef(...) ? ... :` 를 옛 줄로 되돌림 | 1 | 55 중 53 pass · fail 2(새 check 시험 · 새 sync 시험) | break.log |
| `git show origin/main:ledger/plan.json > p.json && node scripts/ledger-migrate.mjs p.json --out out.json` | 0 | kyu_todo 20 · held 20 · 빠진 제목 0 · 규칙 낡음 7 → manual · 이행 뒤 검사 오류 0 | migrate.log |
| `node cmp.mjs p.json out.json`(비교 스크립트) | 0 | 빠진 제목 0 · 기존 칸 변경 0 · 최상위 칸 변경 0 | — |
| `node scripts/ledger-check.mjs --plan out.json --mode pr` | 0 | 오류 0 · 경고 0 | check.log |
| `node scripts/ledger-sync.mjs --dry-run --remote <임시 bare: main 696a621 + out.json> --state-dir <임시>` | 0 | 닫힘 0 · 다음 단계 1(H-1217-04) · 지움 0 · healthOf 경고 0 | dryrun.log · state/last.json |
| `gh pr checks 316` | 0 | charter · dup-gate · ledger-check · sim-unit 4/4 pass | — |
| `git merge-tree --write-tree --name-only origin/main HEAD` | 1 | CONFLICT 는 ledger/plan.json 만 · 코드 · 시험 충돌 없음 | — |

## REQ 판정
1. 앞 blocker는 막혔다.
   - H-16 모양(after R0-1217-W · claim:M1-1217-M:done · waiting_for 에 M1-1217-M)과 H-17 모양(after M0-1217-K · claim:M1-1217-L:done)은 검사 오류(bad)가 되고, sync 결과 plan 바이트가 그대로이며 경고로 간다.
   - H-14 모양(after 에 번호 없음)은 waiting_for 로 판정해 통과한다.
   - then 도 같은 규칙이다(시험 포함).
   - 망가뜨리면 2개가 빨강이 된다.
2. 이행 · dry-run 은 위 표와 같다.
   - 바로 넘어가는 항목은 H-1217-04 하나이고, 판정은 맞음이다(claim M2-1217-A state=done 2026-12-16T20:20Z · after "M2-1217-A 러너 고치기 뒤" · then 은 오케 머지 확인 manual).
   - 지금 main 의 H-15(relay #316 · after R0-1217-AJ)와 H-16(#595 후속 · after R0-1217-Z)은 이행에서 규칙 낡음 → manual 이 되어 기계가 건드리지 않는다.
3. 이연 nit 3개(changes 120자 · kyu_todo staleConds · yml migrate 시험)는 PR 본문 "이연" 줄에 적혀 있다. 확인했다.
4. 시험 55/55 · CI 4/4 · 충돌은 plan.json 만이다.

## nit 1 (새 · 후속 · blocker 아님)
- `hasRef` 와 `mentions` 의 앞 경계가 `[^A-Za-z0-9]` 라서, `relay#316` 처럼 띄어쓰기 없는 번호를 번호로 보지 않는다.
- 이렇게 되는 경우: after 가 "relay#316 머지 뒤"이고, waiting_for 에 옛 M1-1217-M 이 남아 있으며, 조건이 claim:M1-1217-M:done 이다.
- 그러면 hasRef 가 false 라 waiting_for 로 되돌아가 통과한다(실측: `staleConds(...)` → `[]`). 덮어쓰기 구멍이 다시 열린다.
- 지금 main plan.json 에는 이 꼴이 0건이라 blocker 로 하지 않았다.
- 권장: `#\d+` 앞 경계를 숫자만 막도록 완화하거나, 오케 쓰기 규칙에 "repo #N 띄어쓰기"를 적는다.

## 머지 직전 명령 (오케 또는 M1 · 가지 M1-1217-C 워크트리에서)
```
git fetch origin && git merge origin/main -X theirs -m "merge origin/main · plan.json 다시 이행" \
 && git show origin/main:ledger/plan.json > /tmp/p.json \
 && node scripts/ledger-migrate.mjs /tmp/p.json --out ledger/plan.json \
 && node scripts/ledger-check.mjs --mode pr \
 && node --test scripts/__tests__/ledger-{check,sync,migrate}.test.mjs scripts/__tests__/tower-export-waits.test.mjs \
 && git commit -am "ledger/plan.json 머지 직전 다시 이행" && git push origin HEAD:M1-1217-C
```
- 그 뒤 CI 4/4 초록을 확인하고 머지한다.
- 오케 틱으로 main 이 그 사이에 바뀌면 dry-run(`--remote <임시 bare>` · `--state-dir <임시>`)을 다시 돌리고, 넘어가는 항목을 확인한 뒤 머지한다.

## 지킨 것
- ledger-sync 설치 · launchctl 없음
- 진짜 relay main · plan.json 쓰기 없음(dry-run 은 임시 bare 로)
- 코드 수정 · 커밋 · push 없음
- 러너 폴더는 fetch 만
- 미검증: 없음(진짜 Air 설치 실행은 범위 밖)

## 이연 순증감
- 새로 미룸 1(nit 1 hasRef 띄어쓰기 없는 번호) − 끝낸 미룬 것 0 = **+1**
- 앞 nit 3개는 이미 이연된 것이라 다시 세지 않았다.

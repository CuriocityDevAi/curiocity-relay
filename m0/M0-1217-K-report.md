M0-1217-K · storeport #599 APPROVE blocker 0 nit 0 · 본 head 80996ca0902b136af74c2c511aa08a664f17706a

쉬운 말 결론
1. 시험 파일이 0개면 이제 빨강이다. 폴더가 없을 때도, 폴더만 있고 시험 파일이 없을 때도 종료 1로 확인했다. 앞 리뷰의 막는 이유가 해결됐다.
2. 금액 계산을 깨면 빨강이다. 반올림을 일부러 깨니 28개 중 8개가 실패하고 종료 1이 됐다. 원래 코드로 두면 28/28 초록이다.
3. 다른 CI는 그대로다. 바뀐 것은 ci.yml의 이 스텝 하나(+23줄)뿐이고, main과 충돌이 없으며, 필수 체크 5개가 모두 초록이다.

## 리뷰
- 주소: https://github.com/CuriocityDevAi/storeport/pull/599#pullrequestreview-6383608960 (`storeport/pull/599` 확인 · review commit_id = 80996ca0…)
- 올리기 전에 `gh pr view 599 -R CuriocityDevAi/storeport`로 리포·번호·가지(M1-1217-J)·head를 두 번 확인했다.
- `--approve`는 "Can not approve your own pull request"로 거부됐다. 그래서 COMMENT 리뷰로 올렸고, 본문 첫 줄은 `판정: APPROVE`다.
- 시작할 때 본 head = 80996ca0902b136af74c2c511aa08a664f17706a로, 지시서와 같고 바뀌지 않았다.

## 실제로 친 명령 · 종료 코드 · 합계
- 준비: `git worktree add --detach ~/curiocity-live/storeport-wts/M0-1217-K origin/M1-1217-J`
- 스텝 `run:` 본문을 awk로 떠서 scratch의 step.sh에 넣었다. scratch 3벌(ok · nodir · notests)은 `git archive HEAD apps/anchor`로 풀었다. 실행은 `bash step.sh`, 로컬 Node 26.15.0.
- node@22 갈래는 조건식을 `(( 0 || 0 ))`로 sed 치환해 강제했다(step22.sh).

| 상황 | 갈래 | EXIT | 합계 |
|---|---|---|---|
| (a) 그대로 | node 26 | 0 | files 3 · tests 28 / pass 28 / fail 0 |
| (a) 그대로 | node@22 (22.x via npx) | 0 | 28 / 28 / 0 |
| (b) tests 폴더 없음 | node 26 | **1** | `::error::` 0개 |
| (c) 폴더만 · *.test.ts 없음 | node 26 | **1** | `::error::` 0개 |
| (c) 같은 경우 | node@22 | **1** | `::error::` 0개 |
| 금액 깸: pricing/index.ts 56행 `roundToMinorUnit` 본문 → `amount;` | node 26 | **1** | 28 / pass 20 / fail 8 |
| 같은 깸 | node@22 | **1** | 28 / 20 / 8 |

- 깬 파일은 바로 되돌렸다. `git show HEAD:<file> | diff -`로 PR head와 같음을 확인했다(RESTORED_IDENTICAL).
- 범위: `git diff origin/main...HEAD --stat` 결과는 `.github/workflows/ci.yml` 1개 · +23/−0이다. markers-and-forbidden 잡 안의 새 스텝 1개뿐이다.
- 충돌: `git merge-tree --write-tree origin/main HEAD`를 main 0abef93(238e8ec 이후 #601 포함)에 대고 돌린 결과 EXIT 0, 충돌 없음.
- `gh pr checks 599`: route · markers-and-forbidden · changes-filter · heavy-mac-pos · heavy-mac-cd · actionlint · check 모두 pass, heavy-cloud는 skipping이다. `gh api …/rules/branches/main` 기준 필수 체크 5개(route · markers-and-forbidden · changes-filter · heavy-mac-pos · heavy-mac-cd)가 모두 초록이다. 이 이름 목록에 `main-ci-green`이라는 체크는 없다.
- CI 스텝 로그: `gh run view 49944762178 --job 153941596152 --log`
  - 지금은 읽힌다(M1 때는 비어 와서 못 읽었다).
  - `runner node = 20.19.6`이라 node@22 갈래로 돌았다.
  - `anchor test files = 3` · `# tests 28 / # pass 28 / # fail 0`.
  - 클라우드 CI는 상태만 보고, 수동으로 돌리지 않았다.

## 앞 nit 3개
- N1 (스텝 이름 ↔ 명령): 고침 확인. 이름이 `Anchor unit tests (node --test 'apps/anchor/tests/**/*.test.ts')`로 실제 명령과 같다.
- N2 ("1초 미만" 주석): 고침 확인. 주석이 "iMac Node 20 → node@22 갈래 실측 약 8초"로 바뀌었다.
- N3 (`npx -y node@22` 판 고정): 그대로 둔 이유가 맞다.
  - 메이저만 고정해도 받는 판은 22.x 최신(로컬 실측 22.24 · ≥22.6)이라 strip-types 조건을 늘 만족한다.
  - 레지스트리 의존은 남는다. 하지만 받기에 실패하면 빨강(닫힌 쪽)이라 이 PR에서 막을 이유가 아니다.

## 미검증
- 클라우드 러너(ubuntu-latest)에서 실제로 돌려 보지 않았다(수동 실행 금지). 다만 iMac 러너의 Node 20 → node@22 갈래는 CI 로그로 확인했다.
- 하위 폴더에 든 시험 파일 수를 세는 경우는 확인하지 못했다(scratch에서 파일 옮기기 명령이 실패함). find와 glob 둘 다 재귀라서 같은 수를 세야 한다고 읽기로만 판정했다.

## 정리
- 워크트리 `~/curiocity-live/storeport-wts/M0-1217-K`는 `git worktree remove`로 지웠다.
- 코드 수정 · 커밋 · push는 하지 않았다.
- 이 리뷰는 어설션 파일을 추가하지 않았다(코드 수정 금지 발부). 증거는 위 종료 코드 표다.

## 이연 순증감
- 새로 미룬 것 0, 끝낸 미룬 것 0 → 순증감 **0**
- 참고: M1-1217-L이 올린 +2(N3 판 고정 · 스텝 어설션 파일)는 그대로 남아 있다. 이 리뷰에서 닫지 않았다.

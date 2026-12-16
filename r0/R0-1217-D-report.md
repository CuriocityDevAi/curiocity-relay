R0-1217-D · relay #309 · APPROVE · blocker 0 · nit 3 · 본 head e7d61d61946597cc9e5649d800e76898e3bac338

**쉬운 말 결론**
1. 켜도 된다. 일감을 올린 직후에 감시 장치를 실제로 강제 종료(SIGKILL)해 봤다. 다시 돌려도 같은 일감이 생기지 않았다(세 경우 모두 0건).
2. 이전 문제 2개가 닫혔다. 중복 일감(B1)은 더 생기지 않는다. 끄는 법 ③(B2)은 이제 `--remove` 다. plist 를 지우므로 재부팅해도 다시 켜지지 않는다. ①`ds watch off` 와 ②OFF 파일도 그대로 아무것도 안 한다.
3. 남은 것은 nit 3개다. 끄는 법이 아니라 "다시 켜기" 쪽 안내 2개와 참고 1개다. 실제 launchd 와 재부팅은 돌려 보지 못했다(미검증).

- 멈춘 곳: 없음
- PR 리뷰: https://github.com/CuriocityDevAi/curiocity-relay/pull/309#pullrequestreview-6380685201
  - COMMENT 리뷰이고 첫 줄이 `판정: APPROVE` 다. commit_id 는 e7d61d6 이다.
  - 올리기 전에 리포 `CuriocityDevAi/curiocity-relay` 와 번호 309 를 두 번 확인했다(origin URL · `gh pr view` 의 head 일치 · 셸 가드). 올린 뒤 주소가 `curiocity-relay/pull/309` 인지 다시 확인했다.
- 중간 PR 코멘트와 리포트 뼈대 push 는 생략했다. 실행 지시가 "리포트는 hub-runner 경로에만 · 마지막에 한 번"이라고 해서 그것을 따랐다. 결과는 리뷰 1건에 모두 담았다.

## 1. 이전 blocker 대사표
| | 판정 | 근거 |
|---|---|---|
| B1 중복 일감 | 닫힘 | `scripts/sim-channel-watch.mjs:272`: 로그에 있는 항목은 `itemIds` 전부를 seen 에 넣는다. `:287-288`: 로그 줄에 `FC-… (BB-…)` 를 적는다. `:241` 정규식이 옛 줄과 새 줄을 모두 읽는다. 시험 `crashAfterPush` 3종(`test.mjs:219-245`). 실 SIGKILL 재현(아래 표) |
| B2 끄는 법 ③ | 닫힘 | `sim-channel-watch-install.sh:12-16`: bootout 한 뒤 plist 를 지우고, 지워졌는지 확인한다. 안내문 4곳과 PR 본문에서 `-w` 없는 unload 는 "✖"로만 나온다. 시험 `test.mjs:348,362`. 임시 HOME 실행 |

## 2. B1 세 경우 (실제 CLI · 가짜 채널 bare + 가짜 relay bare · push 성공 직후 git 감싸개가 node 를 kill -9)
| 경우 | 중단 run | 낸 일감 | 다시 3번 | 중복 | 추가 relay 커밋 |
|---|---|---|---|---|---|
| FC 만 | rc 137 | 1 | 새 항목 없음 ×3 | 0 | 0 |
| FC + 말풍선 | rc 137 | 1 | 새 항목 없음 ×3 | 0 | 0 |
| 말풍선만 | rc 137 | 1 | 새 항목 없음 ×3 | 0 | 0 |
| 옛 형식 줄(FC id 만)만 있는 relay + 상태에 없는 그 FC·말풍선 | 2번 | 0 | idle | 0 | 0 |
- 옛 줄과 새 줄이 섞인 로그도 맞게 읽는다. 죽은 실행이 남긴 잠금은 다음 run 이 걷는다. 일감 안의 전화번호 원문은 0건이다.

## 3. B2
- 임시 HOME 과 가짜 launchctl 로 확인했다. 설치는 plist 를 만들고 launchctl 을 0회 부른다. `--remove` 는 rc 0 이고 bootout 을 1회 부른다. plist 는 0개가 되고 상태 폴더는 남는다. 두 번째 `--remove` 도 rc 0 이다.
- ① `ds.sh watch off` 뒤 run: 채널 HEAD 그대로 · state mtime 그대로 · relay 커밋 2→2
- ② plist `-c` 명령을 OFF 가 있는 가짜 HOME 으로 실행: 출력 "" · rc 0
- 실제 HOME 은 건드리지 않았다. LaunchAgents 에 sim-channel 이 0개이고 `~/.hub-runner/sim-watch` 는 없다.
- 미검증: 실제 launchd bootout 과 재부팅 뒤 동작

## 4. nit 처리
- 고쳤다고 한 것 4개를 코드로 확인했다. 1(.bak) `:186-191` · 4(잠금) `:199-202` · 5(한국형 번호) `:143` · 6({{HUB}}) 해당 없음, 시험 `:387`
- 남긴 nit 3개는 남겨도 된다. 2(러너 정렬)는 범위 밖이고 하루 26건을 넘겨야 생긴다. 3(오케와 ID 충돌)은 non-ff 거절로 덮어쓰지 않는다. 7(텔레그램)은 ①②로 끌 수 있다.
- 새 nit:
  1. `unload -w` 뒤 `install.sh --load` 는 `launchctl enable` 이 없어서 다시 켜지 못할 수 있다(미검증).
  2. `--remove` 뒤 `ds watch on` 은 "2분 안에 돎"이라고 하지만 실제로는 돌지 않는다.
  3. 상태를 잃고 relay 로그로 복구할 때, case.json `bubbles[]` 에 나중에 더해진 말풍선은 넘어간다. 지금 채널 구조에서는 생기지 않는다(참고).

## 5. 시험 합계 (실제로 친 명령 · worktree ~/projects/curiocity-relay-wts/R0-1217-D · detached e7d61d6)
| 명령 | 종료 · 합계 |
|---|---|
| `node --test scripts/__tests__/sim-channel-watch.test.mjs` | exit 0 · 34 pass / 0 fail (리포트의 29/29 는 고치기 전 숫자이고, 최종은 34) |
| `node --test scripts/__tests__/ds.test.mjs` | exit 0 · 26 pass / 0 fail |
| `bash b1.sh` (실 SIGKILL · 3경우 + 옛 줄) | exit 0 · 중복 0 |
| `bash e2e.sh` (처음 켜기 baseline 3 · 일감 0 → 새 2건 m0/m1 → 재실행 idle 2→2 → ds watch off 무동작 → on 이어서 1건 m2) | exit 0 |
| `install.sh` · `--remove` ×2 (임시 HOME) | 모두 rc 0 |
| `gh pr review 309 -R CuriocityDevAi/curiocity-relay --comment --body-file review.md` | rc 0 · review 6380685201 |
| 합계 | 단위 시험 60 pass / 0 fail · 리뷰어 재현 2스크립트 통과 |
- 로그: `/private/tmp/claude-501/s/731936761643/scratchpad/{b1.sh,b1.log,e2e.sh,e2e.log,review.md}`. 임시 폴더라 지워질 수 있고, 정본은 PR 리뷰다.

## 지킨 것
- 코드 수정 0이다.
- 실제 채널과 relay main 에 쓰지 않았다. launchd load 0이다. 실제 queue 와 ledger 를 만들지 않았다.
- 러너 폴더에서는 `git fetch` 와 `worktree add` 만 했다.
- 전화번호는 가짜 번호만 썼다.

## 이연 순증감: 0
- 새로 미룬 것은 0이다. 새 nit 3개는 작성자에게 제안만 했고 머지를 막지 않는다.
- 이번에 끝낸 미룬 것도 0이다. B1·B2 를 닫은 것은 M2-1217-C 의 몫이다.

R0-1219-F · relay #368 APPROVE · blocker 0 nit 4 · 본 head 294caa02dd56e4e5c31048a4a8938aff5a53dcd3

- **정말 되나:** 흉내에서는 됩니다. heartbeat 에는 안 켜고, tower 코드가 바뀌면 켜기를 시도하고, 옛 서버도 이 PR 을 받으면 한 번 켭니다. iMac 실기는 미검증입니다.
- **안전한가:** 정상 코드면 끝없이 껐다 켜지지 않습니다. 다만 고장 난 tower 코드가 머지되면 서버가 죽고, 고친 판을 올려도 스스로 못 받습니다.
- **머지해도 되나:** 됩니다. 위 고장 대비는 바로 후속 일감으로 내기를 권합니다.

PR 리뷰: https://github.com/CuriocityDevAi/curiocity-relay/pull/368#pullrequestreview-6422853633 (COMMENT · commit 294caa02)

## REQ 별 결과

### 1. 시험
`node --test scripts/test/ci-watch-web-restart.test.mjs scripts/__tests__/tower-computed.test.mjs scripts/test/ci-watch-*.test.mjs` (node v26.15.0)

| 트리 | 종료 | 합계 | 통과 | 실패 |
|---|---|---|---|---|
| PR head 294caa02 | 1 | 416 | 410 | 6 |
| origin/main 303851966 | 1 | 414 | 408 | 6 |
| 303851966 + head 병합 | 1 | 424 | 418 | 6 |
| 3273789f8 + head 병합 (리뷰 중 main 이 움직임) | 1 | 424 | 418 | 6 |

PR 에만 있는 실패 = **0**. main 에도 있는 6건:
- `scripts/test/ci-watch-m2-1129-k.test.mjs` (파일 단위)
- T-K1 · T-N1 · T-N2 · T-Q1 · T-W6

새 시험만 따로(병합 트리): 10/10.

CI(#368): charter · sim-unit · dup-gate 모두 SUCCESS.

### 2. 새 main 과 합치기
`git merge-tree --write-tree origin/main 294caa02` 종료 0 (303851966 · 3273789f8 둘 다). #367 이 들어간 병합 트리에서 import 목록 시험 통과. 바뀐 파일은 3개로 [BUILD] 범위 안입니다.

### 3. 직접 흉내
격리 방식: `git archive` 로 뜬 `scripts/` 만의 로컬 저장소와 bare origin, 임시 HOME, 가짜 launchctl · gh, `127.0.0.1:8187`, KeepAlive 흉내 루프. 간격은 30초→2초, 5분→3초로 줄였습니다. 끝난 뒤 8187 에 남은 프로세스는 0입니다.

| 상황 | 결과 |
|---|---|
| heartbeat · 원장 · 시험 커밋 3회 | 켜기 0 |
| 클론의 tower.mjs 를 5000바이트로 자름 | 켜기 0 (다음 reset 이 되돌림) |
| tower.mjs 커밋 · 켜기 계속 실패 | 5회에서 멈춤 · 8초 뒤에도 5 |
| lib 커밋 · 켜기 성공 | 1회 켜고 더 안 켬 |
| 문법 오류 tower.mjs 머지 (새 코드) | 켜기 1 · 시작 10회 · http 000 |
| 이어서 고친 판 push (새 코드) | 20초 뒤 시작 27회 · http 000 · 클론 HEAD=broken, origin=fix |
| 문법 오류 머지 (옛 코드) | 켜기 0 · 계속 응답(200) · 고친 판도 받음 |
| 고장 상태에서 손으로 다시 켬 (옛 코드) | 똑같이 계속 죽고 fix2 를 못 받음 |

```
boot: kicks=0 starts=1 http=200
heartbeat/ledger/test x3: kicks=0 starts=1 http=200
truncated tower.mjs in clone: kicks=0 starts=1 http=200
tower change, kickstart always fails: kicks=5 starts=1 http=200
+8s: kicks=5 starts=1 http=200
[ci-watch-web] 다시 켜기 5번 실패 — 멈춤 (코드가 또 바뀌면 다시 시도)
lib change, kickstart ok: kicks=6 starts=2 http=200
== new
broken tower.mjs merged: kicks=1 starts=10 http=000
fix pushed +20s: kicks=1 starts=27 http=000
clone HEAD=broken origin=fix
== old
broken tower.mjs merged: kicks=0 starts=1 http=200
fix pushed +20s: kicks=0 starts=1 http=200
old: restart while broken: kicks=0 starts=9 http=000
old: fix2 pushed: kicks=0 starts=20 http=000
```

첫 흉내 스크립트의 "고친 판 push" 단계는 `git revert -q` 가 없는 옵션이라 실제로 push 되지 않았습니다. 그 구간 결과는 버리고, 따로 다시 돌린 값(`== new` 아래)을 썼습니다.

"받는 중 반만 바뀜": 같은 회차의 판정은 `reset` 이 끝난 뒤에 돕니다. `reset` 이 실패해도 판정은 돕니다(nit 2 · 코드 읽기만, 재현 미검증).

### 4. 옛 서버 → 새 서버
- 옛 `gitRefresh` 는 받기 전후 HEAD 의 diff 에 `scripts/ci-watch-web/` 가 있으면 kickstart 합니다. 이 PR 은 그 폴더를 바꿉니다.
- 흉내: 옛 서버 + PR 착지 → 켜기 성공이면 1회 · 새로 시작됨. 켜기 실패면 1회뿐이고 재시도 없음.
- `launchctl kickstart -k gui/$(id -u)/com.curiocity.ci-watch-web` 는 문법이 맞습니다. 다만 이름은 먼저 확인해야 합니다(nit 3).

### 5. 고장 난 코드가 머지된 경우: 후속 일감 (blocker 아님)
- **까닭(코드):** `gitRefresh()` 를 시작한 직후 `await import(tower.mjs)` 가 실패해 프로세스가 죽습니다. `reset` 까지 못 가서 고친 판을 받지 못합니다.
- **이 PR 이 넓히는 정도:** 옛 코드는 tower · lib 고장이 머지돼도 다음 재시작(재부팅, `watch/` 변경 등)까지 살아 있고 고친 판도 받습니다. 새 코드는 30초 안팎에 죽습니다.
- **blocker 로 보지 않은 까닭:** 고장 난 코드 머지가 전제이고, 같은 죽음이 옛 코드에도 있습니다. 고정 머리의 "끝없이 껐다 켜짐"을 "고장 코드 머지 때도"로 읽으면 판정이 달라질 수 있습니다.
- **급한 정도:** relay workflow 에서 tower.mjs 를 돌리는 것은 찾지 못했습니다. iMac 앞에는 아무도 없으므로 바로 발부를 권합니다.
- **권장:** 켜기 전에 자식 프로세스로 새 코드 import 확인, 그리고/또는 tower import 를 try/catch 해 갱신 루프는 살려 두기.

## nit
1. 고장 코드 머지 시 자력 회복 불가 (위 5).
2. `reset` 실패 회차에도 판정합니다. 성공한 회차에만 판정하면 됩니다.
3. (전부터) `scripts/ci-watch/install.sh` 는 `com.curiocity.ci-watch` 로 등록하는데 kickstart 는 `…ci-watch-web` 고정입니다. iMac 은 12-12 자동 재시작 기록(M1-1212-I)으로 보아 `-web` 으로 추정합니다(미검증). `launchctl list | grep ci-watch` 로 확인하세요.
4. relay CI 가 `scripts/test/` 를 돌리지 않습니다.

## 실제로 친 주요 명령
| 명령 | 종료 |
|---|---|
| `git -C ~/projects/curiocity-relay worktree add --detach ~/projects/curiocity-relay-wts/R0-1219-F origin/main` | 성공 |
| `git fetch origin M1-1219-E` · `git merge-tree --write-tree origin/main FETCH_HEAD` | 0 |
| 위 `node --test` 4회 | 1 (기존 실패 6) |
| `bash sim.sh` 계열 (s1 · s2 · s3, 세션 scratchpad) | 0 |
| `gh pr review 368 -R CuriocityDevAi/curiocity-relay --comment --body-file review.md` | 0 |

코드 수정 · commit · push · 머지는 하지 않았습니다. 워크트리에는 시험용 로컬 병합 커밋(detached)만 있습니다.

## 기술 선택
- 선택지: nit 1 을 (가) blocker 로 CHANGES · (나) 후속 일감으로 APPROVE
- 채택: (나)
- 이유: 고장 코드 머지가 전제이고 옛 코드에도 있는 위험이며, 머지를 막으면 iMac 은 옛 판에 계속 머뭅니다.

## 이연 순증감: +2 (새로 2 · 닫음 0)
- 새로: `reset` 실패 회차 판정(nit 2) · launchd 이름 불일치(nit 3).
- M1-1219-E 가 이미 센 2건(CI 미실행 · 고장 코드 회복)은 다시 세지 않았습니다.

## 미검증
- iMac 에서 실제 launchctl 로 다시 켜지는 것과 iMac 의 실제 launchd 이름
- 원래 간격(30초 · 5분) 그대로의 실행
- `reset` 이 제한 시간에 걸려 반만 바뀌는 상황

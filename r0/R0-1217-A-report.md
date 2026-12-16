R0-1217-A · relay #309 · CHANGES · blocker 2 · nit 7 · 본 head 3830763bb2bb03898533c17bea7fc9b70392233b

**쉬운 말 결론**
1. 아직 켜면 안 된다. 감시 장치가 일감을 올린 직후, 기록을 남기기 전에 죽으면 다음다음 차례에 같은 실패 케이스로 일감이 하나 더 생긴다(재현함). 고치는 데는 몇 줄이면 된다.
2. `ds watch off`와 OFF 파일로는 확실히 꺼진다. 채널도 relay도 안 건드리고 상태 파일도 안 쓴다(직접 확인). 하지만 `launchctl unload`는 Air가 재부팅되면 다시 켜진다. 끄는 법 ③을 `--remove`(또는 `unload -w`)로 바꿔 적어야 한다.
3. 공개 relay에는 Kyu 말풍선 원문(전화번호만 가림), 화면 이름, testid, 채널 커밋 sha가 실린다. 사진·trace·자격 증명은 실리지 않는다. 오케가 손으로 내는 일감도 원문을 이미 싣고 있어서 blocker로 보지 않았다. 대신 2단계에서 "relay에는 id만 두고 원문은 Air 채널에서 읽기"를 제안했다.

- 멈춘 곳: 없음
- 사고 1건(정리함): 첫 `gh pr review 309`를 POS 워크트리에서 실행해 **CuriocityDevAi/agilo-medusa-pos-fork#309**에 리뷰가 잘못 올라갔다. 지울 수 없어서 본문을 "잘못 올림 · relay#309 리뷰 · 무시"로 바꿨다(review id 6379378515). 같은 리뷰를 relay에 다시 올렸다.

## PR 리뷰
- https://github.com/CuriocityDevAi/curiocity-relay/pull/309#pullrequestreview-6379382537 (COMMENT · 첫 줄 `판정: CHANGES` · 같은 계정이라 REQUEST_CHANGES 불가)

## blocker
- **B1 멱등(다)**: push는 성공했는데 상태를 저장하기 전에 중단되면 → 다음 차례 0건 → **그다음 차례에 같은 FC의 말풍선으로 새 일감(M2-1217-A)이 생긴다**. 원인은 `sim-channel-watch.mjs:263`이 relay 로그에서 찾은 FC id만 seen에 넣고 말풍선 id는 넣지 않는 것이다. 로그(`:278`)에도 FC id만 적힌다. 고칠 방법: seen에 `it.ids`를 모두 넣고, 로그에도 말풍선 id를 적는다.
- **B2 끄는 법 ③**: `launchctl unload <plist>`(-w 없이)는 plist가 LaunchAgents에 남아 있어서 재로그인·재부팅 때 다시 load된다(macOS 동작 · 실기 미검증). 고칠 방법(문서만): ③을 `sim-channel-watch-install.sh --remove`나 `unload -w`로 바꾸고, ①②(OFF 파일)를 1순위로 적는다.

## 1번 끄는 법 3종 표
| 끄는 법 | 채널 fetch | relay 쓰기 | 상태 파일 |
|---|---|---|---|
| `ds watch off` (`bash scripts/ds.sh watch off`) | 0 ✔ (git 감싸개 로그 0줄 · 채널 clone HEAD 22bcea6→22bcea6) | 0 ✔ (relay 커밋 2→2) | 0 ✔ (mtime 그대로 · lock 없음) |
| OFF 파일 · launchd 앞머리 bash | 0 ✔ (plist `-c` 명령을 가짜 HOME으로 실행 → 출력 "" · exit 0 · node 미호출) | 0 ✔ | 0 ✔ |
| 도는 중에 OFF 생김 | 이미 fetch함 | 0 ✔ (push 직전 재확인 `:294`) | 0 ✔ · on 뒤 이어서 1건 ✔ |
| `launchctl unload` / `--remove` | 미검증 (launchd load 금지) | 미검증 | 미검증 · ③은 재부팅 뒤 되살아남 = B2 |
- plist: StartInterval 120 · RunAtLoad · 로그 `~/.hub-runner/sim-watch.log` · 실행 `/opt/homebrew/bin/node ~/.peer-watch-relay/scripts/sim-channel-watch.mjs run` · OFF 확인은 bash 앞머리와 node(`:242`) 두 곳에 있다 ✔

## 2번 멱등 4경우 표
| 경우 | 결과 |
|---|---|
| (가) 두 번 연속 | 1건 ✔ (2회차 idle) |
| (나) push 거절(pre-receive exit 1) 뒤 다시 | 1건 ✔ · 거절 때 상태 안 적음 ✔ |
| (다) push 성공 · 상태 저장 전 중단 | **2건 ✖ = B1** |
| (라) 상태 파일 삭제 | 중복 0 ✔ · 다만 그 사이 들어온 새 항목이 조용히 유실된다(init이 다시 baseline으로 잡음 · nit) |
- relay 로그 대조는 fetch+reset 뒤 최신을 본다 ✔ · 잠금은 겹친 실행을 막는다(PR 시험) ✔. mkdir와 pid 쓰기 사이에 경합 창이 있다(nit · launchd는 같은 Label을 겹쳐 띄우지 않음).

## 3·4번
- 처음 켜기: 옛것과 c268·5e5e는 baseline · 일감 0 ✔ · 처음 켠 뒤 옛 FC에 늦게 붙은 말풍선은 1건(fail-issue) ✔
- 상한: 8건이 3·3·0·0·(1시간 뒤)2로 나가 8건 모두 빠짐없이 나감 ✔ · alerts 2줄(회당 1 · 시간당 1 · 같은 시간에 반복 없음) ✔

## 5번 ID 충돌 판정과 제안
- 남은 큐 판정은 러너 `pickNext`(`hub-runner.mjs:291` · `!claim || issued`)와 같다 ✔ · R0는 제외된다 ✔
- 감시 장치가 fetch한 뒤 오케가 같은 ID를 push하면 → 감시 장치 push가 non-ff로 거절되고 throw → 상태를 안 적음 → 다음 차례에 `M0-1217-B` ✔ (덮어쓰지 않음)
- 반대 순서(감시 장치가 먼저 push)면 → 오케 push가 거절되고 `pull --rebase`가 add/add 충돌로 멈춤 ✔ (덮어쓰지 않음)
- 오케가 UTC 날짜(1216)를 쓰면 ID는 겹치지 않는다. 러너는 1216을 먼저 집는다.
- 순서 꼬임(nit): 러너가 `localeCompare`로 정렬해서 `AA < B < Z`가 된다. Z→AA로 넘어가면 AA를 먼저 집는다.
- 제안: 오케 발부 절차에 "push 거절이나 rebase 충돌이 나면 다시 fetch해서 다음 알파벳으로" 한 줄을 넣는다. 러너 정렬을 (길이, 글자) 순으로 바꾸는 것은 별도 일감으로 한다.

## 6번 템플릿
- `tail.md`와 발부 파일의 상시 조항을 글자 diff로 비교: 차이 0 ✔ · 머리 7줄 · `왕복:`은 러너가 파싱하는 첫 10줄 안(6줄째) ✔
- 원문은 줄 단위 `> ` 인용으로 그대로 실린다. 단 원문에 `{{HUB}}` 같은 글이 있으면 치환된다(nit · `:170`)
- maskPhones가 가리는 것: 0812 띄어쓰기·하이픈 · +62 · 62 점 구분 · 괄호 · 띄어쓴 숫자 · 전각 숫자 ✔ · 한국형 `010-1234-5678`은 그대로 실린다(nit · e2e 일감 파일로 확인)

## 7번 공개 노출 판정과 대안
- 실린다: 말풍선 text·expected 원문(번호만 가림 · 손님 이름 같은 글은 그대로) · where · 케이스 name/flow · fork sha · screen_id · testid · 채널 파일 경로 · 채널 커밋 sha
- 안 실린다: 사진 .webp 경로와 내용 · trace.jsonl · 토큰 ✔ (원격 주소는 토큰 없는 https · 작성자는 sim-watch-bot@curiocity.local · 실패 메시지는 로컬 로그에만 남음)
- 판정: blocker 아님. 오케가 손으로 낸 `queue/m1/M1-1216-B.md`도 원문을 공개 relay에 인용하고 있어서, 새로 생기는 노출이 아니다.
- 대안(2단계): relay 일감에는 id·커밋 sha·종류·화면 id만 둔다. 허브가 Air의 `$AO_HOME/channel`에서 원문을 읽고, 리포트에는 요약만 적는다.

## 8번 시험 합계 (실제로 친 명령)
| 명령 | 종료 · 합계 |
|---|---|
| `node --test scripts/__tests__/sim-channel-watch.test.mjs` (worktree `~/projects/curiocity-relay-wts/R0-1217-A` · head 3830763) | exit 0 · 25 pass / 0 fail |
| `node --test scripts/__tests__/ds.test.mjs` | 26 pass / 0 fail |
| `node --test --test-concurrency=1 review.test.mjs` (리뷰어 재현 12개 · scratchpad · 리포에 안 넣음) | 11 pass / 1 fail = B1 재현 |
| `bash e2e.sh` (가짜 채널 bare + 가짜 relay bare · 실제 CLI · scratchpad) | 1 init 2개 baseline · 2 새 3건 → M0-1217-A/M2-1217-A/M1-1217-A · 3 재실행 "새 항목 없음" relay 2→2 · 4 `ds.sh watch off` → run "꺼져 있음" relay 2→2 · 채널 HEAD 그대로 · state mtime 그대로 · 5 on → M0-1217-B 1건 · 모두 exit 0 |
| `gh pr review 309 -R CuriocityDevAi/curiocity-relay --comment` | rc 0 |
- 로그 경로: `/private/tmp/claude-501/s/874615206210/scratchpad/{review.test.mjs,e2e.sh,review.md,sample-task.md}` (임시 폴더라 지워질 수 있음 · 정본은 PR 리뷰)
- 미검증: 실제 launchd load/unload/재부팅 동작 · 실제 GitHub 채널/relay push(자격 증명) · 텔레그램으로 끄기(기능 없음 · nit 7)

## 지킨 것
- 코드 수정 0 · 실제 채널·relay main 쓰기 0 · launchd load 0 · 실제 queue/ledger 생성 0 · 러너 폴더에는 `git fetch`(원격 추적 ref)만 함 · 전화번호는 가짜만 사용
- 리포트는 이 파일에만 쓰고 push하지 않았다(러너가 올림 · 실행 지시의 경로 우선 문구에 따라 relay 뼈대 push는 생략)

## 이연 순증감: 0
- 새로 미룬 것 0 (B1·B2와 nit는 작성자 몫 · 제안만 함) · 이번에 끝낸 미룬 것 0

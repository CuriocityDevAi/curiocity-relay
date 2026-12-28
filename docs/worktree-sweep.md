# 끝난 폴더 치우기 (M2-1219-EL) — 지우기가 켜져 있다 (2026-12-25 부터)

허브는 일마다 작업 폴더(git worktree)를 새로 만든다. 아무도 안 치워서 15일에 660개가 쌓였다.
`scripts/worktree-sweep.mjs` 가 끝난 폴더를 골라 준다. **기본은 세기만** 하고, `--apply` 를 붙여야 지운다.

```bash
node scripts/worktree-sweep.mjs           # 치울 수 있는 폴더와 GB. 아무것도 안 지움
node scripts/worktree-sweep.mjs --kept    # 남긴 폴더도 까닭과 함께
node scripts/worktree-sweep.mjs --keep-approved   # 승인 대본을 담는다면 몇 개가 되나. 세기만 하고 담지도 않음
```

## Kyu 가 읽을 규칙

1. 지우기는 켜져 있다. Kyu 가 켜라고 해서 2026-12-25 에 켰다. 날마다 04:40(Air 시계)에 돈다. 디스크 알림도 켜져 있다.
2. 끝난 일감 폴더만 치운다. 이틀 안에 썼거나, 쓰는 중이거나, PR 이 열려 있으면 남긴다.
   - 끝난 폴더는 이틀 대신 **두 시간**만 기다린다. Kyu 가 2026-12-28 에 맡겼다.
   - 끝난 폴더 = 일감 기록이 `done` 이고, PR 이 머지됐거나 닫힌 채 열린 묶음 PR 에 들어 있는 폴더. 묶음 PR 이 아직 열려 있어도 치운다.
   - 허브가 아직 도는 일감, 닫혔는데 묶음에 안 들어간 가지는 끝난 폴더가 아니다. 이틀 규칙으로 돌아간다.
3. GitHub 에 없는 것이 하나라도 들어 있으면 남긴다. 고친 파일 · 새 파일 · 숨은 파일 · 커밋 모두. 예외는 둘이다.
   - 다시 받는 부품 폴더(`node_modules` · `.next` · `.medusa` · `.husky/_`)는 있어도 치운다.
   - 가지에서 빠진 옛 커밋은, 이 기계의 가지 기록에 남아 있으면 GitHub 에 없어도 치운다.
4. 확인이 안 되거나 중간에 끊기면 남긴다.
5. 설계심 승인 대본이 든 폴더는 원래 남긴다. 그래서 폴더가 계속 쌓인다.
6. `--keep-approved` 를 붙이면 대본을 `~/.hub-runner/kept-approved/<폴더 이름>/` 에 먼저 담는다.
7. 담은 것이 원본과 똑같은지 확인한 뒤에만 폴더를 치운다. 못 담았거나 다르면 남긴다.
8. 보관 자리에 이미 다른 내용이 있으면 덮어쓰지 않고 폴더를 남긴다. 보관한 대본은 이 장치가 지우지 않는다.
9. 하루에 100개까지만 치운다. 남은 것은 다음 날 치운다.
10. 치운 폴더는 목록에 적어 둔다. 목록에 못 적으면 그 폴더는 남긴다.

## 치우는 규칙 — 모두 맞아야 한다

| 조건 | 어떻게 보나 |
| --- | --- |
| 일감 폴더다 | 이름이 `M2-1219-EL` 꼴. `hub-m2` 같은 상주 폴더와 리포 본체는 처음부터 뺀다 |
| 고친 파일 0 · 안 올린 파일 0 | `git status`. git 이 안 보게 표시해 둔 파일, 합치다 만 상태도 남긴다 |
| 숨은 파일 0 | git 이 무시하는 파일도 센다. `node_modules` · `.next` · `.medusa` · `.husky/_` 만 괜찮다(도구가 다시 만든다). `--keep-approved` 면 보관을 확인한 `sim/verify/approved/*.spec.mjs` 도 |
| 커밋이 GitHub 에 있다 | 그때 GitHub 에 물어본 가지나 PR 로 이어져야 한다. 가지 없이 만든 커밋이 그 폴더의 기록에만 있어도 남긴다 |
| 열린 PR 이 아니다 | 가지 이름 · 폴더 이름 · 커밋으로 본다. 열린 PR 이 담은 커밋이어도 남긴다. 다만 끝난 폴더는 이 이유로는 남기지 않는다 |
| 이틀 넘게 안 썼다 (끝난 폴더면 두 시간) | 폴더 안 파일과 git 기록의 고친 시각. `node_modules` 속은 안 본다. 끝난 폴더 = 아래 셋이 다 맞을 때. ① 러너 폴더의 `status/claims/<폴더 이름>.json` 이 `done` ② 끝난 PR 의 마지막 커밋이 폴더의 지금 커밋과 같음 ③ 그 PR 이 머지됐거나, 그 커밋이 열린 PR 에 들어 있음. 하나라도 못 읽으면 이틀 |
| 쓰는 프로세스 0 | `lsof` 와 `ps`. 자동 실행(LaunchAgents)에 적힌 폴더도 남긴다 |
| 빌려주는 폴더가 아니다 | 다른 곳의 바로가기가 이 안을 가리키거나, 안에 다른 작업 폴더가 있으면 남긴다 |

- **확인하지 못하면 남긴다.** GitHub 가 답이 없거나, 폴더나 자동 실행 파일을 못 읽거나, 훑는 명령(`find` · `lsof`)이 중간에 끊기면 지우지 않는다.
- 지우기 직전에 폴더마다 처음부터 다시 확인한다. 바로가기 목록은 5분까지, 끝난 PR 목록은 그날 처음 받은 것을 다시 쓴다. 일감 기록과 열린 PR 은 매번 새로 읽는다.
- 지우는 길은 `git worktree remove` 하나다. 억지로 지우는 옵션은 쓰지 않는다. 그 사이 새 파일이 생기면 git 이 거절한다.
- 가지(branch)는 지우지 않는다.
- 하루 수는 Air 시계의 날짜로 센다. 같은 날 여러 번 돌려도 합쳐서 100개까지다.

## 되살리기

치운 폴더는 `~/.hub-runner/worktree-sweep-removed.ndjson` 에 한 줄씩 있다: `{day, at, state, path, repo, head, branch, approved}`.
`removing` 은 지우기 직전에 적은 줄, `kept` 는 그 뒤 git 이 거절해 남은 폴더다.

```bash
grep M2-1219-EL ~/.hub-runner/worktree-sweep-removed.ndjson
git -C <repo> worktree add <path> <branch>    # branch 가 null 이면 --detach <path> <head>
cp ~/.hub-runner/kept-approved/<폴더 이름>/*.spec.mjs <path>/sim/verify/approved/    # approved 가 1 이상일 때
```

그 사이 가지에 커밋이 더 쌓였으면 `head` 가 치울 때의 커밋이다.

**남는 틈**: 마지막 확인과 지우기 사이(1초 안쪽)에 *git 이 무시하는* 파일이 새로 생기면 git 도 막지 못한다. 다른 사용자의 프로세스와, 바로가기 말고 설정 파일에 글자로 적힌 경로는 못 본다. `node_modules/.pnpm` 속이나 훑는 뿌리 밖에 있는 바로가기도 못 본다.

**보관이 반만 됐을 때**: 담다가 끊기면 보관 자리에 반쪽 파일이 남고, 그 폴더는 계속 남는다(까닭 `보관 자리에 다른 내용이 있음`). 사람이 반쪽 파일을 보고 지우면 다음번에 다시 담는다.

**날마다 돌 때**: 설치 스크립트의 `apply` 는 `--apply --keep-approved --report` 를 붙인다. 승인 대본을 먼저 보관하고, 결과 한 줄을 허브 상태에 쓴다.

## 켜는 법 (Air 에서 · 머지되고 5분 뒤)

```bash
cd ~/.peer-watch-relay
bash scripts/worktree-sweep-install.sh disk     # 한 시간마다 디스크 여유 보기. 지우지 않음
bash scripts/worktree-sweep-install.sh count    # 날마다 04:40 세기만
bash scripts/worktree-sweep-install.sh apply    # 날마다 04:40 지우기 · 승인 대본 보관
```

04:40 은 Air 시계(자카르타 시간)다. 한국 시간으로 06:40.

기록: `~/.hub-runner/worktree-sweep.log` · `~/.hub-runner/disk-watch.log`

## 끄는 법

```bash
bash ~/.peer-watch-relay/scripts/worktree-sweep-install.sh off      # 둘 다 끔
bash ~/.peer-watch-relay/scripts/worktree-sweep-install.sh status   # 켜졌나 · 마지막 한 줄
```

## 디스크 여유 알림

여유가 15GB 아래면 허브 상태(`runner-status` 가지)의 `disk-low.json` 에 한 줄 쓴다: `{at, low, free_gb, msg}`.
여유가 돌아오면 `low:false` 로 한 번 고친다. GitHub 에는 러너의 다음 상태 보고에 같이 실린다. 러너가 멈춰 있으면 안 올라간다.

## 날마다의 결과 한 줄

`apply` 로 켜면 같은 자리의 `worktree-sweep.json` 에 쓴다: `{at, ok, removed, left, kept, free_gb, msg}`.
`msg` 에 치운 수 · GB · 못 치운 까닭이 들어간다. 도중에 멈춰도 `ok:false` 한 줄을 쓴다. 폴더 경로는 넣지 않는다(공개 저장소).

## 시험

`node --test scripts/__tests__/worktree-sweep.test.mjs` — 지어낸 임시 리포에서만 돈다. macOS 에서 돌린다(`lsof` · `find` 옵션이 맥 것).

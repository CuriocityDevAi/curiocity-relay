# 끝난 폴더 치우기 (M2-1219-EL) — 지금은 꺼져 있다

허브는 일마다 작업 폴더(git worktree)를 새로 만든다. 아무도 안 치워서 15일에 660개가 쌓였다.
`scripts/worktree-sweep.mjs` 가 끝난 폴더를 골라 준다. **기본은 세기만** 하고, `--apply` 를 붙여야 지운다.

```bash
node scripts/worktree-sweep.mjs           # 치울 수 있는 폴더와 GB. 아무것도 안 지움
node scripts/worktree-sweep.mjs --kept    # 남긴 폴더도 까닭과 함께
```

## 치우는 규칙 — 모두 맞아야 한다

| 조건 | 어떻게 보나 |
| --- | --- |
| 일감 폴더다 | 이름이 `M2-1219-EL` 꼴. `hub-m2` 같은 상주 폴더와 리포 본체는 처음부터 뺀다 |
| 고친 파일 0 · 안 올린 파일 0 | `git status`. git 이 안 보게 표시해 둔 파일, 합치다 만 상태도 남긴다 |
| 숨은 파일 0 | git 이 무시하는 파일도 센다. `node_modules` · `.next` · `.medusa` · `.husky/_` 만 괜찮다(도구가 다시 만든다) |
| 커밋이 GitHub 에 있다 | 그때 GitHub 에 물어본 가지나 PR 로 이어져야 한다 |
| 열린 PR 이 아니다 | 가지 이름 · 폴더 이름 · 커밋으로 본다 |
| 이틀 넘게 안 썼다 | 폴더 안 파일과 git 기록의 고친 시각. `node_modules` 속은 안 본다 |
| 쓰는 프로세스 0 | `lsof` 와 `ps`. 자동 실행(LaunchAgents)에 적힌 폴더도 남긴다 |
| 빌려주는 폴더가 아니다 | 다른 곳의 바로가기가 이 안을 가리키거나, 안에 다른 작업 폴더가 있으면 남긴다 |

- **확인하지 못하면 남긴다.** GitHub 가 답이 없거나 폴더를 못 읽으면 지우지 않는다.
- 지우기 직전에 폴더마다 처음부터 다시 확인한다. 바로가기 목록만은 5분까지 다시 쓴다.
- 지우는 길은 `git worktree remove` 하나다. 억지로 지우는 옵션은 쓰지 않는다. 그 사이 새 파일이 생기면 git 이 거절한다.
- 가지(branch)는 지우지 않는다. 되살리기: `git worktree add <폴더> <가지>`.

**남는 틈**: 마지막 확인과 지우기 사이(1초 안쪽)에 *git 이 무시하는* 파일이 새로 생기면 git 도 막지 못한다. 다른 사용자의 프로세스와, 바로가기 말고 설정 파일에 글자로 적힌 경로는 못 본다.

## 켜는 법 (Air 에서 · 머지되고 5분 뒤)

```bash
cd ~/.peer-watch-relay
bash scripts/worktree-sweep-install.sh disk     # 한 시간마다 디스크 여유 보기. 지우지 않음
bash scripts/worktree-sweep-install.sh count    # 날마다 04:40 세기만
bash scripts/worktree-sweep-install.sh apply    # 날마다 04:40 지우기 — Kyu 가 규칙을 보고 켜라고 한 뒤에만
```

기록: `~/.hub-runner/worktree-sweep.log` · `~/.hub-runner/disk-watch.log`

## 끄는 법

```bash
bash ~/.peer-watch-relay/scripts/worktree-sweep-install.sh off      # 둘 다 끔
bash ~/.peer-watch-relay/scripts/worktree-sweep-install.sh status   # 켜졌나 · 마지막 한 줄
```

## 디스크 여유 알림

여유가 15GB 아래면 허브 상태(`runner-status` 가지)의 `disk-low.json` 에 한 줄 쓴다: `{at, low, free_gb, msg}`.
여유가 돌아오면 `low:false` 로 한 번 고친다. GitHub 에는 러너의 다음 상태 보고에 같이 실린다. 러너가 멈춰 있으면 안 올라간다.

## 시험

`node --test scripts/__tests__/worktree-sweep.test.mjs` — 지어낸 임시 리포에서만 돈다. macOS 에서 돌린다(`lsof` · `find` 옵션이 맥 것).

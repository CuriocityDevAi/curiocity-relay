M1-1217-N · fork #365 APPROVE blocker 0 nit 2 · 본 head ffdba56ffbd2de559405f70b792168e0bb227b40

쉬운 말 결론
1. 진짜 빨강이 이제 PR 을 막나: **막는다.** `set +e` 고침으로 본체가 빨강(종료 1)이면 ❌ failure 가 된다. 환경 오류(2)와 길 0개(4)는 중립, 초록(0)은 ✅ 이다. Air bash 3.2 에서 yml 본문을 그대로 돌려 확인했다. `set +e` 를 빼면 어설션이 빨강(28/33)으로 잡는다.
2. 토큰이 PR 코드에 안 닿나: **채널 토큰은 안 닿는다.** 토큰은 준비 스텝 안에서만 쓰이고, `GITHUB_ENV` · 채널 사본 · 로그 어디에도 남지 않는다(실측). 정리 스텝이 채널 폴더를 지우고, 남의 저장소 PR 에서는 돌지 않는다. 단, 같은 저장소의 GitHub 기본 토큰(GH_TOKEN)은 빌드 스텝까지 닿는다. 이건 nit 로 남겼다.
3. 머지 전 오케/Kyu 설정: **필수는 아니다.** iMac 사본(`~/projects/pos-m3` + Playwright · `~/projects/storeport`)과 `SIM_CHANNEL_TOKEN` 이 없으면 체크는 "⏹ 러너 설정 필요" 중립으로 끝나 PR 을 막지 않는다(실행 확인). 다만 설정 전에는 이 장치가 아무것도 지키지 않으니, 머지 뒤 첫 PR 전에 해 두기를 권한다.

막힌 것: 없음.

## 리뷰
- 주소: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/365#pullrequestreview-6383482885 (COMMENTED · commit ffdba56ffbd2de559405f70b792168e0bb227b40 · 본문 첫 줄 `판정: APPROVE` · 같은 계정이라 COMMENT)
- 올리기 전 두 번 확인했다.
  - `gh repo view` → CuriocityDevAi/agilo-medusa-pos-fork
  - `gh pr view 365 --repo CuriocityDevAi/agilo-medusa-pos-fork` → 365 M2-1217-E ffdba56…
  - 올린 뒤 주소가 `agilo-medusa-pos-fork/pull/365` 인 것을 확인했다.
- 시작할 때 head 는 ffdba56ffbd2de559405f70b792168e0bb227b40 였고, 리뷰 동안 바뀌지 않았다.

## REQ 별 결과
1. 앞 blocker 는 고쳐졌다.
   - 재생 스텝 → 결과 스텝을 `/bin/bash --noprofile --norc -e -o pipefail`(3.2.57)로 이어 돌렸다(가짜 본체).

     | 본체 종료 | 재생 스텝 | rc | 머리 |
     |---|---|---|---|
     | 1 (빨강 1) | 0 | 1 | ❌ 빨강 |
     | 1 (빨강 0 · 재생 불가 1) | 0 | 1 | ⏹ 재생 불가 길만 있음 |
     | 2 | 0 | 2 | ⏹ 환경 오류 |
     | 4 | 0 | 4 | ⚠ 지키는 길 0개 |
     | 0 | 0 | 0 | ✅ |

   - 망가뜨려 보기(scratch 사본 · 커밋 없음): `set +e` 를 빼면 `node scripts/m2-1217-e-assertions.mjs` → 28/33 · 종료 1. `|| true` 를 빼면 32/33.
   - relay main 8eb2729 `run.mjs:240-243` 은 종료 1 이면 늘 `결과:` 줄을 찍는다. 그래서 진짜 빨강은 failure 로 간다.
2. 새 nit(gh 실패)는 고쳐졌다. 가짜 gh(항상 exit 1) + PR · CHECK_ID 를 넣고, 결과 줄이 있는 경우 7가지를 돌렸다. 모두 결과 스텝 0 이고 머리도 그대로였다.
3. 앞 nit 2(시크릿)는 고쳐졌다. 준비 스텝을 bash 3.2 로 가짜 토큰을 넣고 돌렸다. 준비 안 됨 / 준비됨(로컬 채널 file://) 두 경우 모두:
   - 종료 0
   - `GITHUB_ENV` 에는 `CHANNEL_DIR=` 만 있고, 토큰 · base64 값이 없다.
   - 채널 `.git/config` 와 stdout 에 토큰 원문이 없다.
   - 정리 스텝이 `channel-<run>` 을 지운다.
   - 남의 저장소 PR 은 `head_repository.full_name == github.repository` 조건으로 막힌다.
4. 시험(Air):
   - `actionlint -config-file .github/actionlint.yaml -shellcheck "" .github/workflows/*.yml` (v1.7.12 를 scratch 에 받음) → 종료 0 · 출력 0줄
   - `node scripts/m2-1217-e-assertions.mjs` → **33/33 · 종료 0**
   - `bash scripts/sim-replay.sh --fork-sha ffdba56ffbd2de559405f70b792168e0bb227b40 --strict --wait 600 --out <scratch>/replay-out` (relay main 8eb2729 · `~/projects/curiocity-relay-wts/M1-1217-N` detached worktree · 끝나고 제거) → **종료 0**
     - 현금 5d94d2010f 초록 30초 · QRIS df5b9bb95c 초록 24초
     - 빨강 0 · 재생 불가 0 · 전체 80초
     - 로그: /private/tmp/claude-501/s/441282335975/scratchpad/replay.log
   - PR CI(head ffdba56): route×2 · actionlint · lint · assertions · flow-tests · unit-tests · playwright 는 success, heavy-cloud 는 skipped.
   - `git merge-tree --write-tree origin/master ffdba56` → 종료 0 · 충돌 없음 (트리 a65eba5)
5. 머지 전 설정: 결과 스텝을 `PRE_OK=false` 와 `PRE_OK=''` 로 돌렸다. 둘 다 종료 0 이고, 머리 `⏹ 재생 안 함 — 러너 설정 필요` · 체크 PATCH 가 neutral 이었다. **머지 전 필수 아님.**

## 그 밖의 blocker 후보 확인 — 해당 없음
- CI 가 success 일 때만 돈다.
- timeout 40분 + `--wait 600` 으로 heavy 러너를 무기한 붙잡지 않는다.
- concurrency 가 `heavy-curiocity-mac-fork` 밖에 있어 e2e-cd-pos 대기분을 밀어내지 않는다.
- ci-summary 는 sim-replay 제외 1줄만 바뀌었다(머리 무변경).
- 코멘트는 봇이 단 것 + `<!-- sim-replay -->` 표지로만 고쳐 쓴다(사람 코멘트 안 덮음).

## nit (후속 · 머지 막지 않음)
1. 결과 스텝 217줄 `grep -E '^결과: |^🔴|^⚠|^✗' "$log" | tail -5 | sed …` 은 `-e -o pipefail` 아래에 있다. 로그에 맞는 줄이 없으면 이 줄에서 스텝이 죽고, API 체크는 `in_progress` 로 남는다.
   - 실측: 평문 exit 1 · exit 2, 빈 로그에서 결과 스텝이 종료 1.
   - 이런 로그가 나오는 때: 취소(130 · 143 · 129), node 의 잡히지 않은 예외.
   - 진짜 빨강(결과 줄 있음)은 영향이 없다. 중립이나 초록으로 덮이지도 않는다.
   - 고침: `|| true` 와 어설션 1개.
2. job `env:` 의 `GH_TOKEN`(GITHUB_TOKEN · checks/pull-requests write)이 PR 코드 빌드 스텝까지 닿는다.
   - 같은 저장소 작성자만 돌리고 그들은 이미 push 권한이 있다. 저장한 시크릿도 아니다. 그래서 nit 로 두었다.
   - 권장: `PR 찾기` 스텝과 결과 스텝 env 로만 옮긴다.

## 선택지 · 채택 · 이유
- nit 2 를 A) blocker 로 볼지, B) nit 로 볼지 → **B 채택**.
- 이유: 고정 머리의 "시크릿이 PR 코드 빌드에 닿음"은 이 PR 의 저장된 채널 토큰(nit 2 이력)을 가리킨다. 자동 GITHUB_TOKEN 은 같은 저장소 작성자에게 새 권한을 주지 않는다. 남의 저장소 PR 은 막혀 있다.

## 미검증
- iMac 에서 실제 workflow_run 실행. 머지 뒤에만 가능하고, 수동 실행은 금지라 하지 않았다.

## 이연 순증감
- 끝낸 미룬 것 0. 앞 nit 2 와 새 gh nit 은 M2-1217-P 가 이미 끝냈고, 이번은 확인만 했다.
- 새로 미룬 것 2 (nit 1 결과 스텝 217줄 pipefail · nit 2 GH_TOKEN 범위)
- **순증감 +2**

## 기타
- 코드 수정 · 커밋 · push 없음(리뷰만). 저장소 시크릿 · 러너 · iMac · 워크플로 실행은 건드리지 않았다.
- 시험은 scratch 사본(git archive)과 HOME=임시 폴더에서만 돌렸다. relay worktree `M1-1217-N` 과 로컬 가지는 다 쓴 뒤 지웠다.

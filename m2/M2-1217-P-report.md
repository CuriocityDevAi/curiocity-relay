M2-1217-P · 착지 · fork PR #365 새 head ffdba56 · 빨강이 중립으로 덮이던 것 고침 · 어설션 33/33

**쉬운 말 결론**
1. POS PR 재생이 진짜로 깨져도(빨강) 그동안은 "판정 못 함"(PR 을 막지 않는 중립)으로 떴다. 한 줄(`set +e`)을 넣어 이제는 빨강이면 ❌ 빨강으로 PR 을 막는다.
2. 그 밖에 GitHub 조회가 실패해도 결과 단계가 죽지 않게 했다. 채널 비밀 토큰은 이제 PR 코드를 빌드하는 단계에 닿지 않는다(앞 리뷰 nit 2도 고침).
3. 시험 7개를 새로 넣었다. 고치기 전 코드에서는 7개 모두 빨강, 고친 뒤 33/33 통과. 이 Air 에서 실제 재생해 보니 현금 · QRIS 모두 초록이고 PR CI 도 모두 초록. 머지는 안 함(R0 재리뷰 뒤 오케가 함).

막힌 것: 없음.

## 바뀐 것 (fork `M2-1217-E` · 커밋 ffdba56 · 고정 머리의 파일 2개만)
- `.github/workflows/sim-replay.yml`
  - 재생 스텝 맨 앞에 `set +e` (blocker 1): `shell: bash` 는 `-e -o pipefail` 로 돌아서, 본체가 1/2/4 로 끝나면 파이프 줄에서 그대로 죽고 `rc` 가 빈 채로 남아 결과 스텝이 "판정 못 함"을 냈다.
  - 결과 스텝 `cid=$(gh … | head -1 || true)` (새 nit). 코멘트 PATCH/POST 가 실패하면 `|| echo …실패` 로 기록만 남긴다.
  - 앞 nit 2: `GIT_CONFIG_*` 를 `$GITHUB_ENV` 에 쓰던 것을 없앴다. 인증은 준비 스텝 안에서만 쓰고, 거기서 채널을 `$RUNNER_TEMP/channel-<run>` 에 `git clone --depth 1` 한 뒤 본체에 `--channel "$CHANNEL_DIR"` 로 넘긴다. 정리 스텝이 이 폴더도 지운다.
- `scripts/m2-1217-e-assertions.mjs` (+7개 · 26 → 33)
  - 재생 스텝과 결과 스텝을 이어서 `/bin/bash --noprofile --norc -e -o pipefail` 로 실제로 돌린다. exit 1 → rc=1 · ❌ 빨강 / exit 2 → rc=2 · 환경 오류 / exit 4 → rc=4 · ⚠ 지키는 길 0개.
  - `set +e` 가 들어 있는지 글자로 확인한다.
  - 가짜 gh(항상 exit 1)로도 결과 스텝이 0 으로 끝나고 머리가 ❌ 빨강인지 본다.
  - 채널 머리를 GITHUB_ENV 에 쓰지 않는지, `--channel` 로 넘기는지 확인한다.
- PR #365 본문에 "재리뷰 고침 (M2-1217-P · M0-1217-H CHANGES 2번째)" 절을 추가했다. 앞 절의 nit 2 줄은 "고침"으로 표시했고, "오케/Kyu 가 할 설정" 칸은 그대로 두었다.

## 실제로 친 명령 · 종료 코드 · 합계 (Air)
- `/bin/bash --version` → `GNU bash, version 3.2.57(1)-release (arm64-apple-darwin26)`
- 고치기 전(36d6816 + 새 어설션): `node scripts/m2-1217-e-assertions.mjs` → **26/33 · 종료 1**. 새로 넣은 7개가 모두 ✗ 로, 빨강을 확인했다.
- 고친 뒤(ffdba56): `node scripts/m2-1217-e-assertions.mjs` → **33/33 · 종료 0**
- 일부러 되돌려 확인:
  - `set +e` 만 빼면 28/33 (5개 ✗)
  - `|| true` 만 빼면 32/33 (gh 실패 1개 ✗)
  - 어설션이 두 고침을 각각 잡는다.
- `actionlint -config-file .github/actionlint.yaml -shellcheck "" .github/workflows/*.yml` → 종료 0. actionlint 는 v1.7.12 로, workflow-lint 와 같은 고정 버전을 임시 폴더에 받아서 썼다.
- relay main(8325e63) detached worktree `~/projects/curiocity-relay-wts/M2-1217-P` 에서 2번 돌렸다.
  - `bash scripts/sim-replay.sh --fork-sha ffdba56… --strict --wait 600 --out <임시>` → **종료 0** · 현금 5d94d2010f 초록(29초) · QRIS df5b9bb95c 초록(23초) · 빨강 0 · 재생 불가 0 · 104초
  - 워크플로 방식 그대로(채널 clone 뒤 `--channel <폴더>`) → **종료 0** · 초록 2 · 빨강 0 · 재생 불가 0 · 81초
  - 로그: `/private/tmp/claude-501/s/129081537721/scratchpad/replay.log` · `/private/tmp/claude-501/s/129081537721/scratchpad/replay2.log` (임시 폴더라 나중에 지워질 수 있음)
- PR CI(run 49945240570 · head ffdba56): actionlint · assertions(`m2-1217-e-assertions.mjs ... PASS`) · flow-tests · lint · playwright · route · unit-tests 모두 pass, heavy-cloud 는 skipping(평소대로). push 뒤 약 12분 만에 모두 초록.
- 미검증: 실제 PR 에서 workflow_run 으로 도는 sim-replay. 이 파일이 master 에 들어간 뒤 첫 PR 에서 확인해야 한다. 수동 실행은 금지라 하지 않았다.

## 선택지 · 채택 · 이유 (nit 2)
- A) 재생 스텝 `env:` 로만 좁히기 · B) 준비 스텝에서 채널을 받아 `--channel` 로 넘기기 · C) 남긴 것에 적기 → **B 채택**.
- A 는 토큰이 PR 코드를 빌드하는 재생 스텝 안에 그대로 남는다. B 는 relay 본체에 이미 있는 옵션만 쓰고, 토큰이 준비 스텝 밖으로 나가지 않는다.

## 이연 순증감
- 끝낸 미룬 것 1 (앞 nit 2: 채널 토큰 GITHUB_ENV 전파)
- 새로 미룬 것 0. nit 3 · 5 · 6 과 relay 결과 줄 문구 의존은 앞 절에 이미 있던 것이고, 이번에 건드리지 않았다.
- **순증감 −1**

## 기타
- 건드리지 않은 것: storeport · ci.yml · ci-summary.yml · e2e-cd-pos.yml · 저장소 설정/시크릿/러너 · relay main · 8094/8095. 재생은 자체 포트 8091 등에서 돌았다.
- relay worktree `~/projects/curiocity-relay-wts/M2-1217-P` 는 읽기 실행에만 썼다. 커밋 · push · PR 은 없다(로컬 가지만 있음 · 지워도 된다).

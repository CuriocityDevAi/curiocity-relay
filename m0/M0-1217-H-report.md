M0-1217-H · fork #365 CHANGES blocker 1 nit 3 · 본 head 36d68168c48c54c272ac151ab655d30e74218b39

쉬운 말 결론
1. 옛 bash 에서 이제 도나: 돈다. 앞에서 막히던 빈 배열 줄은 고쳐졌다(Air /bin/bash 3.2 로 확인 · 되돌리면 어설션이 빨강으로 잡음). Air 에서 실제로 다시 걸어 본 결과 현금 · QRIS 둘 다 초록.
2. 진짜 빨강을 중립으로 덮지 않나: **덮는다 — 이번 blocker.** 새로 넣은 "재생 불가만 → 중립" 판정 자체는 맞지만, 그보다 앞 단계(재생 스텝)가 본체가 0 이 아닌 값으로 끝나는 순간 GitHub 기본 `-e` 때문에 그 자리에서 죽어 결과 코드를 못 남긴다. 그래서 빨강 · 환경 오류 · 길 0개가 모두 "⏹ 판정 못 함"(중립)으로 표시된다. `set +e` 1줄로 고쳐짐(실측).
3. 머지 전 오케/Kyu 설정: iMac `~/projects/pos-m3`(+Playwright) · `~/projects/storeport` 사본 · 채널 읽기 권한(`SIM_CHANNEL_TOKEN` 또는 러너 자격 증명). 없으면 체크는 "⏹ 재생 안 함 — 러너 설정 필요" 중립으로 끝나 PR 을 막지 않음(실행 확인).

## 리뷰
- 주소: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/365#pullrequestreview-6382748985 (COMMENTED · commit 36d68168c48c54c272ac151ab655d30e74218b39 · 본문 첫 줄 `판정: CHANGES` — 같은 계정이라 COMMENT)
- 올리기 전 두 번 확인: `gh repo view` → CuriocityDevAi/agilo-medusa-pos-fork · `gh pr view 365` → 365 M2-1217-E 36d68168…; 올린 뒤 주소가 `agilo-medusa-pos-fork/pull/365` 인 것 확인.

## Blocker 1 — 재생 스텝이 `-e` 에 죽어 빨강이 중립으로 바뀜 (`sim-replay.yml:151-165`)
- `shell: bash` = `bash --noprofile --norc -e -o pipefail {0}`. 스텝은 `set -uo pipefail` 만 걸고 -e 를 끄지 않음 → 본체 종료≠0 이면 `bash … | tee` 가 pipefail 로 실패 → 스텝 즉시 종료 · `rc=` 미기록 → 결과 스텝 `RC=""` → `*)` "판정 못 함" neutral.
- 실측(Air /bin/bash 3.2.57, 스텝 본문 그대로, 가짜 본체):
  - exit 1(진짜 결과 줄 형식 · 빨강 1) → 스텝 종료 1 · outputs 없음 · 머리 `⏹ 판정 못 함 (종료 코드 없음 · 작업 failure)` ❌
  - exit 2 · exit 4 → 스텝 종료 2 · 4 · outputs 없음 ❌
  - `set +e` 1줄 추가본 → 종료 0 · rc=1 · 머리 `❌ 빨강 — 전에 되던 길이 깨짐` ✅ · 재생 불가만 줄 → `⏹ 재생 불가 길만 있음` ✅
- 어설션이 못 잡은 까닭: 재생 스텝 어설션의 가짜 본체가 늘 exit 0 · 결과 스텝 어설션은 RC 를 직접 주입. 가짜 본체 exit 1 → rc=1 출력 어설션 추가를 리뷰에 권장. 첫 커밋부터 있던 구멍(앞 리뷰 R0-1217-M 도 종료 0 재생만 봐서 놓침).
- 고정 머리 blocker 목록 "진짜 빨강(빨강 1+)을 중립으로 덮음" 에 해당.

## REQ 별 결과
1. 앞 blocker: `/bin/bash --noprofile --norc -e -o pipefail step.sh` → 빈 경우 종료 0 · 인자 7개 / `--break change` 종료 0 · 인자 9개 끝 `--break change` ✅. bare `"${extra[@]}"` 되돌림 → 스텝 `line 9: extra[@]: unbound variable` 종료 1 · `node scripts/m2-1217-e-assertions.mjs` 24/26 종료 1(✗ 평소 PR 스텝 · ✗ bare 배열) ✅ 잡음.
2. 중립 판정: relay main(2e2718a) `sim/core/replay/run.mjs:243` 결과 줄 `결과: <pinned> · 초록 N · 빨강 N · 재생 불가 N · 준비 …` = 워크플로 정규식(` · 빨강 0 · ` · ` · 재생 불가 [1-9]`)과 글자 그대로 일치 · 실제 재생 로그 결과 줄로도 확인. 비-case 모드 ready 길 색은 green/red 뿐 → "빨강 0 + 종료 1" = 재생 불가만 ✅. 빨강 1+ 는 failure 분기 ✅ — 단 blocker 1 때문에 실제로는 도달 못 함.
3. 작성자 필터 `github-actions[bot]` + 표지 startswith ✅ · 사람 코멘트 안 덮음.
4. 남긴 nit: nit 2(GIT_CONFIG 토큰이 GITHUB_ENV 로 퍼져 PR 코드 빌드 `sim-build-fork.mjs:196` env 까지 닿음) = fork PR 차단 · 같은 저장소 작성자 · 채널 읽기 전용이라 nit(권장: 채널 미리 받아 `--channel` 로 넘기기). nit 3 · 5 · 6 = 머지 막지 않음. 새 nit: 결과 스텝 `cid=$(gh api … | head -1)` 가 gh 실패 시 -e 로 죽음 → `|| true` 권장.
5. 시험: actionlint 1.7.12 `-config-file .github/actionlint.yaml -shellcheck "" .github/workflows/*.yml` → 종료 0 · 출력 0줄(git 없는 사본이라 config 경로 명시) · `node scripts/m2-1217-e-assertions.mjs` → 26/26 종료 0 · Air 재생 `bash scripts/sim-replay.sh --fork-sha 36d68168c48c --strict --wait 600 --out <scratch>/replay-out`(relay main 2e2718a 임시 worktree · 끝나고 제거) → 종료 0 · 현금 5d94d2010f 초록 31초 · QRIS df5b9bb95c 초록 23초 · 빨강 0 · 재생 불가 0 · 전체 79초 · 로그 /private/tmp/claude-501/s/744911325473/scratchpad/replay.log · PR CI: route×2 · lint · actionlint · assertions · unit-tests · flow-tests · playwright success · heavy-cloud skipped.
6. 러너 준비 안 됨: 결과 스텝 PRE_OK=false · 빈 값 둘 다 → `⏹ 재생 안 함 — 러너 설정 필요 (PR 을 막지 않음)` neutral ✅.
- 확인 통과(그 밖 blocker 후보): CI success 만 · fork PR 시크릿 차단 · timeout 40 + --wait 600 · heavy-curiocity-mac-fork 그룹 밖 · ci-summary sim-replay 제외 1줄(이번 커밋 무변경).
- 미검증: iMac 실제 workflow_run 실행(머지 뒤에만 가능 · 수동 실행 금지).

## 이연 순증감
- 새로 미룸 1(새 nit `cid` 파이프 `|| true`) − 끝낸 미룸 0 = **+1**
- 코드 수정 · 커밋 · push 없음(리뷰만). 시크릿 · 러너 · iMac · 워크플로 실행 무변경.

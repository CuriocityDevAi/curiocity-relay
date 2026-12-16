R0-1217-M · fork #365 CHANGES blocker 1 nit 6 · 본 head 37eecc125cc5828f62f7b31d74f2155702d9e96f

쉬운 말 결론
1. CI 초록 뒤에만 도나: 조건은 맞다(PR · success · 같은 저장소만). 그런데 iMac 의 bash 가 옛 버전(3.2)이라 지금 코드로는 재생 본체가 한 번도 실행되지 않고 늘 "판정 못 함"으로 끝난다 → 1줄 고치면 됨(그래서 CHANGES).
2. QRIS 헛빨강이 사라졌나: 사라졌다. #318 머지 뒤 relay main 으로 Air 에서 재생 → 현금 · QRIS 둘 다 초록(종료 0 · 106초).
3. 머지 전 오케/Kyu 설정: iMac `~/projects/pos-m3`(+Playwright) · `~/projects/storeport` 사본 · 채널 읽기 권한(러너 자격 증명 또는 시크릿 `SIM_CHANNEL_TOKEN`). 없으면 체크는 중립으로 끝나 PR 을 막지 않음(코드 sim-replay.yml:123-127 → 결과 스텝 PRE_OK 분기).

## 리뷰
- 주소: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/365#pullrequestreview-6382014518 (COMMENTED · commit 37eecc125cc5…) — 같은 계정이라 request-changes 가 막혀("Can not request changes on your own pull request") COMMENT 본문 첫 줄 `판정: CHANGES`.
- 리포/PR 두 번 확인: `gh repo view` → CuriocityDevAi/agilo-medusa-pos-fork · `gh pr view 365` → M2-1217-E 37eecc125cc5828f62f7b31d74f2155702d9e96f.

## Blocker 1 (고정 머리 목록 밖이지만 실측 재현이라 올림)
- `sim-replay.yml:156` `"${extra[@]}"` + `set -u` → 빈 배열일 때 bash 3.2 `extra[@]: unbound variable`. heavy 러너 `shell: bash` = `/bin/bash`(ci-summary 실행 로그로 확인, ci-box-fork-heavy-imac) = macOS 3.2.57.
- 결과: 모든 PR 체크 neutral "판정 못 함" · 재생 미실행 · job 이 failure 로 끝나 master 커밋에 빨간 job. 이 PR 의 workflow_run 은 머지 뒤에만 돌아 CI 로 못 잡음.
- 고침 제안 `${extra[@]+"${extra[@]}"}` — 3.2 에서 빈 경우/`--break change` 둘 다 rc=0 · 인자 정상 확인. 어설션 정규식도 통과.

## Nit 6
--strict 라 "재생 불가"(채널 쪽)도 failure · GIT_CONFIG 인증 머리가 GITHUB_ENV 로 이후 전 스텝에 퍼짐(같은 저장소 한정) · 러너 사본에 refs/pull/* 전부 fetch · 코멘트 찾기에 작성자 필터 없음 · 표의 스샷 칸이 러너 로컬 경로 · skip 된 workflow_run 도 같은 가지 그룹의 앞 재생을 취소.

## 확인 통과(blocker 후보 점검)
CI 빨강/취소 skip ✅ · fork PR 시크릿 차단(head_repository 조건) ✅ · heavy 무기한 점유 없음(timeout 40 · --wait 600) ✅ · heavy-curiocity-mac-fork 그룹 밖 ✅ · ci-summary 제외 1줄만(다른 집계 불변) ✅ · 환경 오류 = neutral ✅ · 기존 워크플로 무변경 ✅.

## 실제로 친 명령 · 종료 코드 · 합계 (scratch = /private/tmp/claude-501/s/267244805350/scratchpad/r0m, git archive 사본)
- `actionlint -shellcheck "" .github/workflows/*.yml` (v1.7.12 내려받음) → 0
- `node scripts/m2-1217-e-assertions.mjs` → 20/20 · 0
- (a) `conclusion == 'success'` 줄 삭제 → 19/20 `✗ CI 가 초록일 때만` · 1 ✅ 잡음 / (b) `2) conclusion=failure` → 19/20 `✗ 2 = 중립` · 1 ✅ 잡음 (둘 다 actionlint 는 0)
- 종료 코드 case 블록 `/bin/bash -u` 실행: 0 success · 1 failure · 2/3/4/127/빈값 neutral · PRE_OK=false neutral ✅
- 재생 스텝 본문 `/bin/bash --noprofile --norc -e -o pipefail`(가짜 sim-replay.sh): BREAK 없음 → `unbound variable` 종료 1 · rc 미출력 ❌ / 고친 줄 → 0
- 재생(relay worktree ~/projects/curiocity-relay-wts/R0-1217-M · main 948c755 · #318 53dae1a 포함): `bash scripts/sim-replay.sh --fork-sha 37eecc125cc5 --strict --wait 600 --out <scratch>/replay-out` → 종료 0 · 106초 · 초록 2(현금 30초 · QRIS 23초) · 빨강 0 · 재생 불가 0. 로그 <scratch>/replay.log. HOME 은 실제 값으로 둠(임시 HOME 이면 sim.config 의 ~/projects 사본을 못 찾아 환경 오류) — 쓰는 곳은 ~/.hub-runner 잠금·sim-boot 와 --out scratch 뿐.
- PR CI: route · lint · actionlint · assertions · flow-tests · unit-tests · playwright success · heavy-cloud skipped.
- 미검증: iMac 실제 workflow_run 실행(머지 뒤에만 가능 · ssh 없음).

## 이연 순증감
- 새로 미룸 0(리뷰만) − 끝낸 미룸 1(PR #365 의 "QRIS 헛빨강 → 재생기 수정 먼저" 선행 조건을 재생으로 해소 확인) = **−1**
- 코드 수정 · 커밋 · push 없음.

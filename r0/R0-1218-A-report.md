R0-1218-A · relay #354 CHANGES · blocker 3 nit 5 · 범용 5항 통과 1/해당 없음 4 (빠짐 0) · 본 head 72850c120962403ee81f1bde2b564cebf2518451

쉬운 말 결론
- 정말 되나: 막는 장치 5개는 하나씩 빼면 점검이 5번 다 빨강이 된다. 하지만 꾀를 부려 지우면(`|| always()` 등 4가지) 점검이 초록으로 속는다. 그리고 남이 포크에서 워크플로 파일 자체를 고치면 파일 안의 막는 줄은 소용이 없다. 진짜로 막는 것은 GitHub 설정 "모든 외부 기여자 승인" 하나뿐이다.
- 안전한가: 지금은 꺼 둔 채라 아무것도 안 돈다. 그런데 안내는 "남의 코드는 안 도니 Kyu 홈(755)은 그대로 둬도 된다"고 하는데, 이 근거가 틀렸다. Air 에는 다른 사용자도 읽을 수 있는 `.env` 가 실제로 있다. 또 "앞에 빈칸 두면 기록 안 남음"은 zsh 기본값에서는 틀려서, 토큰이 `simci` 의 셸 기록에 남는다.
- 머지해도 되나: 아직 안 된다(CHANGES). 안내 고치기(근거 · 비밀 파일 막는 단계 · 토큰 입력 방법)와 가드 점검 보강 뒤 다시 본다. 머지해도 러너가 없으면 무해하긴 하지만, 이 안내대로 러너를 등록하면 위험하다.

## PR 리뷰
- 리포/PR 두 번 확인: `CuriocityDevAi/curiocity-relay` #354 · 가지 M3-1217-X · head 72850c120962403ee81f1bde2b564cebf2518451(시작할 때와 올릴 때 같음)
- 같은 계정이라 request-changes 가 막혀서(`Can not request changes on your own pull request`) COMMENT 리뷰로 올림. 본문 첫 줄 `판정: CHANGES`
- 리뷰 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/354#pullrequestreview-6401291064 (`curiocity-relay/pull/354` 확인 · state COMMENTED · commit_id = 본 head)

## 실제로 친 명령 · 종료 코드 · 합계 (worktree ~/projects/curiocity-relay-wts/R0-1218-A · detach @ PR head)
| 명령 | 종료 | 결과 |
|---|---|---|
| `node --test scripts/__tests__/sim-e2e-guard-check.test.mjs` | 0 | 9 pass / 0 fail |
| `node scripts/sim-e2e-guard-check.mjs` | 0 | 가드 점검 5/5 |
| `bash -n scripts/sim-e2e-runner-install.sh` / `uninstall.sh` | 0 / 0 | |
| `bash scripts/sim-e2e-runner-install.sh --dry-run` (kyu.lee) | 2 | 본 계정 · 관리자 · gh hosts.yml 로 멈춤(옳음) |
| `SIM_E2E_DRYRUN_AS_USER=simci SIM_E2E_DRYRUN_ADMIN=no … --dry-run` | 0 | 막힘 없음 · 바뀐 것 없음 |
| `bash scripts/sim-e2e-runner-uninstall.sh --dry-run` | 0 | 폴더 없음 |
| 망가뜨리기 5개(scratch · 가드 ①~⑤ 하나씩 뺌) | 1 ×5 | 5번 모두 ✘ · 4/5 |
| 우회 4개(scratch: `\|\| always()` · `\|\| event_name != 'workflow_dispatch'` · `${{ }} \|\| head.repo.fork` · `toJSON(secrets)`) | 0 ×4 | **5/5 초록으로 속음** → B2 |
| `bash scripts/sim-charter-check.sh --mode report` main / head | 0 / 0 | 36 / 36 |
| 실제 등록 · 사용자 만들기 · 저장소 설정 변경 | — | 안 함 |

## blocker (자세한 것은 리뷰 본문)
1. B1 `docs/sim-e2e-runner.md:12,39` — 포크 PR 이 워크플로를 고치면 ① 은 지워진다(`pull_request` 는 PR 쪽 워크플로 파일을 씀). 그런데 안내는 ① 을 근거로 홈 755 를 둔다. Air 실측: `~/projects/storeport/apps/commerce-core/.env` o+r(내용은 안 엶) · `~/.hub-runner` `~/.config` `~/.claude` 755. 막는 단계 · 포크 PR Approve 금지 문구 · ⑥ 직전 ② 재확인이 필요하다.
2. B2 `scripts/sim-e2e-guard-check.mjs:65-70,82` — 우회 4개를 초록으로 봄 · 다른 워크플로 파일은 안 봄.
3. B3 `docs/sim-e2e-runner.md:72-75,140` — 빈칸 앞두기는 macOS zsh 기본값(`/etc/zshrc` 에 HIST_IGNORE_SPACE 없음)에서 기록을 막지 못한다 → 토큰이 `~simci/.zsh_history` 에 남음. `read -rs` 로 받는 것을 권장.

## 공격 길 5개 (설정 없음=지금 first_time_contributors / 설정 있음=all_external_contributors)
- 포크 PR(워크플로 안 고침): 안 돎 / 안 돎 — sim-e2e.yml:35
- 같은 저장소 가지 PR: 돎(쓰기 권한자 · 의도) / 같음 — sim-e2e.yml:35
- workflow_dispatch: 돎(쓰기 권한자 · ENABLED 무시 · 의도) / 같음 — sim-e2e.yml:23,35
- PR 이 워크플로 · 가드 점검 스크립트를 고침(포크): **돎(PR 이 한 번 머지된 적 있는 사람)** / 승인 전엔 안 돎 — PR 쪽 워크플로 사용 · sim-e2e.yml:49 는 PR 자기 사본
- 제목 · 가지 이름 셸 주입: 안 돎 / 안 돎 — run 블록 보간은 sim-e2e.yml:127 `steps.e2e.outcome` 뿐

## Kyu 안내 대조 (①~⑥) 요약
- ① 홈 755: 틀린 근거로 그대로 둠 → B1. ③④ 토큰 기록 → B3.
- 막힐 곳(nit): ⑤ LaunchAgent 는 `simci` 로그인 상태에서만 돌고 재부팅 뒤 꺼짐 · ④-5 `simci` 용 Postgres 역할(미검증) · ④-4 worktree 폴더를 바로 clone 함.
- 나머지 nit: config.sh `--token` 이 잠깐 ps 에 보임 · 워크플로 `SIM_E2E_APP: meros-pos-cd` 하드코딩.

## 범용 5항
1~4 해당 없음(intake · 화면 · whereOf · 단계 사진 안 건드림) · 5 통과(charter 36→36 · scripts/sim-e2e-* 에 앱 이름 0).

## 미검증
- 실제 러너 등록 · `simci` 에서의 103개 시험(지시대로 안 함).
- GitHub 의 "first_time_contributors" 판정을 실제 포크 계정으로 시험하지는 않음(GitHub 문서의 동작 기준으로 판단).

## Kyu 확인 항목
- 러너 등록 단계(K-1218-01)는 머지 뒤 오케가 쉬운 말로 다시 안내한다.

## 기술 선택지
- 선택지: (A) request-changes 리뷰 (B) COMMENT 리뷰 + 첫 줄 판정. 채택 B. 이유: 같은 계정이라 A 를 GitHub 가 거부함(실측).

## 이연 순증감
새로 미룬 것 0 − 끝낸 것 0 = **0** (blocker 3 은 M3 쪽 수정 몫 · 이번 리뷰에서 미룬 것 아님)

## 정리
- scratch worktree(main 비교용)는 지움. 리뷰용 worktree ~/projects/curiocity-relay-wts/R0-1218-A 는 detach 상태 · 변경 없음. 코드 수정 · 커밋 · push 0. 러너 폴더(~/projects/curiocity-relay)에서는 fetch 만 함(브랜치 · 커밋 없음).

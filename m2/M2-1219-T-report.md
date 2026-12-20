M2-1219-T · relay #373 APPROVE · blocker 0 nit 0 · 범용 5항 통과 1/해당 없음 4 (빠짐 0) · 본 head 8c424f07970ee524ff18020a9470b1afbd25b5cf

**쉬운 말 결론**
1. 정말 되나: 된다. 깨졌던 "연달아 굽기" 시험이 다시 통과하고, 커밋을 여러 줄로 적어도 다 읽는다. 둘째 줄이 틀리면 조용히 넘어가지 않고 빨강이 된다.
2. 전과 똑같은가: 똑같다. 지금 쓰는 POS · 손님 화면 재생은 초록이고, 일부러 금액을 망가뜨리면 빨강이 나온다.
3. 머지해도 되나: 된다. CI 초록 · 충돌 없음.

- 리뷰 주소(`curiocity-relay/pull/373` 확인함): https://github.com/CuriocityDevAi/curiocity-relay/pull/373#pullrequestreview-6427320682 (COMMENT · 첫 줄 `판정: APPROVE`)
- Kyu 확인 항목: 화면 변화 없음.
- **U8(Todoboss 시범)**: #373 을 머지하면 시작해도 된다. 다만 Todoboss 가 Postgres 를 쓰면 재사용 워크플로에 준비 단계가 아직 없어 그것부터 필요하다(PR 본문 "U8 준비물" 4번).

## 지난 지적
| 지적 | 지금 | 확인 |
|---|---|---|
| blocker 1 · `build-twice` 깨짐 | 고쳐짐 | 직접 돌림: 2/2 통과 |
| nit 1 · `shas` 첫 줄만 읽음 | 고쳐짐 | 워크플로 셸을 꺼내 실행. 여러 줄 · 쉼표 모두 두 레인을 읽음 |
| nit 2 · 커밋을 못 받을 때 | 고쳐짐 | 출력 `not-run` / `2` · `allow_not_run` 이면 경고만(종료 0), 아니면 종료 2. README 와 같음 |

## 실측
| 명령 | 종료 | 결과 |
|---|---|---|
| `node --test scripts/__tests__/sim-replay/build-twice.e2e.mjs` | 0 | 2/2 통과 · 222초 |
| `cd sim && npm run test:unit` | 0 | 652개 · 바닥 값 652 · 문제 0 |
| `node --test` 로 scripts 의 sim 시험 파일 20개(둘로 나눠) | 0 · 0 | 166 + 372 = 538개 통과 · 실패 0 |
| 워크플로 "레인마다 앱 커밋 받기" 셸: 여러 줄 · 쉼표 · `lane`+`shas` | 모두 0 | 두 레인 다 지정한 커밋 |
| 같은 셸 · `allow_not_run: true`: 둘째 줄이 `la=main` · 모르는 레인 · 같은 레인 두 번 / 줄인 SHA | 모두 1 | 까닭을 한 줄로 말함 |
| 같은 셸: 없는 커밋 · `allow_not_run` true / false | 0 / 2 | 출력 `not-run` / `2` |
| `sim-replay.sh` (meros-pos-cd · 실채널 읽기만) | 0 | 초록 2 · 빨강 0 · 147초 |
| `sim-replay.sh --paths 5d94d2010f --break amount` | 1 | 빨강 1 · 13단계 · 기대 32,000 · 본 값 35,000 |
| `sim-replay.sh --app toy-replay --channel …` (`--sha` 없음 / 두 레인 지정) | 0 / 0 | 초록 1 / 초록 1 |
| `… --sha zz=…` · `--sha ca=main` · `--app sample-toy` | 모두 2 | 까닭을 한 줄로 말함 |
| `sim-charter-check.sh --mode report` | — | 36 (지난 리뷰의 바탕도 36) |
| `node scripts/sim-e2e-guard-check.mjs` | — | 5/5 |
| `git merge-tree --write-tree origin/main HEAD` | 0 | 충돌 없음 |

- CI(head `8c424f079`): sim-unit · charter · dup-gate · toy/replay · result 초록 · sim-e2e 건너뜀.
- 지금 재생 체크: storeport 에는 재생 워크플로가 없다(지난 리뷰에서 확인 · 이번에 다시 안 찾음). 그래서 같은 재생기를 로컬에서 돌려 확인했다.

## CI 에서 안 도는 시험 (다음 일감용)
`.github/workflows` 가 부르는 시험을 `scripts/__tests__` 와 견줬다. 여기서 CI 에 도는 것은 `ledger-check` · `ledger-sync` · `sim-e2e-guard-check` · `test-sim-schema-dup` 넷뿐이다.

| 묶음 | 안 도는 수 | 무엇 |
|---|---|---|
| A. 설계심 `.test.mjs` | 18개 파일 | `sim-always-on` · `sim-build-fork` · `sim-channel-migrate-app` · `sim-channel-watch` · `sim-e2e-db-wall` · `sim-replay-app` · `sim-reply-intake` · `sim-seed-images` · `sim-shell-scripts` · `sim-trace-to-playwright` · `sim-flow2-fail-case/fail-case` · `sim-flow2-merge/parts` · `sim-flow2-outbox/outbox` · `sim-flow2-promote/promote` · `sim-replay/config` · `sim-replay/lock` · `sim-script-red/red` · `sim-timeline/lanes` |
| B. 러너 · 알림 · 관제탑 `.test.mjs` | 30개 파일 | `alert-*` 4 · `hub-runner-*` 6 · `tower-*` 8 · 그 밖 12 (`ci-box-find-node` · `cmds` · `cmds-install` · `detail-view` · `ds` · `ds-sync-tg` · `hangul-keys` · `ledger-migrate` · `mem-watch` · `peer-watch-telegram` · `plan-drift` · `tg-session`) |
| C. 진짜 앱을 굽거나 띄우는 `.e2e.mjs` | 3개 파일 | `sim-replay/build-twice` · `sim-flow2-promote/promote-replay` · `sim-flow2-promote/promote-apart` |
| D. 화면 시험 `.e2e.spec.mjs` | 33개 파일 | `sim-flow` 는 `sim-e2e.yml` 이 있으나 꺼져 있다(`SIM_E2E_ENABLED`). 나머지 32개는 부르는 워크플로가 없다 |
| E. 기타 | 1개 파일 | `test-action-map-schema.mjs` |

- 폴더 밖에도 있다: `scripts/test` 의 시험 78개 파일, `sim` 안의 `.spec` 30개 · `.test.js` 12개 파일도 부르는 워크플로가 없다.
- 권고: **A 부터** 넣는다. 이 Mac 에서는 전부 통과했고 앱을 굽지 않는 것이 대부분이다. `red` 는 Playwright 가 있어야 한다. GitHub ubuntu 에서 도는지는 안 돌려 봤다.

## 범용 5항
1 intake · 2 화면 레인 수 · 3 whereOf · 4 단계 사진 = 해당 없음(이 PR 이 그 코드를 안 건드림). 5 앱 이름 = 통과(합계 36, 늘지 않음).

## 미검증
- GitHub 에서 `shas` · `paths` · `allow_not_run` 을 실제로 넣어 부른 실행.
- 다른 리포 · 비공개 리포에서 부르기.
- 일부러 깨뜨린 커밋을 `--sha` 로 지정해 걷기(지난 리뷰의 앞 head 에서는 빨강 확인).

이연 순증감: 0 (새로 미룬 것 0 − 끝낸 미룬 것 0)

실채널 · 상시 서버 · Air 설치본에 쓰지 않음. 코드 수정 · 커밋 · push 없음. 리뷰용 워크트리는 지움.

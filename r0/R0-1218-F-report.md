R0-1218-F · relay #354 APPROVE · blocker 0 nit 5 · 범용 5항 통과 1/해당 없음 4 (빠짐 0) · 본 head 778b85e3ca32de27819e29e0a3582423c9f725cf

쉬운 말 결론
- 정말 되나: 지난번 구멍 3개(비밀 파일 찾기 · 점검기 속임수 2묶음)가 모두 막혔다. 평범한 고침 26가지를 넣어 보니 막는 조건이 빠진 것은 전부 빨강이었다. 실제 러너에서 103개가 도는지는 등록 뒤에야 안다(미검증).
- 전과 똑같은가/안전한가: 지금은 꺼 둔 채라 머지해도 아무것도 안 돈다. 안내 순서대로 하면 중간에 멈춰도 바깥 사람 PR 이 승인 없이 도는 순간은 없다. 단 GitHub 승인 설정(①)은 아직 안 바뀌었으니 러너 등록보다 먼저 해야 한다.
- 머지해도 되나: 된다. 켜기(러너 등록)는 별도 Kyu 단계다.

막힘: 없음.

## Kyu 확인 항목
- 러너 등록 단계(K-1218-01)는 머지 뒤 오케가 쉬운 말로 다시 안내한다.
- 그 안내에 넣을 것: 등록 전에 `~/.zshrc` 와 백업 파일도 본인만 읽게 잠그기(nit 5 · 안에 비밀이 있는지는 열어 보지 않아 모름).

## PR 리뷰
- 리포 · PR 두 번 확인: `CuriocityDevAi/curiocity-relay` #354 · 시작할 때와 올리기 직전 head 같음
- 같은 계정이라 COMMENT 리뷰 · 첫 줄 `판정: APPROVE`
- 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/354#pullrequestreview-6412557201 (`curiocity-relay/pull/354` 확인 · commit_id = 본 head)
- 올린 뒤 한 번 고침: 홈 바로 아래 파일을 마저 보고 nit 5 를 보탬(판정 그대로)

## 지난 지적 대조
- C1 풀림 — docs/sim-e2e-runner.md:74,80-81,84,158 · 문서 명령 그대로 2개 발견 · 75초 · 둘 다 ③-2 로 잠김
- C2 풀림 — scripts/sim-e2e-guard-check.mjs:71-158, 185-195, 324
- C3 풀림 — scripts/sim-e2e-guard-check.mjs:204, 226-232, 245-247, 260-268, 310
- n1 풀림(docs:132 · 동작은 미검증) · n2 풀림(docs:74,80) · n3 안 풀림(M3 이연 그대로 · sim-e2e.yml:41)

## nit
1. 점검기와 그 시험을 GitHub 호스트 CI 가 안 부른다(부르는 곳은 꺼 둔 sim-e2e.yml:50 하나). 다른 워크플로에 self-hosted 를 실수로 넣은 PR 은 자동으로 안 잡힌다.
2. 찾기 이름에 `*.env` 가 없다(지금 이 Mac 에 해당 파일 0).
3. `SIM_E2E_APP` 하드코딩(기존 이연).
4. docs:22 말 겹침.
5. `~/.zshrc` 와 백업이 다른 사용자 읽기 가능인데 찾기에 안 걸린다. 비밀이 있는지는 미검증.

## 켜는 순서 한 바퀴
- ①~④ 에서 멈춤: 러너가 없어 위험 없음
- ⑤ 에서 멈춤: 등록됐지만 서비스가 꺼져 안 돎
- ⑥ 에서 멈춤: 러너가 켜져 있음 · 바깥 PR 은 ① 이 막음 · PR 잡은 변수로 꺼짐
- 지금 실제 값(읽기만): 승인 설정 `first_time_contributors`(아직 안 바꿈) · 등록된 러너 0

## 실제로 친 명령 (worktree ~/projects/curiocity-relay-wts/R0-1218-F · 코드 수정 0)
| 명령 | 종료 | 결과 |
|---|---|---|
| `node --test scripts/__tests__/sim-e2e-guard-check.test.mjs` | 0 | tests 35 · pass 35 · fail 0 |
| `node scripts/sim-e2e-guard-check.mjs` | 0 | 5/5 |
| 같은 점검기 · main 366ba3acb 과 합친 나무 | 0 | 5/5 |
| 평범한 고침 26가지(scratch) | 0 | 어긋남 0 · 조건 빠진 8가지 모두 빨강 · self-hosted 새 파일 4가지 모두 빨강 |
| `bash -n` install / uninstall | 0 / 0 | |
| install `--dry-run` 본 계정 / simci 흉내 | 2 / 0 | 본 계정은 멈춤(옳음) |
| uninstall `--dry-run` | 0 | 폴더 없음 |
| 안내 ③-1 찾기 | 0 | 2개 · 75초 |
| 다른 이름으로 찾기(잠글 네 폴더 밖) | - | 새로 나온 것은 본보기 .env.template 뿐 · 홈 바로 아래는 nit 5 |
| `ps` · LaunchAgents | 0 | 잠글 폴더를 쓰는 프로세스 14개 모두 본 계정 |
| `sim-charter-check.sh --mode report` main / head | - | TOTAL 36 / 36 |
| `gh pr checks 354` | - | charter · dup-gate · sim-unit pass · sim-e2e skipping(꺼 둠) |

안전한데 빨강인 모양: 새 파일의 `branches: ['main']` · `strategy.matrix` · `macos-latest` · `if: >`. docs:33-36 에 적힌 대가다.

미검증: 실제 러너 등록 · simci 에서 103개 · 폴더를 실제로 700 으로 닫은 뒤 서비스 동작 · simci 의 safe.directory 와 Postgres 접속 · `.git/config` 와 `.zshrc` 안 비밀 여부(파일 내용은 안 엶).

## 범용 5항
1~4 해당 없음(intake · 화면 · whereOf · 단계 사진 안 건드림) · 5 통과(charter main 36 = head 36).

## 이연 순증감
새로 미룬 것 0 − 끝낸 것 0 = **0** (nit 1 · 2 · 4 · 5 는 권고 · 3 은 M3 기존 이연)

## 안 한 것
머지 · 커밋 · push · 권한 바꾸기 · 저장소 설정 바꾸기 · 러너 등록 · 실채널 쓰기 0.

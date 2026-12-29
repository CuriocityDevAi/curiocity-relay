R0-1229-A · relay #445 APPROVE · blocker 0 nit 4 · 본 head 45604d845cc98bfd93800a8b00764776990af267
이름: main 에서 도는 CI 잡이 "(-)" 대신 "storeport:main" 으로 나옵니다. 다만 대기 줄은 전부터 있던 "(storeportmain)" 그대로입니다.
숫자 · 다른 화면: 실제 자료로 대기 두 줄이 모두 62분이고, 터미널 CI 화면은 전후가 글자까지 같습니다.
머지: 해도 됩니다. 남은 것은 후속 정리 거리이고 tower 가 죽는 경우는 확인한 범위에서 없었습니다.

## 리뷰
- 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/445#pullrequestreview-6543031738 (`curiocity-relay/pull/445` 맞음)
- 상태: COMMENTED (작성자와 같은 계정이라 본문 첫 줄 `판정: APPROVE`) · commit_id 45604d845c
- 시작 때와 올리기 직전 head 동일 · CI charter · sim-unit · dup-gate SUCCESS

## REQ 결과
1. 파일 2개만: `scripts/tower.mjs`(1.67→1.68) · `scripts/test/tower-ci-alert-label-m1-1229-a.test.mjs`. 러너 본체 · `scripts/lib/` · hubs-tmux · 제품 코드 0줄.
2. 새 시험 4/4 (종료 0). 기존 시험은 아래 합계 · 새 실패 0.
3. `storeport:main` · `fork:master` · `storeport#1002` 확인. 빈 입력 · null · 모르는 리포 예외 없음. 설정 파일 없음 · 깨짐 · null 에서 예외 없음. 첫 호출 뒤 캐시(첫 로드 약 0.07ms)라 60초 갱신 비용 무시 가능.
4. `runState` 우선 · 없을 때 all.json 확인. 대기열은 `created_at` 오름차순이라 `queued[0]` 이 가장 오래 기다린 잡.
5. `display` 변경은 경보 글에만 나타남. `renderCiQueueLines` · `renderLayout` 전후 동일, `ci-watch-web/ui.js` 는 `display` 를 읽지 않음. 실제 state.json(09:44Z = 16:44 WIB) + imac.json(09:41Z)로 호출: `잡 31분 경과 (storeport:main)` · `heavy 대기 62분 (storeportmain)` · `가장 오래 기다린 것 62분`.

## nit 4
1. 대기 줄 이름 `storeportmain` (`scripts/tower.mjs:461`, 이 PR 전부터). 후속 일감 권장.
2. iMac 칸 `⠋?·heavy-mac…` 그대로(렌더러는 `pr` · `head_branch` · `prompt_id` 를 읽음).
3. light GitHub 대기열이 비고 all.json light 값이 더 크면 두 줄 숫자가 갈림(90 vs 62 호출 확인). 리포 하나 조회 실패 때 all.json 의 오래된 대기가 가려질 수 있음(코드 읽기, 실행 미검증).
4. push 잡은 설정의 기본 가지로 적힘. storeport 는 push 가 main 뿐이라 맞음. fork · relay 워크플로 미검증.

## 시험 합계 (`--test-concurrency=1` · 임시 HOME · `scripts/test/` + `scripts/__tests__/`)
| | 파일 | 시험 | 통과 | 실패 | 종료 |
|---|---|---|---|---|---|
| PR head | 60 | 885 | 868 | 17 | 1 |
| origin/main 6fa79e1e | 59 | 881 | 864 | 17 | 1 |

- 실패 목록(`not ok` 이름) 두 쪽 동일 = 새 실패 0.
- M1 리포트의 "main 실패 9개": 적힌 네 파일이 main 에서도 실패하는 것은 맞지만 **개수는 9로 재현되지 않음**. 이번 전체 실행은 17개이고, `not ok` 줄 위치는 `ci-watch-v2` 14 · `tower-v4` 2 · `ci-watch-m2-1129-k` 1 · `tower-m2-1203-e` 1 (상위 묶음 줄 포함 18). M1 이 이름 목록을 남기지 않아 1:1 대조는 미검증. 그 네 파일만 git 설정 있는 임시 HOME 으로 돌리면 head · main 모두 141개 중 15 실패(목록 동일). 개수 차이의 원인은 미검증(날짜 · 환경 의존 추정).
- 대조표 · 후속 일감에는 "9개" 대신 실행 환경에 따라 15~17개로 적는 것이 맞음.

## 실제로 친 주요 명령 · 종료 코드
- `git fetch origin main M1-1229-A` (러너 폴더에서 참조만 갱신)
- `git worktree add --detach ~/projects/curiocity-relay-wts/R0-1229-A 45604d845c…` · `…/R0-1229-A-main origin/main` → 리뷰 뒤 `git worktree remove` 둘 다 0
- `gh pr view 445 -R CuriocityDevAi/curiocity-relay --json …`
- `node --test scripts/test/tower-ci-alert-label-m1-1229-a.test.mjs` → 0
- `node --test --test-concurrency=1 --test-reporter=tap <파일들>` → head 1 · main 1
- 함수 · 렌더 확인용 `node` 스크립트(스크래치) → 0 · 설정 파일 4가지 경우 → 모두 0
- `gh pr review 445 -R CuriocityDevAi/curiocity-relay --comment --body-file …` → 0

## 기술 선택 (3줄)
- 선택지: 시험 범위를 `scripts/test/` 만 / `scripts/__tests__/` 까지.
- 채택: 둘 다.
- 이유: tower 시험이 `__tests__` 에도 있고 M1 의 835개 규모 실행과 맞추기 위해서.

## 미검증
- 실제 tower 화면(터미널 · 웹) 실기
- 실제 PR 잡의 imac.json `pr` 값(`health.sh` 코드로만 확인)

## 이연
- 순증감 0 (nit 4건은 일감으로 올리지 않음)

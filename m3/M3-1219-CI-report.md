M3-1219-CI · storeport #734 · head 0a67d333 · 상담봇 시험 거르기 · CI

**쉬운 말 결론**
1. 상담봇을 안 건드린 PR 에서는 상담봇 시험 두 개를 건너뛰게 했습니다. main 에 들어갈 때는 지금처럼 늘 돕니다.
2. 그런 PR 의 `heavy-mac-cd` 검사는 한 번에 7~15분(가운데 값 8.5분)에서 약 1.5분으로 줄어들 것으로 계산됩니다. 실제로 잰 값은 아닙니다.
3. 필수 검사 이름은 그대로 뜨므로 머지가 막히지 않는 구조입니다. PR 은 열었고 CI 는 아직 끝나지 않았습니다.

**미검증**
- #734 CI: 15:10 UTC 기준 `changes-filter` · `route` · `markers-and-forbidden` · `check` 초록, `heavy-mac-cd` · `heavy-mac-pos` · `actionlint` 는 줄에서 대기 중. 초록을 확인하지 못했습니다.
- GitHub 에서 실제로 건너뛰는 모습: 이 PR 은 `ci.yml` 을 바꿔서 상담봇 시험이 돕니다. 머지 뒤 첫 Wing PR 에서 볼 수 있습니다.
- 이미 열려 있는 PR 은 머지 뒤 새 커밋을 올려 새 실행이 떠야 적용됩니다.

## 바꾼 것 (3개 파일)
- `.github/workflows/ci.yml`: `changes-filter` 에 `careagent_bot` 값 추가. PR(클라우드 넘김 실행 포함)만 거르고, 그 밖의 실행이나 값이 빈 경우는 시험을 돌립니다.
- `.github/actions/heavy-steps/action.yml`: `careagent-contracts` · `careagent-brain` 두 단계에만 조건 추가. 일감의 파일 목록에는 이름이 없지만 상담봇 시험이 실제로 있는 자리입니다.
- `.github/scripts/careagent-filter.test.mjs`(새 시험): 상담봇 시험이 기대는 패키지가 필터에서 빠지면 빨강. 상담봇 시험 바로 앞에서 돕니다.
- `careagent-admin` 시험(약 12초)은 전처럼 늘 돕니다. 무거운 검사 · 머지 규칙 · `route-heavy.sh` 는 바꾸지 않았습니다.

**선택지**
- A 단계만 건너뛰기 + 경로 목록 · B `changed-packages.mjs` 로 고르기 · C 워크플로 paths 필터
- 채택 A
- 이유: B 는 git 기록이 필요한데 이 잡들은 마지막 커밋만 받습니다. C 는 필수 검사가 안 떠서 머지가 막힙니다.

## 내기 전에
- **세 경우에 무엇이 도는지**: `ci.yml` 의 필터를 picomatch 로 실제 PR 파일 목록에 대입했습니다(내 컴퓨터에서).
  - 상담봇 PR #724 = 돈다
  - Wing 만 바꾼 PR #728 = 건너뜀. #731 · #732 · #733 · #730 · #715 도 건너뜀
  - 공용 패키지: 상담봇이 쓰는 것은 `packages/careagent-contracts` 하나뿐이고, 바뀌면 돈다(시험 파일로 확인). `receipt-lines` 처럼 상담봇이 안 쓰는 것은 건너뜀
  - 주의: #729 는 Wing PR 이지만 `pnpm-lock.yaml` 도 바꿔서 돈다. 설치 결과가 달라질 수 있어 일부러 넣었습니다.
- **건너뛴 PR 이 main-ci-green 에 막히지 않는지**: 규칙이 요구하는 이름은 `route` · `markers-and-forbidden` · `changes-filter` · `heavy-mac-pos` · `heavy-mac-cd` 다섯 개임을 API 로 확인했습니다. 잡의 조건은 안 바꾸고 안의 단계만 건너뛰므로 `heavy-mac-cd` 는 끝까지 돌아 성공으로 보고됩니다. 시험 파일도 이 구조를 지킵니다. 실제 건너뛴 PR 로는 미검증입니다.
- **스스로 깨뜨려 보기**: 경로 빼기 · 빈 값 기본값 빼기 · brain 이 wing 을 읽게 하기 · 단계 조건 빼기, 네 가지 모두 새 시험이 빨강(종료 1). 안 깨뜨린 복사본은 초록(종료 0).

## 전/후 시간 (12-21 `heavy-mac-cd` 실행 8개의 로그)
| | 값 |
|---|---|
| 전 (실측) | 433~898초 · 가운데 값 510초 |
| 그중 contracts / brain | 221~283초 / 137~561초 |
| 후 (두 시험을 뺀 계산) | 70~98초 |

실행 번호: 50798360708 · 50802596111 · 50802615943 · 50803483509 · 50807465830 · 50808247687 · 50811643952 · 50812415846

## 실측 증거
- `node --test .github/scripts/careagent-filter.test.mjs` → 4개 통과 · 실패 0 (Node 20 · 26)
- `actionlint 1.7.12 -shellcheck "" .github/workflows/*.yml` → 종료 0
- `bash .github/scripts/heavy-split.test.sh` → PASS=43 FAIL=0
- `pnpm run check:pr` → PASS=5 FAIL=0 (첫 번째는 main 보다 1커밋 뒤처져 FAIL 1 → rebase 뒤 통과)
- `git ls-remote origin M3-1219-CI` = 내 HEAD = `0a67d33339b252841717176429aec1297fb8f030`
- rebase 때문에 내 가지에만 `--force-with-lease` 1번 · 남의 실행 취소 0 · `--no-verify` 0 · 머지 안 함

## 다음 일감으로
- 머지 뒤 첫 Wing PR 에서 상담봇 단계가 건너뛰어지고 `heavy-mac-cd` 가 초록인지, 몇 분 걸렸는지 확인.

이연 순증감: **0** (새로 미룬 것 1 = 머지 뒤 확인 · 끝낸 미룬 것 1 = M0-1219-CK 제안 1)

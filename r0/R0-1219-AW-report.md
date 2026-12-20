R0-1219-AW · relay #378 head 12f3cdc67239bca1fa2919abc7066c7dac7600ad · #379 head 6eb608f8e50916b8b991cc091d3560c5eb0d5da4 · #380 head e7c34d161bc642529c5f049863293cead7a535fd · 셋 다 charter 36 · CI 초록 · 새로 짠 코드 0(충돌 표시가 안 난 이음 설정 3곳은 아래 표) · ds wing on 됨(포트만 바꾼 복사본) · 🔴 머지는 squash 말고 merge commit 으로

## 쉬운 말 결론
1. Wing 을 설계심에 붙이는 세 PR 의 충돌을 다 풀었다. 셋 다 CI 초록이고 GitHub 도 머지할 수 있다고 한다.
2. #378 → #379 → #380 순서로 **"Create a merge commit"(`gh pr merge --merge`)** 으로 머지하면 충돌 없이 다 들어간다. 평소처럼 squash 로 하면 #379 와 #380 이 바닥 값 파일에서 다시 충돌한다.
3. 합친 코드로 Wing 을 켜 보니 첫 화면이 떴고, 끄니 남은 것이 0 이었다.

Kyu 에게 물을 것: 없음.

## 오케가 할 일: 머지 방법
로컬에서 머지 순서를 흉내 내 보았다(`git merge-tree` · 원격에 쓴 것 0).

| 방법 | #378 | #379 | #380 |
| --- | --- | --- | --- |
| merge commit | 충돌 0 | 충돌 0 | 충돌 0 |
| squash | 충돌 0 | `sim-unit-floor.txt` 충돌 | `sim-unit-floor.txt` 충돌 |

이 리포는 merge commit 을 허용한다. 꼭 squash 로 해야 하면, 하나 머지할 때마다 다음 가지에 main 을 다시 합치고 바닥 값은 그 가지의 수(713 · 722)를 남긴다.

## 바꾼 것
| PR | 파일 | 한 일 | 충돌 표시 |
| --- | --- | --- | --- |
| #378 | `sim-unit-floor.txt` | 682 + 10 = 692 | 남 |
| #378 | `sim/apps/wing/manifest.yaml` | #378 것을 씀. 다른 곳은 `boot` 칸뿐이고, main 것은 없는 `boot.sh` 를 부른다 | 남 |
| #378 | `sim/apps/wing/manifest.json` | `boot.sh` 부르는 줄 → `"recipe": "boot.json"` | 안 남 |
| #378 | `sim/core/front/__tests__/adapters.test.mjs` | `steps[0].recipe ?? steps[0].cmd` (한 줄) | 안 남 |
| #379 | `sim-unit-floor.txt` | 713 | 남 |
| #379 | `specs/sim/CHANGELOG.md` | 두 기록 다 남김 | 남 |
| #379 | `sim/apps/wing/manifest.json` | 은행 띄우는 단계 + `fakes` 칸. #380 에 있던 것을 앞으로 옮김 | 안 남 |
| #380 | `sim-unit-floor.txt` | 722 그대로 | 남 |

충돌 표시가 안 난 세 곳은 #378 · #379 본문과 리뷰가 "합칠 때 고치라" 고 적은 것이다.
#380 의 `sim` · `specs` · `scripts` · `docs` · `.github` 는 전 head `f9ffa0159` 와 한 글자도 다르지 않다.

## 확인한 것
| 확인 | #378 | #379 | #380 |
| --- | --- | --- | --- |
| CI `charter` · `dup-gate` · `sim-unit` · `toy / replay` | 초록 | 초록 | 초록 |
| CI 가 센 돈 시험 = 바닥 값 | 692 | 713 | 722 |
| 로컬 `cd sim && npm run test:unit` | 종료 0 · 692 | 종료 0 · 713 | 종료 0 · 722 |
| `sim-charter-check.sh --mode report` | 36 | 36 | 36 |
| `sim-schema-check.sh --mode enforce` | 종료 0 | 종료 0 | 종료 0 |
| GitHub 머지 상태 | CLEAN | CLEAN | CLEAN |

- `sim-e2e` 는 셋 다 건너뜀이다.
- #380 의 `node --test scripts/__tests__/cmds.test.mjs`: 종료 0 · 22개 통과.
- #379 와 #380 의 로컬 시험을 **동시에** 돌렸을 때는 둘 다 빨강이었다(문제 8건 · 56건). 하나씩 다시 돌리니 둘 다 초록이었다. 까닭은 파 보지 않았다. 같은 컴퓨터에서 두 벌을 겹쳐 돌리지 않는 것이 좋다.

## Wing 켜고 끄기 (#380 의 새 head · storeport `8122327`)
| 친 것 | 결과 |
| --- | --- |
| `node scripts/sim-up.mjs wing-aw on` | 종료 0 · 떴음 · 1분 42초(처음 굽기 포함) |
| `/` · `/id` · `/sim-pay` | 200 · 200 · 200 |
| `… status` | 켜짐 · 안 쓰면 꺼질 시각 나옴 |
| `… off` | 종료 0 · 포트 0 · 프로세스 0 · 시작 기록 0 |

- 진짜 포트(8385 ~ 8389)를 다른 작업이 쓰고 있어서 설정을 임시 폴더에 복사해 이름(`wing-aw`)과 포트(8485 ~ 8489 · 18390)만 바꿨다. `ds` 가 부르는 `sim-up.mjs` 를 직접 불렀다.
- 채널은 껐다. 시험용으로 구운 폴더는 지웠다.

## 범용 5항
1. intake `app`: 해당 없음(쓰는 코드 안 건드림).
2. 레인 수: 해당 없음(화면 코드 안 건드림).
3. `whereOf` 레인 3개: 해당 없음(안 건드림).
4. 단계 사진: 해당 없음(새 함수 0).
5. 앱 이름: 통과(헌장 합계 36 그대로).

## 고른 것 3줄
- 선택지: 은행 단계를 #380 에 그대로 두기 · #379 로 옮기기.
- 채택: #379 로 옮기기.
- 이유: 은행을 만드는 PR 이 #379 라서, 머지되면 바로 은행 칸이 이어진다.

## 미검증
- 설정을 바꾸지 않은 원래 포트로 `ds wing on` · 맥북에서 ssh 로 부르기 · 진짜 443 문 · Safari.
- #378 · #379 만 머지된 중간 상태에서 Wing 을 실제로 띄우기(단위 시험만 초록).

## 안 건드린 것
실채널 · 상시 설계심(8094/8095) · 러너 폴더 · Air 설치본 · Tailscale 설정 · storeport 코드 · PR 본문. 진짜 LLM · WhatsApp · 결제 호출 0. 머지 0.

## 이연 순증감: 0 − 1 = −1
새로 미룬 것 0. 끝낸 것 1: #377 과 #378 을 맞추는 세 곳 고치기.

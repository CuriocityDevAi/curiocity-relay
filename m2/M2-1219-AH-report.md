M2-1219-AH · relay #378 · head df8a5b53bafec710958635986e910e86eb52ed45 · charter 합계 36 그대로 · dup-gate 초록 · 어댑터에 실행 코드 0 · 띄움 112초(다시 36초) · 끈 뒤 남은 것 0

## 쉬운 말 결론
1. **헌장 예외 없이 됐다.** Wing 을 띄우는 순서와 값은 설정 파일로 옮겼고, 그것을 도는 일은 설계심의 공용 기능이 한다. 상담봇 · Todoboss 도 설정 파일만 쓰면 같은 기능으로 띄울 수 있는 모양이다(아직 붙여 보지는 않았다).
2. **동작은 전과 같다.** Wing 이 뜨고, 담기 → QR → 지어낸 결제 알림 → 완료까지 통과했다. 끄거나 중간에 죽여도 치우고 나면 남는 것이 0 이다.
3. **#377 과 세 곳을 맞춰야 한다.** #377 은 아직 옛 시작 명령을 부른다. 맞춘 상태로 합쳐 미리 돌려 보니 시험 692개가 초록이고 앞단까지 떴다.

## 풀 사람
- **오케 · #377 주인(M3)**: 뒤에 들어가는 PR 에서 고칠 세 곳이 #378 본문 맨 위 표에 있다(`manifest.json` 의 commerce 단계 · `manifest.yaml` · `adapters.test.mjs` 한 줄). 바닥 값은 692.
- Kyu 에게 물을 것: 없음.

## 무엇을 만들었나
- `sim/core/boot/run.mjs` · `http-steps.mjs`: 레시피(json)를 차례로 도는 범용 띄우기. 임시 Postgres · 커밋 꺼내 굽기 · 깨끗한 env · 준비 확인 · 자료 넣기 · 메모리/포트 확인 · 치우기. 앱 이름 0건.
- `sim/core/replay/stack.mjs`: 매니페스트 단계의 `recipe` 칸을 읽는다. 포트 보는 코드는 `ports.mjs` 로 나눠 같이 쓴다.
- `sim/apps/wing/`: `boot.json` · `seed/names.json` · `manifest.yaml`. `boot.sh` · `names.mjs` 는 없앴다.
- 스키마 2곳(정본 · 초안 사본)에 `recipe` 칸 하나.
- `dup-gate` 빨강의 까닭은 `manifest.yaml` 이 없던 것이라 넣었다.

## 실측 (16GB 맥 · storeport 8122327)
| 돌린 것 | 종료 | 결과 |
| --- | --- | --- |
| `sim-charter-check.sh` | 0 | `0 36 0 0 0 TOTAL:36` (main 36) |
| `sim-schema-check.sh --mode enforce` | 0 | B2 0 · 중복 없음 |
| `cd sim && npm run test:unit` (로컬 · CI) | 0 | 돈 시험 662개 · 문제 0 (main 652 + 10) |
| 처음 띄우기 / 다시 | - | 112초 / 36초(시험을 같이 돌리던 중) |
| storeport `qris.spec.ts` | 0 | 4개 통과 |
| 다 뜬 뒤 SIGTERM · 표 만드는 중 SIGTERM | 0 · 0 | 남은 것 0 |
| SIGKILL 뒤 `--clean` | 0 | 남은 서버 3개를 치워 0 |
| Wing 만 죽이기 | 1 | 나머지도 치워 0 |
| #377 과 합친 임시 폴더 | 0 | 시험 692개 초록 · 헌장 36 · `bootBackends` 33초 · 앞단 `/id` 200 |
| CI | - | charter · dup-gate · sim-unit · toy replay 초록 · sim-e2e 건너뜀 |

재는 중에 남은 프로세스가 2개로 찍힌 적이 두 번 있었다. 같이 돌던 시험 셸의 명령 글에 찾는 경로가 들어 있어 세어진 것으로 본다. 표 만드는 중 끄기를 혼자 다시 돌리니 0 이었다.

로그: `/private/tmp/claude-501/s/035649759593/scratchpad/` 의 `boot1.log` · `kill.log` · `who.log` · `mb.log` · `mu.log` (임시 폴더라 사라질 수 있다).

## 고른 것 3줄
- 매니페스트가 가리키는 법: `cmd` 에 실행기 적기 / `recipe` 칸 → `recipe`. `cmd` 로 하면 둘째 앱부터 경로 겹침 검사에 걸린다.
- 두 언어 이름: storeport 스크립트 추가 / 코어의 `http` 단계 → `http`. storeport 는 고치지 않기로 했다.
- 매장 자료: `setup-wing.ts` / `setup-backend.mjs` → `setup-backend.mjs`. 전에 확인한 자료와 같고 하루 수량 · 쉬는 날도 넣는다.

## 미검증
- Air 에서 띄우기.
- 굽는 동안 최대 메모리. 필요한 여유 2500MB 는 재지 않은 값이다.
- 상시 설계심(MEROS)을 이 코드로 다시 띄우기. 기존 시험만 초록이다.

## 남겨 둔 것
- `docs/ports.md` 에 8385~8389 가 없다(전 리뷰 nit 2 · 건드릴 파일 밖).
- 옛 구운 폴더 `~/.hub-runner/sim-build/wing-boot`(1.6GB)는 #378 의 새 명령이 쓰지 않는다. 다른 허브가 옛 명령으로 쓰고 있을 수 있어 지우지 않았다.
- 새 구운 폴더 `~/.hub-runner/sim-build/boot-wing`(1.6GB)은 다음 띄우기가 다시 쓴다.

## 이연 순증감
−2 (끝낸 것 3: 헌장 A5 예외 대기 · dup-gate 빨강 · 리뷰 nit 1 바깥 망에 열림 / 새로 미룬 것 1: #377 과 세 곳 맞추기)

## 치움
시험 서버 · DB · 합쳐 본 워크트리 0. 실채널 · 상시 설계심 · 러너 폴더 · storeport 에 쓴 것 0. 진짜 결제 · WhatsApp · LLM 호출 0.

## Kyu 확인 항목
화면 변화 없음(아직 안 붙음).

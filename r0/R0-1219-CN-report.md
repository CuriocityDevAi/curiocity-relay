R0-1219-CN · relay #394 APPROVE · blocker 0 nit 4 · 범용 5항 통과 1/해당 없음 4 (빠짐 0) · 본 head 177a1ec1a668fb38d0806f658266da21f5db690f

## 쉬운 말 결론
1. **정말 되나**: 됩니다. 상담봇 · Wing · 굽기가 있는 전구 견본을 이 가지로 직접 켜고 껐습니다. 모두 화면이 떴고(200), 끈 뒤 남은 프로세스 · 포트 · 굽기 흔적은 0이었습니다.
2. **전과 같은가 · 안전한가**: 상담봇과 Wing은 전처럼 뜹니다. 굽는 도중 끄기와 동시에 두 번 켜기도 깨끗하게 정리됩니다. 남이 구워 둔 상시 캐시는 읽기만 하고 지우지 않습니다.
3. **머지해도 되나**: 됩니다. 남은 것은 작은 다듬을 점(nit) 4개뿐입니다.

Kyu 확인 항목: 없음

- PR 리뷰 주소(확인함 · 리포 CuriocityDevAi/curiocity-relay · PR 394): https://github.com/CuriocityDevAi/curiocity-relay/pull/394#pullrequestreview-6432322192
  - 같은 계정이라 `--approve`는 "Can not approve your own pull request"로 막혔습니다. 그래서 COMMENT 리뷰로 올렸고, 본문 첫 줄이 `판정: APPROVE`입니다. 리뷰가 붙은 commit_id는 177a1ec와 같습니다.
- head 확인: 시작할 때와 리뷰를 올리기 직전 모두 177a1ec1a668fb38d0806f658266da21f5db690f(바뀌지 않음).
- CI(PR): charter · dup-gate · result · sim-unit · toy/replay 모두 pass, sim-e2e는 skipping.

## 실제로 친 명령 · 종료 코드 · 합계
(리뷰어 워크트리 ~/projects/curiocity-relay-wts/R0-1219-CN · detached 177a1ec · 코드 수정 0)
| 명령 | 종료 | 결과 |
| --- | --- | --- |
| `cd sim && npm run test:unit` | 0 | 796 통과 · 실패 0 · 바닥 796 |
| `node --test sim/core/boot/__tests__/sim-up.test.mjs` | 0 | 18/18 |
| `node --test scripts/__tests__/cmds.test.mjs` | 0 | 22/22 |
| `bash scripts/sim-charter-check.sh --mode report` (PR / origin/main) | 0 | 36 / 36 |
| `node scripts/sim-up.mjs careagent-admin on` → `off` (포트 18611) | 0 / 0 | 12초 · `/` 200 · 끈 뒤 프로세스 0 · 포트 0 |
| `node scripts/sim-up.mjs wing on` → `off` (포트 18621) | 0 / 0 | 137초 · `/` 200 · 끈 뒤 프로세스 0 · 포트 0 |
| `node scripts/sim-up.mjs toy-replay on` → `off` ×2 (포트 18631) | 0 | 21초 · 10초 · 200 · 남은 것 0 |
| 굽는 도중 `off` (포트 18641) | 0 | `화면 굽는 중 · … 1초 지남`이 보임 · 프로세스 0 · 미러 워크트리 수 그대로(5) · `sim-up-*` ref 0 · 반쯤 구운 것 0 |
| `on`을 동시에 두 번 | 1 / 0 | 하나만 뜸 · 한 번만 구움 · 끈 뒤 남은 것 0 |
| 굽기 실패 · 강제 종료 | — | 단위 시험(sim-up.test 230행)으로만 확인. 실제로 일으켜 보지는 않음(미검증) |

모든 실행 조건: `SIM_CHANNEL=off`, 임시 `SIM_UP_HOME`(스크래치), `SIM_BOOT_ALWAYS_ON=''`. 실채널 · 8094/8095 · 러너 폴더 · Air에는 쓴 것이 0입니다. 진짜 LLM · WhatsApp · 결제 호출도 0입니다.

## 디스크(지우지 않음 · 이 맥은 47%이고 Air 수치는 아님)
- 켜는 동안 `SIM_UP_HOME`는 약 1.6MB, 끈 뒤에는 0.4~0.5MB(로그 · last.json · 빈 run/)가 남습니다.
- `.baked`에는 화면마다 지금 sha 하나만 남습니다. toy는 8KB입니다. POS는 약 10MB로 추정합니다(상시 캐시의 한 sha가 pos 8.2MB + cd 1.9MB). 상시 캐시에 같은 sha가 있으면 새로 굽지 않아 0입니다.
- 굽는 동안에는 원본 전체를 임시로 checkout했다가 지웁니다(toy는 13.5k 파일). POS 굽기 최대치는 미검증입니다. 진짜 POS 굽기는 남의 미러(`~/projects/pos-m3`)에 ref를 쓰기 때문에 돌리지 않았습니다.
- 참고로 상시 캐시 크기: fork-dist 204MB · storeport-cd-dist 108MB(이 맥).

## nit 4(머지를 막지 않음 · 자세한 것은 리뷰 본문)
1. 동시에 두 번 켜면 진 쪽이 **지난 실행의 까닭**("끄라는 말을 받음")을 보입니다. main에도 있던 동작입니다.
2. 굽는 도중 끄면 `run/bake.json`이 남습니다. 다음 켤 때 지워집니다.
3. `current()`의 `p.pid === c.bake?.pid` 조건이 사실상 쓰이지 않습니다(`left`가 이미 ours로 걸러져 있음). 굽는 pid가 먼저 끝나고 그 그룹만 남은 드문 경우에는 그룹이 정리되지 않습니다.
4. 같은 sha의 캐시가 없으면 켤 때마다 원본 전체를 checkout합니다. 디스크는 쌓이지 않습니다.

## 미검증
- Wing을 main과 이 가지로 번갈아 재는 빠르기 비교(이 가지만 1회 137초).
- 진짜 POS · 묶음 앱을 굽고 켜는 것, 메모리가 모자랄 때, 인터넷이 끊겼을 때.

이연 순증감: +0 (새로 미룬 것 0 − 끝낸 것 0 · nit은 M1 몫으로 남김)

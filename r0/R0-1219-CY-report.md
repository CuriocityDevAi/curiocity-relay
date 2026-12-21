R0-1219-CY · relay #401 APPROVE · blocker 0 nit 3 · 범용 5항 통과 2/해당 없음 3 (빠짐 0) · 본 head 6407798370200a3fc010d88e455290dde0c515d8

## 쉬운 말 결론
1. **정말 되나 — 예.** 가게 한 벌을 새로 켜고 걷기를 한 번 돌리니 5개 모두 초록이다. 지난번 빨강이던 ② ④ ⑤ 도 통과했다. 단, 기본 포트를 다른 허브가 쓰고 있어서 포트 숫자만 임시로 바꿔 켰다.
2. **안전한가 — 예.** 기다리기는 시간이 아니라 화면 상태를 본다. [BUILD] 밖 두 파일은 시험 하나와 시험 개수 숫자라 제품 동작은 바뀌지 않는다.
3. **머지해도 되나 — 예.** 다만 제품 문제는 남아 있다: Wing 상품 화면을 열자마자 담기를 누르면 담기가 씹힌다(M3 확인 · storeport 일감).

## PR 리뷰
- 리포 · 번호 두 번 확인: `CuriocityDevAi/curiocity-relay` #401 (시작 때와 올리기 직전 · head 같음)
- 리뷰 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/401#pullrequestreview-6433486424 (`curiocity-relay/pull/401` 확인 · COMMENT · 첫 줄 `판정: APPROVE`)

## 실제로 친 명령 · 종료 코드 · 합계
환경 값: `SIM_UP_HOME=<scratch> SIM_UP_PORT=8590 SIM_CHANNEL=off`

| 명령 | 결과 |
| --- | --- |
| `cd sim && npm run test:unit` | exit 0 · 파일 64 · 838개 · 바닥 838 · 문제 0 |
| `bash scripts/sim-charter-check.sh --mode report` | 합계 36 (M3 · R0-CV 가 잰 main 도 36 · 이번에 main 은 다시 안 잼) |
| `node scripts/sim-up.mjs store on` (기본 포트) | exit 1 · 8386 을 M0-1219-BT 가 사용 중 · 남의 것은 안 끔 |
| 같은 명령 (838x → 848x 임시) | exit 0 · 2분 |
| `node sim/core/walk/run.mjs sim/apps/one-shop --url http://127.0.0.1:8590/` | **exit 0 · 걷기 5/5 · 사진 20장** (16/16 · 28/28 · 35/35 · 28/28 · 28/28) |
| `product-pickup` 단계를 일부러 빼고 `node --test sim/verify/one-shop-walks.test.mjs` | 빨강 · 4 통과 1 실패 (되돌림) |
| 되돌린 뒤 그 시험 + `run.test.mjs` | 25 통과 · 0 실패 |
| `node scripts/sim-up.mjs store off` | exit 0 · 남은 프로세스 0 · 포트 8485–8489 · 8590 LISTEN 0 |
| CI #401 | charter · dup-gate · sim-unit · toy/replay · result 초록 · sim-e2e 건너뜀 |

사진: `~/.hub-runner/sim-walk/one-shop/2026-12-21T00-33-21-626Z`

## 임시로 바꾼 것
- 내 워크트리(`curiocity-relay-wts/R0-1219-CY`)에서만 one-shop · wing 설정과 walks.json `values` 의 포트 숫자를 바꿨다. 걷기 단계는 그대로. `git checkout` 으로 되돌림 · 커밋 0.
- 공용 굽기 자리(`~/.hub-runner/sim-build/boot-one-shop`)의 Wing 화면이 848x 값으로 다시 구워졌을 수 있다. 값이 다르면 다시 굽는 구조라, 다음에 기본 포트로 켜는 사람은 한 번 더 오래 걸릴 수 있다.

## nit
1. 안내 5절: "이름을 바꾸면 Wing 에 바로" 와 "옛 번역 이름이 남는다" 가 어긋난다.
2. 담기가 씹히는 제품 문제가 안내의 "아직 안 됨" 에 없다(PR 본문 · walks.json 주석에만 있음).
3. ③ `wing-renamed` 사진에 바뀐 이름이 안 찍힌다(글 확인 단계는 통과).

## 범용 5항
1 해당 없음(intake 안 씀) · 2 통과(설정의 모든 칸) · 3 해당 없음 · 4 해당 없음 · 5 통과(36 · 새 코어 코드 0).

## 미검증
- 기본 포트(8385–8389)로 켠 5/5 는 직접 못 돌렸다. 근거는 M3 의 두 번 연속 5/5 로그.
- 이번 걷기는 1회. 담기가 씹히는 제품 원인은 따로 재현하지 않음.
- `ds` 명령 자체는 안 침(`node scripts/sim-up.mjs` 로 대신).

## Kyu 확인 항목
없음

## 이연 순증감
새로 미룸 0 − 끝낸 미룸 0 = **0**

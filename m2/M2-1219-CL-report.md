M2-1219-CL · storeport #731 · route 빠르게 · CI

**쉬운 말 결론**
1. 무거운 검사를 어디로 보낼지 정할 때 하는 "클라우드 사용량 세기"가 140초에서 약 20초로 줄었습니다(작업용 Mac 에서 실제 GitHub 를 읽어 잼).
2. 세는 규칙과 하루 한도 8 은 그대로입니다. 오늘은 마침 한도를 다 쓴 날인데, 옛 판과 새 판의 답이 같았습니다(8건 사용 · 한도 8).
3. PR #731 을 열었습니다. CI 는 줄을 서 있어 아직 초록이 아닙니다.

**못 해 본 것 · 미검증**
- CI 안에서 `route` 가 실제로 몇 초 걸리는지: 미검증. #731 의 `route` 를 9분 기다렸지만 시작하지 않았습니다. 이 PR 의 `route` 가 새 코드로 돌므로 그 로그로 볼 수 있습니다.
- `PARTNER_REPO`(다른 리포 사용량 합산)를 켠 상태의 실제 API: 미검증. 같은 함수를 한 번 더 부르는 구조이고, 이 부분은 고치지 않았습니다.
- ubuntu 실행기에서의 동작: 미검증. 시험은 Mac(bash 3.2)에서만 돌렸습니다.

## 바꾼 것
- `.github/scripts/route-heavy.sh`: 실행별 잡 목록을 한 번에 8개씩 읽음(`CLOUD_SCAN_PARALLEL=8`). 세기는 전과 같은 순서로 함. 하나라도 못 읽으면 전처럼 iMac 대기.
- `.github/scripts/route-heavy.test.sh`: 시험 7개 추가.

## 전 / 후 (`route-heavy.sh --quota` · REPO=CuriocityDevAi/storeport)
| | 걸린 초 | 출력 |
|---|--:|---|
| 전 | 140.0 | `8 8 false` |
| 후 1회차 | 19.8 | `8 8 false` |
| 후 2회차 | 20.5 | `8 8 false` |

## 내기 전에
- 한도 8 다 썼을 때 결과가 전과 같은지: 같음. (1) 녹화한 실제 API 응답을 옛 판 · 새 판에 똑같이 먹임 → 둘 다 `8 8 false`. (2) 가짜 API 로 "한도 다 씀 → iMac 대기" 경우들이 두 판 모두 통과.
- 스스로 깨 보기: 잡 목록 1개만 실패(첫째 · 마지막) → iMac 대기. 첫 답이 가장 늦게 옴 → 순서 판정 그대로. 실행 20개(묶음 8 초과) → 정확히 셈. 임시 폴더 안 남음. 모두 통과.
- 같은 실행이 목록에 두 번 나오면 두 읽기가 한 파일에 겹쳐 쓸 수 있어, 한 번만 읽게 막음(전용 시험은 없음).

## 실측 증거
- `bash .github/scripts/route-heavy.test.sh` → 120/120 · 종료 0 (고치기 전 113/113)
- 새 시험을 옛 판에 돌림 → 119/120 · 실패 1개 = "동시에 읽음"(기대대로)
- `bash .github/scripts/light-fallback.test.sh` → 36/36 · 종료 0
- `pnpm run check:pr` → PASS=5 FAIL=0 · 종료 0 (앱 변경이 없어 lint · typecheck · 단위 시험은 건너뜀)
- `git ls-remote origin M2-1219-CL` = 내 HEAD = `709db5ee`
- #731 CI(약 21:30 WIB): `actionlint` · `check` 통과 · `route` · `changes-filter` · `markers-and-forbidden` 대기

## 선택지
- A `xargs` 로 8개씩 / B bash 백그라운드 / C GraphQL 로 한 번에
- 채택: A
- 이유: 실행기의 bash 가 3.2 라 B 는 동시 수 제한이 번거롭고, C 는 세는 규칙을 다시 써야 해서 결과가 달라질 위험이 있음

## 다음 일감으로
1. #731 의 `route` 로그에서 실제 걸린 초 확인.
2. `route-heavy.test.sh` · `light-fallback.test.sh` 를 부르는 곳을 워크플로 · `package.json` · `scripts/` 에서 찾지 못함 → 손으로 돌릴 때만 지켜짐. CI 에 넣을지 판단 필요.

이연 순증감: **+1** (새로 미룬 것 2 = 위 두 줄 · 끝낸 미룬 것 1 = M0-1219-CK 제안 2)

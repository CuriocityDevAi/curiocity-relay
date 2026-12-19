R0-1219-D · relay #361 APPROVE · blocker 0 nit 2 · 범용 5항 통과 1/해당 없음 4 (빠짐 0) · 본 head 2dce6b7de3cbdb10c686abc9d3faf03a12c71efa

**쉬운 말 결론**
1. 정말 된다. 시험이 하나라도 돌고 있으면 iMac 임시 파일을 하나도 안 지운다. 지난번에 지워지던 폴더들도 이번에는 모두 남았다.
2. 안전하다. 오래 밀리거나 자리가 모자라면 iMac 상태 보고에 경고가 남고, 그 경고 때문에 iMac 이 "죽음"으로 보이지는 않는다. 다만 tower 화면에는 아직 경고가 안 보인다.
3. 머지해도 된다. 머지 뒤 iMac 에서 pull 을 한 번 해야 실제로 반영된다.

막힌 것: 없음.

- 리뷰: https://github.com/CuriocityDevAi/curiocity-relay/pull/361#pullrequestreview-6419587191 (올리기 전 리포 · 번호 · head 확인, 올린 뒤 주소가 `curiocity-relay/pull/361` 임을 확인 · COMMENT 리뷰 · 첫 줄 `판정: APPROVE`)
- Kyu 확인 항목: 없음(기계 안쪽)

## 지난 지적 대조 (R0-1219-A)
| 지적 | 지금 |
|---|---|
| Blocker: 비상 청소가 쓰는 폴더를 지움 | 해결. 비상 청소 코드가 없어졌다 |
| nit 1: `lsof` 가 한글 이름을 바꿔 찍음 | 해결. 해당 코드가 없어졌다 |
| nit 2: `ps` 빈 출력을 "잡 없음"으로 봄 | 해결. "잡 있음"으로 본다 |
| nit 3: `current_gb=0.0` 은 근거로 약함 | PR 본문에서 인정. 코드 변경 없음이 맞다 |
| nit 4: relay CI 가 이 bash 시험을 안 돌림 | 그대로 남음 |

## Nit (머지를 막지 않음)
1. 경고가 `imac.json` 과 heartbeat 커밋 제목에만 남고 tower 화면에는 안 보인다. 후속 티켓을 권한다(M3-1219-C 리포트의 권장안과 같음).
2. relay CI 가 `scripts/test/ci-box-*.test.sh` 를 안 돌린다.

## 깨 보기 (임시 HOME · 임시 폴더 · bash 3.2.57)
폴더 6개: 방금 읽기만 한 캐시 · `cp -pR` · `ditto` · `mv` 로 방금 만든 것 · 한글 이름 · `jest_dy`

| 경우 | 남은 폴더 |
|---|---|
| 도는 잡 × 기록 없음 · 25 · 73 · 500시간 × `--force` 유무 (8가지) | 6/6 |
| 진짜 `Runner.Worker` 이름 프로세스 + 진짜 `ps` · 긴 경로 | 6/6 (끝난 뒤 다시 돌리면 0/6) |
| `ps` 실패 · `ps` 빈 출력 · python3 실패 · `_diag` 못 읽음 | 각각 6/6 |
| 첫 확인 직후 잡 시작 | 6/6 |
| 2개 지운 뒤 잡 시작 | 4/6 · 거기서 멈춤 · 도장 없음 |
| 잡 없음 | 0/6 |

남은 자리 14GB · 1GB 조건은 PR 의 시험(55개 안)으로 확인했다.

## 새 경고가 다른 판정을 깨뜨리나: 아니다
- **tower**: `judgeImacCi` · `applyMachineTruth` · `computeImacHbAlerts` 에 health `ok` · `warn` · `bad` 를 넣어 보니 결과가 같다(online · 경보 0 · 러너 4대 online).
- **peer-watch**: 커밋 제목의 앞부분만 본다. 뒤의 `health=warn` 은 영향이 없다.
- **merge-gate**: swap · load · ts 만 읽는다.
- **storeport `route-heavy.sh`**: `imac.json` 을 읽지 않는다. 대기 중인 잡으로 판단한다.

## 실행한 명령
| 명령 | 결과 |
|---|---|
| `/bin/bash -n` (세 파일) | 종료 0 |
| `/bin/bash scripts/test/ci-box-cleanup-tmp.test.sh` | PASS 55 · FAIL 0 · 종료 0 |
| `/bin/bash scripts/test/ci-box-health.test.sh` (임시 HOME · 가짜 `getconf`) | PASS 47 · FAIL 0 · 종료 0 |
| `node --test` ci-box-find-node + tower-gh-truth | 56/56 · 종료 0 |
| 깨 보기 스크립트 `probe.sh <cleanup-tmp.sh>` (위 표) | 종료 0 |
| tower 판정 비교 `node judge.mjs` | 종료 0 |
| `git merge-tree --write-tree origin/main HEAD` | 충돌 없음 · 종료 0 |
| `gh pr checks 361` | charter · dup-gate · sim-unit 초록 |

## 범용 5항
1. intake app 필드: 해당 없음 · 2. 레인 수: 해당 없음 · 3. whereOf: 해당 없음 · 4. 단계 사진: 해당 없음 (`sim/**` · 화면 변경 없음)
5. 앱 이름 · 경로: 통과. CI 로그 head 41 = main 41. 로컬에서는 head 36 만 쟀고, 로컬 main 값은 파일 일부만 풀어 재서 쓰지 않았다.

## 미검증
- iMac 의 실제 plist 경로 · 현재 커밋 · 실기 동작 (접속하지 않음)

## 이연 순증감
- **0** = 새로 미룬 것 0 − 끝낸 미룬 것 0
- 이미 있던 이연 유지 2: tower 에 health 경고 표시(M3-1219-C) · iMac plist 경로와 커밋 확인(R0-1219-A)
- 코드 변경 0 · 커밋 0 · 실채널 쓰기 0 · 리뷰용 워크트리 삭제함

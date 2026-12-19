R0-1219-E · relay #367 APPROVE · blocker 0 nit 3 · 본 head 3ed605c667a01d95cabf2445980a9f15a3eafc51

**쉬운 말 결론**
1. 정말 되나: 됩니다. 가짜 값을 넣어 보니 iMac 이 warn · bad 면 까닭 한 줄이 뜨고, 정상이면 조용했습니다.
2. 안전한가: 안전합니다. iMac 생사 판정과 러너 대수는 그대로이고, main 에 없던 시험 실패는 0 입니다.
3. 머지해도 되나: 됩니다. 다만 까닭이 여럿이면 첫 화면에서 뒷부분이 잘립니다(나중에 손볼 일).

리뷰 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/367#pullrequestreview-6421631224 (COMMENTED · commit 3ed605c66 · 본문 첫 줄 `판정: APPROVE`)

## 리뷰 본문
판정: APPROVE

R0-1219-E · blocker 0 · nit 3 · 본 head 3ed605c667a01d95cabf2445980a9f15a3eafc51

**확인한 것**
- 시험 `node --test scripts/__tests__/tower-computed.test.mjs scripts/test/ci-watch-*.test.mjs` : main(4f13f3fa0) 406 중 400 통과 · 6 실패 / head 414 중 408 · 6 / main+head 병합 414 중 408 · 6. PR 에만 있는 실패 0.
- 까닭: 지금 main 의 `health.sh`(#361 포함)가 적는 10가지(자리 부족은 문턱 2개)가 문구 9개에 모두 걸립니다. 모르는 까닭은 원문 그대로 나옵니다.
- 가짜 `imac.json` 으로 `tower.mjs --once --live` 를 main · head 비교: ok / 칸 없음 / ok+unknown_* 만 → 조용함 · warn 노랑 · bad 빨강 · reasons 빈 배열 → "이상 있음 · 까닭은 안 적힘" · 낡은 heartbeat → "끊김" 다음 줄에 까닭.
- 생사 판정: `gh-truth.mjs` 안 바뀜. 리스너 4 · 2 · 0 화면 비교에서 달라진 것은 문제 수 · iMac 줄 · 밀려난 줄 · 버전/경고 표시뿐.
- 바뀐 파일 2개 · `merge-tree` 충돌 0 · CI 3/3 초록.

**nit (머지를 막지 않음)**
1. 까닭이 여럿이면 첫 화면에서 잘립니다. 7가지를 넣으면 폭 120 은 "…러너 4개…", 폭 80 은 "남은 메모리 9% · 남은 자리 1…" 까지만 보입니다. 순서가 `health.sh` 순서라 러너 꺼짐 같은 큰 까닭이 뒤로 갈 수 있습니다. 상세 화면 줄바꿈은 코드로만 확인했습니다.
2. 첫 화면 문제 칸은 3줄이고 main CI 경보가 앞섭니다. main CI 빨강이 3건 이상이면 iMac 줄은 "+N" 뒤로 갑니다(코드 확인 · 기존 끊김 경보도 같음).
3. `D1219-health-sh` 시험은 `reasons.append(f"…")` · `"_unknown":"…"` 꼴만 찾습니다. 다른 꼴로 새 까닭을 적으면 놓치고, relay CI 는 이 시험을 돌리지 않습니다.

미검증: 진짜 iMac 이 warn/bad 를 적은 상태 · 웹 화면.

## 실제로 친 명령 · 종료 코드
| 명령 | 결과 |
|---|---|
| `gh pr view 367 -R CuriocityDevAi/curiocity-relay --json headRefOid,…` | head 3ed605c66 · 리뷰 직전에도 같음 · OPEN |
| `node --test scripts/__tests__/tower-computed.test.mjs scripts/test/ci-watch-*.test.mjs` (main 4f13f3fa0) | 종료 1 · tests 406 · pass 400 · fail 6 |
| 같은 명령 (head 3ed605c66) | 종료 1 · tests 414 · pass 408 · fail 6 |
| 같은 명령 (origin/main 4b6e023a + head 병합 트리) | 종료 1 · tests 414 · pass 408 · fail 6 · main 에 없던 실패 0 |
| `node --test scripts/test/ci-watch-w121.test.mjs` (병합 트리) | 13/13 통과 |
| `git merge-tree --write-tree origin/main 3ed605c66` | 종료 0 · 충돌 0 · 바뀌는 파일 `scripts/tower.mjs` · `scripts/test/ci-watch-w121.test.mjs` |
| `judge_health …` (병합 트리 health.sh 에서 함수만 실행) → `imacReasonText` | 나온 까닭 모두 쉬운 말로 바뀜 (`unknown_netspeed` · `unknown_tailscale` · `root_disk_…_lt_15` 는 별도 실행에서 확인) |
| `node scripts/tower.mjs --once --live --width=120/80` (임시 사본 저장소 · 가짜 imac.json · 임시 HOME) | main · head 모두 종료 0 |
| `gh pr review 367 … --comment` | 종료 0 |

## 시험 실행 로그 요약 (main · head 공통 실패 목록, 동일)
```
scripts/test/ci-watch-m2-1129-k.test.mjs
T-K1: R0 done claim + APPROVE 리포트 → ciJobsDoneToday 증가, inProgress 제외
T-N1: buildExtendedView — origin/main done claim → doneToday 반영 (stale 방지)
T-N2: buildExtendedView — origin/main done+no-PR → inProgress 0건 (stale 방지)
T-Q1: 허브 큐 — 대기만 (실행 없음): └ 줄 없음
T-W6: renderV2 — 폭 80 에서 모든 줄 표시폭 ≤ 80
```

## 넣어 본 값 → 첫 화면 줄 (head · 폭 120)
| 넣은 값 | 색 | 줄 |
|---|---|---|
| ok · reasons 빈 배열 | — | 없음 |
| warn · 청소 75시간 | 노랑 | iMac 청소가 75시간 밀림 |
| bad · 자리 12GB | 빨강 | iMac 남은 자리 12GB |
| health 칸 없음 | — | 없음 |
| bad · reasons 빈 배열 | 빨강 | iMac 이상 있음 · 까닭은 안 적힘(health=bad) |
| warn · `fan_broken_x9` | 노랑 | iMac fan_broken_x9 |
| bad · 30분 낡음 | 빨강 2줄 | heartbeat 끊김 … / iMac 남은 자리 3GB (끊기기 전 마지막 보고) |
| ok · unknown_* 만 | — | 없음 |
| bad · 까닭 7개 (폭 120) | 빨강 | iMac 남은 메모리 9% · 남은 자리 12GB · 시험 폴더 남은 자리 8GB · 러너 4개… |
| 같은 값 (폭 80) | 빨강 | iMac 남은 메모리 9% · 남은 자리 1… |

## 참고
- 첫 주입 실행은 임시 저장소에 상태 가지 하나가 없어 git fetch 가 실패했고, 그때는 iMac 줄이 안 떴습니다(GitHub 확인 불가면 판정을 안 하는 기존 동작). 가지를 만든 뒤 다시 돌린 결과가 위 표입니다.
- 리뷰 중 origin/main 이 4f13f3fa0 → 4b6e023a 로 움직여 병합 트리는 새 main 으로 확인했습니다.
- 미검증: 진짜 iMac 의 warn/bad 상태 · 웹 화면 · 상세 화면 줄바꿈(코드로만) · main CI 빨강 3건 이상일 때 화면(코드로만).

## 선택
- 선택지: (a) 잘림을 CHANGES 로 (b) nit 로 두고 APPROVE
- 채택: (b)
- 이유: 경보 줄은 색과 함께 뜨고 고정 머리의 blocker 6가지에 해당하지 않는다.

## 이연 순증감
- **+3** = 새로 남긴 nit 3 − 끝낸 미룬 것 0 (일감으로는 발부하지 않음)
- 코드 수정 0 · commit/push 0 · 머지 안 함 · 워크트리 `~/projects/curiocity-relay-wts/R0-1219-E` 는 남겨 둠

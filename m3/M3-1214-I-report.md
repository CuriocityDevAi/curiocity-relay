M3-1214-I · storeport #587 · APPROVE · blocker 0 · nit 2

## 쉬운 말 결론
1. 고친 뒤에 조용히 안 돌게 된 시험은 없다. 전체 81개 파일이 전과 똑같이 돌고, 항상 빨강이던 `draft-orders` 도 초록이 됐다.
2. 첫 CI 의 빨강은 이 PR 탓이 아니다. main 에서도 같은 자리, 같은 값으로 실패했다. 다시 돌린 CI 는 모두 초록이다.
3. 다만 그 빨강은 제품 고장일 수도 있다. QR 결제 손님에게 포인트는 쌓였는데 손님 화면에 "Points earned" 가 안 뜨는 경우다. 따로 확인하는 일을 발부하기를 권한다.

- 판정 코멘트: https://github.com/CuriocityDevAi/storeport/pull/587#issuecomment-7682562728
- 중간 결과 코멘트: https://github.com/CuriocityDevAi/storeport/pull/587#issuecomment-7682138771

## 1. 시험 수 전/후 (main `681ea12` · PR `6e019c6`)
| `it.sh` 에 준 이름 | 전 | 후 | 빠진 파일 |
|---|---|---|---|
| 없음(전체) | 81개 (1개는 두 번) | 81개 | 0 |
| `draft-orders` | 2개 (1개는 두 번) | 2개 | 0 |
| `customer` (여러 파일에 맞는 이름) | 9개 | 9개 | 0 |
| `tenders draft-orders` (이름 2개) | 2개 | 2개 | 0 (둘 다 `tenders` 만 봄 · nit 1) |

위 표는 고른 파일 목록만 뽑은 것이다. 아래는 `bash scripts/it.sh` 전체를 실제로 돌린 결과다.

| 전체 실행 | 종료 코드 | 초록 파일 | 통과 | 실패 | 건너뜀 | todo | 시간 |
|---|---|---|---|---|---|---|---|
| 전 | 1 | 80/81 | 885 | 6 (`draft-orders`) | 8 | 1 | 34분 10초 |
| 후 | 0 | 81/81 | 885 | 0 | 8 | 1 | 33분 52초 |

통과 수가 같은 까닭: 전에는 `split-pending-draft-orders` 6개를 두 번 셌고 `draft-orders` 6개는 실패했다.

## 2. CI
- CI 는 `it.sh` 가 아니라 `test-integration-pos.sh` 를 부른다(`.github/actions/heavy-steps/action.yml:142`). 이 파일은 바뀌지 않았다.
- 통합 시험: main CI 와 PR CI(다시 돌린 것) 모두 81개 파일 · 885 통과 · 8 건너뜀 · 1 todo.
- 단위 시험: 1,125 → 1,126 통과(새 시험 1개). 새 시험은 옛 `it.sh` 에서 빨강, 새 `it.sh` 에서 초록이다.

## 3. 첫 CI 의 빨강 `m2-1213-p-returning-customer`
| | 1번째 | 2번째 | 3번째 |
|---|---|---|---|
| main | 초록 | 초록 | **빨강** |
| PR | 초록 | 초록 | 초록 |

- main 의 실패는 첫 CI 와 같은 칸이다: 새 손님 · QRIS · 결제 전 확인. 포인트는 320 쌓였는데 `points_earned` 가 null 이다.
- 같은 파일의 다른 칸("주문을 만든 지 10분 넘음")도 12-13 main CI(`beeda2c`)에서 한 번 빨강이었다. 까닭은 보지 않았다.
- 추정(코드만 읽음): `register_session/service.ts` 의 `patchSnapshotReceiptByOrder` 는 영수증 값을 읽고 합친 뒤 통째로 다시 쓴다. 그 사이에 적립이 320 을 적으면 옛 값 0 으로 덮을 수 있다. 그러면 늦게 뜨는 것이 아니라 끝까지 안 뜬다.
- 권장: 이 칸에서 null 이 나온 뒤 몇 초 더 지켜봐, 늦게 적히는지 덮여서 사라지는지 가린다.

## 4. 시간
늘지 않았다(로컬 전체 18초 짧음 · 오차 수준). CI 가 쓰는 명령은 그대로라 CI 시간에는 영향이 없다.

## 5. ci-summary 상태
all green · 커밋 `6e019c6` = PR head · 2026-12-13 23:23 UTC. `heavy-mac-pos` 32분 31초, `heavy-mac-cd` 1분 34초. `heavy-cloud` 는 건너뜀(맥에서 대신 돌았다).

## nit (머지를 막지 않음)
1. `it.sh` 는 첫 번째 이름만 쓰고 나머지는 말없이 버린다. 이 PR 전부터 그랬다.
2. 새 단위 시험이 `draft-orders` 에 맞는 파일을 정확히 2개로 못 박았다. 그런 이름의 시험이 새로 생기면 `it.sh` 가 멀쩡해도 빨강이 된다.

## 미검증
- `points_earned` null 이 제품 고장인지 시험이 일찍 읽은 것인지.
- 이 PR 에서 그 시험이 3번 모두 초록인 것은 우연일 수 있다. main 처럼 가끔 흔들린다고 봐야 한다.
- 전/후 전체 실행은 같은 맥에서 동시에 돌렸다. 하나만 돌릴 때의 시간은 재지 않았다.

## 이연 순증감
0 (새로 미룬 것 0 · 끝낸 것 0. null 확인은 M0-1214-J 가 이미 미뤄 둔 것이다)

## 증거
- 로그: `/Users/kyu.lee/curiocity-live/m3-1214-i-logs/` (`full-main.log` · `full-pr.log` · `ret-main-1~3.log` · `ret-pr-1~3.log` · `ret-summary.txt` · `list-*.txt` · `unit-*.log` · `ci-*.log`)
- CI: https://github.com/CuriocityDevAi/storeport/actions/runs/49170357700
- 코드 변경 없음 · 실제 Xendit 호출 없음(흉내만) · 로컬 임시 DB 만 사용 · 리뷰용 worktree 2개는 치웠다

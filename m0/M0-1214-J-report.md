M0-1214-J · storeport #587 · draft-orders 묶음 빨강의 까닭 = 시험 명령 `it.sh` 가 이름 끝이 같은 시험 파일 2개를 한 번에 띄워서 · 연속 초록 5번

**머지 전 확인 필요**: #587 의 첫 CI 는 빨강이다. 다른 시험 1개(`m2-1213-p-returning-customer`)가 실패했고, 실패한 잡만 다시 돌려 두었다. 결과는 아직 못 봤다.

## 쉬운 말 결론
1. 제품 고장이 아니라 시험을 돌리는 명령의 실수였다. `draft-orders` 를 부르면 `split-pending-draft-orders` 까지 같이 떠서, 나중에 뜬 쪽이 항상 시작하지 못했다.
2. 이제 시험 파일을 한 번에 하나만 띄운다. `draft-orders` 묶음은 5번 연속 초록이고, 전체 81개 파일도 모두 초록이다. 제품 코드는 바꾸지 않았다.
3. 전체를 거꾸로 돌려도 81개 모두 초록이라, 순서에 기대는 시험은 나오지 않았다. 대신 CI 에서 가끔 실패하는 것으로 보이는 시험을 1개 새로 봤다(아래 4번).

## 1. 재현 (main `681ea12`)
| 명령 | 1번째 | 2번째 | 3번째 |
|---|---|---|---|
| 묶음 `bash scripts/it.sh draft-orders` | 종료 1 · 6개 실패 | 종료 1 · 6개 실패 | 종료 1 · 6개 실패 |
| 그때 시작하지 못한 파일 | `draft-orders` | `split-pending-draft-orders` | `split-pending-draft-orders` |
| `draft-orders` 파일만 | 종료 0 · 6개 통과 | 종료 0 · 6개 통과 | 종료 0 · 6개 통과 |

실패 값은 주문이나 금액이 아니다. 시험 전 서버를 띄우다가 `Loaders for module Loyalty failed: Method Map.prototype.set called on incompatible receiver` 가 났고, 그 뒤 `integration-tests/pos/helpers.ts:70` 에서 `Cannot read properties of null (reading 'resolve')` 로 6개가 모두 실패했다.

## 2. 까닭
- `apps/commerce-core/scripts/it.sh:90`(고치기 전): 파일을 이름 패턴 `draft-orders\.spec` 으로 골랐다. 이 패턴에 `split-pending-draft-orders.spec.ts` 도 맞는다.
- 한 프로세스에서 Medusa 서버를 두 번 띄우면 두 번째가 죽는다. 이 사실은 `scripts/test-integration-pos.sh` 머리말에 이미 적혀 있다.
- 앞 시험이 남긴 자료, 도는 순서, 시각은 까닭이 아니다. 두 파일 중 어느 쪽이 나중에 돌든 나중 것이 실패했다.
- CI 가 초록인 까닭: CI 는 다른 명령 `scripts/test-integration-pos.sh:74` 를 쓴다. 거기는 11-20 의 #356 에서 이름 앞을 `/` 로 고정했고, `it.sh` 만 빠졌다.
- 81개 파일 이름을 모두 대조했다. 이렇게 겹치는 것은 `draft-orders` 하나뿐이다.

## 3. 고친 것과 확인
- `it.sh`: 이름 패턴 대신 파일 경로로 하나만 띄운다.
- 새 단위 시험 `it-sh-one-spec-per-run`: 한 번에 한 파일만 고르는지 본다. 옛 `it.sh` 로 돌리면 빨강, 새 것은 초록이다. CI 단위 시험에 들어간다.
- `docs/feature-map.yaml`: 새 시험 파일 한 줄 등록.

| 명령 | 결과 |
|---|---|
| 묶음 `bash scripts/it.sh draft-orders` 5번 | 5번 모두 종료 0 · 파일 2/2 · 12개 통과 · 19~23초 |
| 전체 `bash scripts/it.sh` | 종료 0 · 파일 81/81 · 885 통과 · 8 건너뜀 · 1 todo · 28분 50초 |
| `pnpm run check:pr` | 종료 0 · 5개 항목 통과 · 단위 시험 1,126 통과 / 1 건너뜀 |

건너뛴 8개는 모두 `pos-cd-sync` 파일에 있다. 이 PR 은 그 파일을 건드리지 않았다.

**선택지** · A: CI 처럼 이름 앞을 `/` 로 고정 / B: 파일 경로로 지정
**채택** · B
**이유** · A 는 `pos/` 와 `loyalty/` 에 같은 이름 파일이 생기면 다시 겹친다.

## 4. 순서를 뒤집어 돌린 결과
| 순서 | 파일 | 시험 | 시간 | 순서 탓에 빨강 |
|---|---|---|---|---|
| 원래 순서 | 81/81 초록 | 885 통과 | 28분 50초 | 0 |
| 거꾸로 | 81/81 초록 | 885 통과 | 28분 41초 | 0 |

두 묶음은 같은 맥에서 동시에 돌렸다. 하나만 돌릴 때의 시간은 재지 않았다.

**CI 에서 새로 본 빨강 1개 (고치지 않음)**
- 위치: `integration-tests/loyalty/m2-1213-p-returning-customer.spec.ts:356` · "POS새손님 · QRIS · 결제 전 확인" 칸.
- 값: 포인트는 320 쌓였는데, 손님 화면에 보일 값(`points_earned`)이 320 이 아니라 `null` 이었다.
- 같은 파일이 로컬 전체 묶음 2번에서는 초록이었다. CI 는 이번에 고친 `it.sh` 를 쓰지 않으므로 이 PR 탓일 가능성은 낮다.
- 추정: 이 시험은 적립을 확인한 뒤 0.2초만 더 기다리고 화면 값을 읽는다(`:215`). CI 가 느려 그 안에 값이 안 적혔을 수 있다. 손님 화면에 포인트가 실제로 안 뜨는 고장인지는 가리지 못했다.
- 권장: 별도 발부로 이 칸만 반복해 돌려, 늦게 적히는지 아예 안 적히는지 가린다.

## 미검증
- #587 CI 재실행 결과.
- 위 `null` 의 까닭.

## 이연 순증감
0 (새로 미룬 것 1: `points_earned` null · 끝낸 것 1: `it.sh` 의 draft-orders 빨강)

## 증거
- PR: https://github.com/CuriocityDevAi/storeport/pull/587 (커밋 `6e019c6`)
- CI 첫 실행: https://github.com/CuriocityDevAi/storeport/actions/runs/49170357700
- 로그: `/Users/kyu.lee/curiocity-live/m0-1214-j-logs/` (고치기 전 6개 · 고친 뒤 5개 · 전체 2개 · check:pr · CI 빨강 로그 · 역순 실행 스크립트)
- 실제 Xendit 호출 없음 · 로컬 임시 DB 만 사용 · 개발/운영 DB 접속 없음

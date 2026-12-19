R0-1219-G · relay #369 APPROVE · blocker 0 nit 3 · 본 head 6dfad675bcf5d05032640c336a3fccf61d0462b5

1. 정말 되나: 된다. 실제 GitHub 조회에서 고치기 전에 뜨던 "storeport main CI 실행 없음 · 머지 금지"가 고친 뒤에는 사라졌다.
2. 안전한가: 흉내 시험에서 진짜 빨강 · 취소는 예약 실행이 150개 쌓여도 "실패"로 떴고, 새로 깨진 시험은 0이다. 아주 드문 조회 실패 한 경우는 조용할 수 있다(nit 1).
3. 머지해도 되나: 된다.

Kyu 확인 항목: 없음(거짓 경보가 사라짐).

## 리뷰
- 주소(curiocity-relay/pull/369 확인): https://github.com/CuriocityDevAi/curiocity-relay/pull/369#pullrequestreview-6424071920
- `--approve` 는 "Can not approve your own pull request" 로 막혀 COMMENT 리뷰 · 본문 첫 줄 `판정: APPROVE`.
- head 는 시작 · 끝 모두 6dfad675bcf5d05032640c336a3fccf61d0462b5. PR CI 3/3 초록(sim-unit · charter · dup-gate). 머지 안 함.

## 시험 (tower · ci-watch)
명령: `node --test --test-timeout=60000 $(ls scripts/test/*.test.mjs scripts/__tests__/*.test.mjs | grep -E 'tower|ci-watch')`

| 트리 | 종료 코드 | 합계 | 통과 | 실패 |
|---|---|---|---|---|
| main ba4ca55 | 1 | 697 | 688 | 9 |
| head 6dfad67 | 1 | 697 | 688 | 9 |
| main(#368 포함) + head 합친 트리 | 1 | 707 | 698 | 9 |

- 실패 이름 목록은 셋이 같다. main 에 없던 빨강 0.
- 미검증: 이름에 tower · ci-watch 가 없는 시험(전체 묶음). "고치기 전 코드에서 새 시험 8개 실패"는 다시 돌리지 않았고 아래 흉내로 대신 봤다.

## 흉내 (가짜 gh · main 과 head 의 조회 + 경보 함수)
| 상황 | main | head |
|---|---|---|
| 초록 · 도는 중 | 조용 | 조용 |
| 빨강 · 취소 | 실패 | 실패 |
| 실행 0 | 실행 없음 | 실행 없음 |
| 예약 30 · 150개 뒤 초록 | 실행 없음(거짓) | 조용 |
| 예약 30 · 150개 뒤 빨강 | 실행 없음 | 실패 |
| 예약 150개 뒤 도는 중 / 취소 | 실행 없음 | 조용 / 실패 |
| 실행 목록 · 커밋 파일 조회 실패 | 실행 없음 | 확인 못 함(노랑) |
| 150개 뒤 빨강 + 둘째 조회 실패 | 실행 없음 | 확인 못 함(노랑) |
| 새 손 실행 초록 + 150개 뒤 빨강 + 둘째 조회 실패 | 조용 | 조용(nit 1) |
| 가지 조회 실패 | 조용 | 조용(nit 2) |

## 실제 GitHub (읽기만)
- `node scripts/tower.mjs --once --live` 전(main v1.59): 종료 0 · 문제 3 · "storeport main CI 실행 없음 · 89901d9 · 2896분 전".
- 후(head v1.60): 종료 0 · 문제 2 · main CI 줄 없음.
- storeport 89901d9 실행 25개(ci.yml push 초록 1). 옛 방식의 최근 20개에는 ci.yml 0개.

## 호출 수
- 흉내(리포 1개 · 1회): 초록 · 도는 중 2 → 2. 예약 30개 뒤 초록 3 → 2. 100개 초과 + 빨강 3 → 4(최대 +1).
- tower 전체 호출 수(18 → 17)는 M1 실측값이며 다시 세지 않았다(미검증).
- 응답 크기: storeport 실행 25개에 약 347KB → 100개면 약 1.4MB(한도 4MB 안 · 추산).

## nit
1. 실행 100개 초과 + push 재조회 실패 + 첫 100개 안의 새 초록이면 밀려난 빨강을 놓친다. blocker 로 안 본 이유: main 도 같고, 세 조건이 겹쳐야 한다.
2. 가지 조회 실패는 경보 없이 조용하다(기존 동작).
3. 100개를 넘긴 커밋은 조회마다 +1 호출(30초 주기면 시간당 최대 약 120).

이연 순증감: 0

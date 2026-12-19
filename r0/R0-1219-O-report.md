R0-1219-O · storeport #618 APPROVE · blocker 0 nit 2 · 범용 5항 통과 0/해당 없음 5 (빠짐 0) · 본 head 98a99ceb4a55211a7ccd4f72fd0cc4c985fa4041

## 쉬운 말 결론
1. **정말 되나**: 된다. 남은 케이크 1개에 2명 · 5명 · 20명이 동시에 주문해도 매번 한 명만 성공했고, 마감(2일 전 17시)과 14일 계산은 1초 단위로 맞았다.
2. **전과 똑같은가/안전한가**: 그렇다. 새 표 4개만 더하고 되돌려지며, 기존 표 142개는 그대로다. 기존 POS 시험도 CI 에서 초록이다.
3. **머지해도 되나**: 된다. 다음 일감 S6 을 만드는 사람은 아래 nit 1 을 먼저 봐야 한다.

Kyu 확인 항목: 화면 변화 없음(다음 일감 S6 · S7 에서 보임).

## PR 리뷰 주소
https://github.com/CuriocityDevAi/storeport/pull/618#pullrequestreview-6424957419
- 올리기 전에 리포 · 번호 · head 를 다시 확인했고, 올린 뒤 주소가 `storeport/pull/618` 임을 확인했다. COMMENT 리뷰, 첫 줄 `판정: APPROVE`.

## nit
1. **S6 전에 챙길 것**: 이미 수량을 잡은 장바구니가 날짜를 바꾸려다 거절됐을 때, 부른 쪽이 그 거절을 잡고 자기 트랜잭션을 그대로 커밋하면 전에 잡은 수량까지 풀린다(재현함). `reserve` 를 혼자 부르면 정상이고, 아직 부르는 곳이 없어 지금 피해는 없다. `pickup_slot/service.ts:238`
2. `docs/feature-map.yaml` 의 `pickup-slot` 이 아직 `planned` 다. S6 · S7 에서 올려도 된다.

## 요구 대조 (queue/m0/M0-1219-D.md)
| 요구 | 판정 |
|---|---|
| 1. 14일 · 2일 전 17시 자카르타 · 3구간 · 쉬는 날 · 제품별 하루 수량 | 통과 |
| 2. 구간과 수량은 설정, 매장마다 따로 | 통과. 값만 바꿔 반영됨 · 두 매장이 섞이지 않음 |
| 3. ticket-booking 구조 · 스텁 살리기 | 통과. 모듈 + 검사 구조, 있던 이름과 등록을 그대로 씀(공식 예제 원본과 줄 단위로 대조하지는 않음) |
| 4. 거절 까닭 | 통과. 마감 · 휴무 · 다 팔림 · 너무 먼 날 + 수량 미정 · 없는 구간 |
| 5. 시험 | 통과. 요구한 네 가지가 모두 있고 진짜 Postgres 로 돈다 |
| 바깥 호출 0 · 비밀값 0 · 배포 설정 그대로 | 통과(diff 확인, 시험용 가짜 값만) |
| 마이그레이션은 더하기만 · 되돌리기 | 통과 |
| 기존 POS 시험 초록 | 통과(CI `heavy-mac-pos`) |

## 실제로 친 명령 · 종료 코드 · 합계
| 명령 | 결과 |
|---|---|
| `TZ=UTC bash scripts/it.sh r0-1219-o` (내가 쓴 시험, 커밋 안 함) | 0 · 7 passed |
| `TZ=Asia/Tokyo bash scripts/it.sh r0-1219-o` | 0 · 7 passed |
| `bash scripts/it.sh m0-1219-d` | 0 · 8 passed |
| `TEST_TYPE=unit npx jest --silent --runInBand --forceExit` (commerce-core 전체) | 0 · 1170 passed · 1 skipped · 96 파일 |
| `medusa db:migrate` → `db:rollback pickup_slot` → `db:migrate` | 0 · 0 · 0 · 새 표 4 → 0 → 4 · 기존 표 142개의 칸 정의 해시 같음 |
| `npx tsc --noEmit` | 0 |
| `git merge-tree --write-tree origin/main HEAD` | 0 · 충돌 0 |

- 동시 주문: 2건 · 5건 · 20건 각 10회 × 시간대 2개 = 60회, 모두 1건만 성공.
- 경계: 마감 16:59:59 됨 · 17:00:00 과 17:00:01 거절 / 14일째 됨 · 15일째 거절 / 자카르타 자정에 하루 늘어남. 두 시간대에서 같음.
- 로그와 시험 파일: /private/tmp/claude-501/s/975957515947/scratchpad 안 probe-UTC.log · probe-Asia_Tokyo.log · m0.log · unit.log · mig1~3.log · r0-1219-o-probe.spec.ts

## 범용 5항
다섯 모두 해당 없음. 설계심 화면 쪽 항목인데 이 PR 은 storeport 서버 모듈만 바꾼다.

## 미검증
- 기존 POS 통합 시험 전체는 직접 다시 돌리지 않고 이 head 의 CI 통과로 확인했다.
- 작업자의 "잠금을 빼면 시험이 실패한다"는 확인은 다시 돌리지 않았다.
- 배포된 서버에서의 동작.

## 뒷정리
리뷰용 워크트리와 시험 DB 를 지웠다. 코드 수정 · 커밋 0 · 실채널 쓰기 0 · 진짜 결제 · 메시지 · LLM 호출 0.

이연 순증감: 0 (새로 미룬 것 0 − 끝낸 것 0)

R0-1219-DM · storeport #718 APPROVE · blocker 0 nit 2 · 본 head 9a73b7a26131133fde0f274d7f0c537b9b5bab0e

## 쉬운 말 결론
1. 정말 됩니다. 계획서 2절의 L1 재현을 직접 돌려 보니, 고치기 전 코드에서는 실패하고 이 PR 에서는 통과합니다.
2. POS 포인트 적립과 정상 가입은 그대로 됩니다. 달라지는 경우는 PR 본문에 적힌 하나뿐이고 계획서와 맞습니다.
3. CI 의 POS 통합 시험(`heavy-mac-pos`)이 초록이 되면 머지해도 됩니다. 리뷰를 올린 때에는 아직 대기 중이었습니다.

**Kyu 확인 항목**: 주문 서버 고객.

## 리뷰 주소
- https://github.com/CuriocityDevAi/storeport/pull/718#pullrequestreview-6436765809
- 리포와 번호를 올리기 전후로 확인했습니다(`storeport/pull/718`). 같은 계정이라 승인 단추는 막혀서, COMMENT 리뷰 첫 줄에 `판정: APPROVE` 로 적었습니다.
- 자세한 내용과 nit 2개는 PR 안에만 있습니다.

## 돌린 것
통합 시험은 `scripts/it.sh` 와 같은 환경에 시험 이름 거르기만 더한 임시 스크립트로 돌렸습니다(안에서 `npx jest --runInBand --forceExit --runTestsByPath <파일> [-t <이름>]`).

| 시험 | 코드 | 종료 코드 | 결과 |
|---|---|---|---|
| `m1-1219-o-wing-order` 중 L1 시험 2개 | PR head | 0 | 2/2 |
| `customers-pos-api` | PR head | 0 | 13/13 |
| `link-earn` | PR head | 0 | 7/7 |
| `customer-link` | PR head | 0 | 12/12 |
| `m2-1213-p-returning-customer` | PR head | 0 | 14/14 |
| 단위(번호로 손님 찾기와 관련 폴더) | PR head | 0 | 21/21 |
| 새 통합 시험 3개 | 고치기 전(`ba5855b6`) | 1 · 1 · 1 | 3개 모두 실패(재현됨) |

합계: PR head 에서 통합 48 · 단위 21 통과, 실패 0.

- 진짜 AI · 결제 · 메시지: 시험용 Postgres 와 가짜 결제만 썼습니다. 바뀐 코드에 바깥으로 나가는 호출은 없습니다.
- 코드 수정 · PR 가지 push: 없음. 시험용 워크트리는 지웠습니다.

## 미검증
- `m1-1219-o` 의 나머지 21개와 다른 통합 시험, 전체 단위 시험, typecheck 는 다시 돌리지 않았습니다(CI 몫).
- 운영 서버 자료는 보지 않았습니다. PR 본문에 적힌 읽기 조회가 남아 있습니다(PR 작성자가 이미 이연으로 셈).

이연 순증감: 0 (새로 미룬 것 0 − 끝낸 미룬 것 0)

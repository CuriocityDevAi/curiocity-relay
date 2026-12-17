M2-1217-O · storeport #600 APPROVE blocker 0 nit 3 · 본 head c6a9e823f3e8d4240b08c5bff91c3d0f49572a1c

## 쉬운 말 결론
1. 손님 화면 포인트가 0 으로 덮이던 구멍이 막혔다. 두 일을 억지로 겹친 시험이 main 코드에서는 3칸 모두 빨강이었고, 이 가지에서는 5번씩 돌려도 모두 초록(320 그대로)이었다.
2. 영수증 번호와 결제 수단(QRIS)은 지켜진다. 적립 쪽이 넣던 기본값 "cash" 가 빠졌고, 결제 쪽이 덧쓰는 영수증 내용에는 포인트 칸이 없어서 320 을 덮지 않는다.
3. 평소 적립 규칙(얼마 · 잔액 · 이중 적립 막기)은 그대로다. 적립 계산 코드는 바뀌지 않았고, loyalty 통합 시험 28/28 · 단위 시험 1138 개가 통과했다.

## 리뷰
- 리포 `CuriocityDevAi/storeport` · PR #600 · 가지 `M3-1217-D` · head `c6a9e823f3e8d4240b08c5bff91c3d0f49572a1c` (리뷰 전 다시 확인함 · 처음 받은 sha 와 같음)
- APPROVE 리뷰는 "자기 PR 은 승인할 수 없음" 으로 막혀서, 첫 줄을 `판정: APPROVE` 로 쓴 COMMENT 리뷰로 올림
- 리뷰 주소: https://github.com/CuriocityDevAi/storeport/pull/600#pullrequestreview-6382898651 (state COMMENTED · commit_id c6a9e82 · `storeport/pull/600` 맞음)

## 실제로 친 명령 (`apps/commerce-core` · 리뷰용 워크트리 `~/curiocity-live/storeport-wts/M2-1217-O` · head c6a9e82 · 끝나고 지움)
| 명령 | 종료 코드 | 합계 | 로그 |
|---|---|---|---|
| `M3_1217_D_REPEAT=5 bash scripts/it.sh m3-1217-d` (가지) | 0 | 5/5 통과 | `~/curiocity-live/m2-1217-o-logs/branch-r5.log` |
| 같은 시험 × 1 (고친 파일 3개를 origin/main 으로 되돌림) | 1 | 3 실패 · 2 통과 · (a) 3칸 빨강 | `…/main-r1.log` |
| × 2 (`patchSnapshotReceiptByOrder` 만 옛 통째 쓰기로 되돌린 scratch · 커밋 안 함 · 바로 되돌림) | 1 | 2 실패(웹훅 · tenders) · 3 통과 | `…/break-patch-r2.log` |
| `bash scripts/it.sh loyalty/` | 0 | 28/28 파일 · 418 테스트 | `…/it-loyalty.log` |
| `bash scripts/it.sh m0-1216-b-handover-during-entry` | 0 | 2/2 | `…/it-m0-1216-b.log` |
| `bash scripts/it.sh cd-occupancy-server` | 0 | 15/15 | `…/it-cd-occ.log` |
| `npm test` | 0 | 93 스위트 · 1138 통과 · 1 건너뜀 | `…/unit.log` |
| `npx tsc --noEmit -p .` | 0 | 에러 0 | `…/tsc.log` |
| `git merge-tree --write-tree` #600 + #597 / #598 / #599 | 0 / 0 / 0 | 충돌 없음 | — |
| `gh pr checks 600` | — | check · markers-and-forbidden · route · changes-filter 통과 / heavy-cloud · fork e2e-cd-pos 트리거 = pending | — |

## 판정 근거 (REQ 별)
1. **구멍이 막혔나**: 가지는 초록이고, main 코드는 빨강이며, 일부러 망가뜨리면 시험이 잡는다(위 표).
2. **SQL**: 두 문장 모두 `where "id" = ?` 하나로 대상 snapshot 1개만 바꾼다. `markSnapshotPaid` 의 `기본값(0) || 있던 receipt || patch` 순서에 patch 에서 0 과 null 을 거르는 처리가 더해져 main 과 같은 결과가 나온다(있던 값 유지 · 0 은 덮지 않음 · 칸이 아예 없을 때만 0). `updateOrderSnapshots` 호출에서 receipt 를 뺐고, 그 함수를 감싼 래퍼도 receipt 를 쓰지 않는다. 쓴 뒤에는 `retrieveOrderSnapshot` 으로 새로 읽은 값을 돌려준다. 트랜잭션 밖 쓰기는 main 의 ORM 쓰기(sharedContext 없음)와 같은 꼴이라 교착이나 커넥션 고갈 위험이 새로 생기지 않는다. `rawWithTransientRetry` 는 끊긴 연결에서만 다시 시도하고, `||` 합치기는 여러 번 해도 결과가 같다.
3. **평소 그대로**: 회귀 시험이 모두 초록이다. 바뀐 단위 시험 3개는 보는 값(180 · 10,800 · 0 미덮기)이 그대로이고, 적립 쪽은 정확한 객체로 비교하게 되어 오히려 더 엄격해졌다.
4. **`snapshot.loyalty`**: 이 칸을 쓰는 곳은 번호 입력 흐름 두 곳(계산대 번호 입력 잠금 아래)과 처음 만들 때뿐이다. 결제나 적립과 겹칠 길이 없어 머지를 막을 일이 아니다(nit 3 · 후속으로 처리).
5. **다른 PR 과 겹침**: #597 · #599 와는 겹치는 파일이 없다. #598 과는 `docs/feature-map.yaml` 만 겹치는데, #598 은 201행 근처이고 #600 은 453행 근처라 merge-tree 결과 충돌이 없다.
6. tsc 에러는 0. heavy-cloud 와 fork e2e 는 아직 pending 이다(상태만 확인).

## nit 3
1. `markSnapshotPaid` 가 receipt 와 paid 상태를 두 문장으로 나눠 쓴다. 중간에 실패해도 다시 들어오면 결과가 같아서 해는 없다.
2. `markSnapshotPaid` 가 이제 `phone_masked: null` 로 덮어쓰지 않는다. 좋아진 변화지만 PR 본문 "바뀐 것" 에 한 줄 적어 두면 좋다.
3. `snapshot.loyalty` 의 읽고 통째 쓰기는 후속으로 처리한다(위 4).

## 미검증
- 실제 iPad · 개발/운영 서버에서의 빈도 · 카드 결제 억지 겹치기 (Kyu 실기 항목)
- heavy-cloud · fork e2e 최종 결과 (리뷰 시점 pending)

## 이연 순증감
0 (새로 미룬 것 0 · 끝낸 미룬 것 0 · `snapshot.loyalty` 후속은 PR #600 "남긴 것" 에 이미 올라 있던 항목이라 새로 미룬 것이 아님)

코드 수정 · 커밋 · push 없음. 실제 POS 와 개발 서버 배포는 손대지 않음.

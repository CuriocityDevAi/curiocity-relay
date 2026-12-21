R0-1219-DB · fork #372 APPROVE · blocker 0 nit 2 · 범용 5항 통과 0/해당 없음 5 (빠짐 0) · 본 head a5d31e7753d1efc37d9db52982ddff587e17d9bf

## 쉬운 말 결론
1. **된다.** 픽업 날짜는 "5 Dec 13:00–15:00" 으로, 돈을 낸 픽업 주문은 "Awaiting pickup" 으로 나온다.
2. **다른 주문은 전과 똑같다.** 조합 9,702개를 옛 코드와 비교했고, 상태 글이 바뀐 것은 돈을 냈고 아직 안 건네준 픽업 주문뿐이다. 날짜가 틀린 꼴이어도 깨지지 않는다.
3. **머지해도 된다.** 다만 결제된 픽업 주문 상세 화면에 Hand over 버튼이 없다. 이 PR 이 아니라 앞의 #371 부터이고, 따로 고칠지 정해야 한다(nit 1).

리뷰: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/372#pullrequestreview-6434097325
(리포 이름 · PR 번호를 올리기 전과 뒤에 확인함 · COMMENT 리뷰 첫 줄에 `판정: APPROVE` · 정식 Approve 는 시도하지 않음)

Kyu 확인 항목: POS 주문 목록 칩 — 결제된 Wing 픽업 주문이 "Awaiting pickup" 과 "Pickup 5 Dec 13:00–15:00" 으로 보이는지.

## 주문 종류 · 상태 조합

| 주문 | 결제 · 이행 | 전 | 뒤 |
| --- | --- | --- | --- |
| Wing 픽업 | 결제됨 · 아직 안 건넴 | Pending | **Awaiting pickup** |
| Wing 픽업 | 결제됨 · 건네줌 | Pending | 같음 |
| Wing 픽업 | 결제 안 됨 · 승인만 · 환불 등 | Pending | 같음 |
| Wing 픽업 | 취소 / 완료 | Canceled / Completed | 같음 |
| Takeaway · Pre-order · Delivery (픽업 날짜 없음) | 모든 조합 | — | 같음 |
| Pre-order · Delivery + 픽업 날짜 | 모든 조합 | — | 같음 |
| 종류가 takeaway 로 적혔고 픽업 날짜도 있음 | 결제됨 · 아직 안 건넴 | Pending | **Awaiting pickup** (종류 칩이 이미 Pickup 이라 맞음) |

목록 밖 파일 `lib/pos-order-adapter.ts` 도 봤다. 날짜 글을 만드는 곳이라 고칠 이유가 있고, 바뀐 것은 날짜 글뿐이다.

## nit 2 (머지를 막지 않음)
1. **결제된 Wing 픽업 주문에 Hand over 버튼이 없다(#371 부터 · 이미 master 에 있음).** `app/orders/[orderId].tsx:772` 가 takeaway 만 보는데, #371 이 이 주문을 pickup 으로 바꿨다. POS 에서 건네주는 것이 맞다면 조건에 `|| orderType === 'pickup'` 을 더하는 별도 일감이 필요하다. 코드로만 확인했고, 서버가 Wing 주문의 hand over 를 받는지는 보지 않았다.
2. 보관(`archived`)된 결제 픽업 주문도 이행 기록이 없으면 "Awaiting pickup" 이 된다. 고칠 줄은 리뷰에 적었다.

## 확인한 것

| 명령 | 결과 |
| --- | --- |
| `npx vitest run --shard=1/2` · `--shard=2/2` | 둘 다 종료 코드 0 · 859 + 859 = 1718 통과 · 실패 0 |
| 옛 코드와 새 코드 비교(임시 시험 · 커밋 안 함) | 9,702 조합 중 105개 바뀜 · 모두 위 표의 굵은 칸 |
| `npx tsc --noEmit -p .` | 바뀐 파일에 오류 없음(전체 종료 코드는 따로 적지 않음) |
| `gh pr checks 372` | lint · unit-tests · assertions · flow-tests · playwright 통과 · heavy-cloud 와 sim-replay 는 건너뜀 |

- 비교 시험은 처음에 두 번 실패했다(jest 로 잘못 실행 · import 빠짐). 내 임시 시험의 실수였고 고친 뒤 통과했다.
- PR 의 360px 뒤 사진도 직접 봤다. 표와 같다.
- 진짜 AI · 결제 · 메시지 호출 0. 코드 수정 · push 없음. 임시 워크트리는 지웠다.

## 미검증
- playwright 를 직접 돌리지 않음(CI 결과로 봄)
- 진짜 storeport 서버 · 실제 태블릿
- 주문 상세 화면을 눌러 보지 않음

## 이연 순증감
**+2** (새로 미룬 것 2: nit 1 · 2 · 끝낸 것 0)

범용 5항은 설계심 PR 용 점검표라 POS 리포인 이 PR 에는 해당 없음.

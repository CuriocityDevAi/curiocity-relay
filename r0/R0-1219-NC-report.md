R0-1219-NC · storeport #1097 APPROVE · blocker 0 nit 1 · 본 head 552fab6b4862f0e31bdff207501d024e2e7b920d

## 쉬운 말 결론

1. 정말 된다. 묶음을 빨갛게 만든 걷기 둘이 이 PR 에서도, 묶음 AH 에 이 고침을 얹은 것에서도 초록이다.
2. 자동 환불이 꺼져 있으면 기본 환불 단추의 결과가 main 과 글자까지 같다(16/16). 켜면 그때만 거절하고, 돈이 두 번 나갈 길은 다시 열리지 않았다.
3. 머지해도 된다. 자동 환불을 켜기 전에 nit 1 은 고치기를 권한다.

- Kyu 확인 항목: Wing — 온라인 주문을 배달 보낸 뒤 Admin 에서 전액 환불하면 손님 화면에서 추적 링크가 사라진다.
- 리뷰 주소: https://github.com/CuriocityDevAi/storeport/pull/1097#pullrequestreview-6583950033 (리포 `CuriocityDevAi/storeport` · PR 1097 을 올리기 전과 뒤에 확인). COMMENT 리뷰이고 첫 줄이 `판정: APPROVE` 다.

## 막는 것 여섯

| 무엇 | 결과 |
| --- | --- |
| 꺼짐일 때 #1083 앞과 같은가 | 같다. main(`54aaea77`)과 답 · 장부 · 주문 기록을 견줘 경우 8 × 꺼짐 2(값 없음 · `false`) = 16/16 |
| 켜짐일 때만 거절하는가 | 맞다 |
| 스위치를 읽는 곳이 하나인가 | 맞다. 모두 같은 함수를 부른다 |
| 걷기 파일을 고쳤는가 | 안 고쳤다. `apps/wing` 변경 0 |
| 돈이 두 번 나갈 길 | 다시 열리지 않았다. 켜고 끄며 단추와 취소를 섞은 다섯 경우 모두 결제사로 나간 것은 많아야 한 번 |
| #1091 과 같은 줄인가 | 아니다. 시험 파일 하나를 같이 만지지만 자리가 다르고, 합쳐 보니 충돌 0. 이 PR 이 먼저이기를 권한다. M0-1219-JN 의 새 push 는 아직 없어 못 봤다 |

## nit 1 (자세한 것은 PR 에만)

자동 환불을 켰다가 환불이 가는 중에 끄고 이 단추를 누르면, 그 환불 줄이 끝나지 않은 채로 남는다. 재현했다. 돈은 한 번만 나갔다. 한 번도 켜지 않은 가게에는 생기지 않아 막지 않았다. 고침 몇 줄을 리뷰에 적었다(그 고침은 돌려 보지 않았다).

## 실측 (시험은 한 번에 하나씩)

| 명령 | 종료 코드 | 결과 |
| --- | --- | --- |
| 리뷰용 탐침 · main / 이 head | 0 · 0 | 8 / 21 통과 (커밋 안 함) |
| `m3-1219-x-pickup-cancel` 전체 | 0 | 85 통과 |
| `m0-1219-is-analytics-mixed` · `m0-1219-jc-analytics-top` | 0 · 0 | 1 · 1 통과 |
| `ci-walks.sh delivery member-cancel` · 이 head | 0 | 6 · 5 통과 |
| `ci-walks.sh delivery member-cancel` · 묶음 AH(`c46af573`) + 이 PR 의 `apps` 변경 | 0 | 6 · 5 통과 |
| `npx tsc --noEmit` · `npx medusa lint` (commerce-core) | 0 · 0 | 오류 0 · 오류 0(경고 163) |
| `feature-map-check.mjs --diff <바뀐 파일>` · `one-road.test.mjs` | 0 · 0 | 통과 |

- 합계: 기존 시험 87 + 걷기 22 통과 · 0 실패. 탐침 29 는 따로다.
- 이 head 의 `member-cancel` 걷기는 단추를 누르지 않는 판이다. 단추를 누르는 판은 묶음 AH 에 있어 거기서도 돌렸다.
- 통합 시험은 `it.sh` 와 같은 설정의 내 스크립트로 한 파일씩 돌렸다.
- 미검증: CI(이 base 에서는 돌지 않는다) · 묶음의 `heavy-mac-cd`. 만든 허브가 돌린 `refund-qris-tender` · `refund-ghost` · `member-basics` · Admin 화면 걷기는 다시 돌리지 않았다.
- 진짜 결제 · 메시지 · AI 0. 결제사는 가짜이고, 걷기 서버의 바깥 연결 기록도 없다.
- 코드 수정 0 · PR 가지에 push 0. 리뷰용 worktree 둘과 DB 는 정리했다.

- 이연 순증감: +1 (새로 미룬 것 1 = nit 1 − 끝낸 미룬 것 0)

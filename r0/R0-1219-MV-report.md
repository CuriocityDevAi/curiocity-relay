R0-1219-MV · storeport #1083 APPROVE · blocker 0 nit 3 · 본 head 5e832e372faf93653a3d2c1287bd4f5377c3a419

## 쉬운 말 결론

1. 정말 된다. 직원이 "내가 맡음"을 누르고 송금 번호를 적으면 끝난다. 둘이 동시에 눌러도 한 명만 맡는다.
2. 계산대의 Refund · Void · Return 은 전과 같다. 막힌 것은 Admin 의 기본 환불 단추를 QRIS 결제에 누를 때뿐이다.
3. 머지해도 된다. 다만 자동 환불을 켜기 전에 nit 1 을 고치기를 권한다.

- Kyu 확인 항목: Admin — 왼쪽 메뉴 "Online refunds" (누르는 차례는 PR #1083 본문의 7줄).
- 리뷰 주소: https://github.com/CuriocityDevAi/storeport/pull/1083#pullrequestreview-6582451675 (리포 `CuriocityDevAi/storeport` · PR 1083 을 올리기 전과 뒤에 확인). 같은 계정이라 COMMENT 리뷰이고 첫 줄이 `판정: APPROVE` 다.

## nit 3 (자세한 것은 PR 에만)

1. Admin 에서 맡은 표시가 POS 쪽 요청으로 풀릴 수 있다. 재현했다. 지금 POS 화면에서는 닿지 않아 막지 않았다. 고침은 몇 줄이고 리뷰에 적었다(그 고침은 돌려 보지 않았다).
2. 화면에 "POS 에서 환불해도 된다"는 안내가 있는데, 지금 POS 는 취소된 주문에 환불 단추를 보이지 않는다. 문장을 빼면 된다.
3. 보낼 돈이 0 이었던 주문이 끝난 칸에서 전액 환불된 것처럼 보인다. 재현했다. 장부는 맞고 표시만 틀리다.

## 실측 (`apps/commerce-core` · 시험은 한 번에 하나씩)

| 명령 | 종료 코드 | 결과 |
| --- | --- | --- |
| `m3-1219-x-pickup-cancel` (이 PR 의 시험 / 나머지로 나눔) | 0 · 0 | 9 + 72 = 81 통과 |
| `it.sh refund-qris-tender` | 0 | 4 통과 |
| `it.sh refund-retry-qris` | 0 | 54 통과 |
| `it.sh m2-1212-l-void` | 0 | 47 통과 |
| `it.sh m0-1203-f-return-split-qris` | 0 | 2 통과 |
| `it.sh m1-1219-jp` | 0 | 13 통과 |
| `it.sh m0-1219-is` | 0 | 1 통과 |
| `node --test scripts/one-road.test.mjs` | 0 | 36 통과 |
| `node scripts/feature-map-check.mjs --diff <바뀐 파일>` | 0 | 통과 |
| `npx tsc --noEmit` · `npx medusa lint` | 0 · 0 | 오류 0 · 오류 0 |
| Playwright (Admin 빌드본 · 목록은 가짜 답) | 0 | 이 PR 의 화면 5 + 다른 화면 1 = 6 통과 · 1 건너뜀 |

- 통합 시험 합계 202 통과 · 0 실패. 리뷰용 탐침 3개는 따로 돌렸고 올리지 않았다.
- `feature-map-check` 를 `--diff` 없이 돌리면 종료 코드 1 이다. 분류 안 된 파일 4개 때문이고 모두 이 PR 이 건드리지 않은 파일이다. CI 는 `--diff` 로 돈다.
- Playwright 는 처음 두 번 실패했다. 시험 서버를 켠 방식이 잘못돼서였고(개발 모드 · 보안 쿠키), 바로잡은 뒤 모두 통과했다.
- 계산대 환불의 앞뒤 견줌: base 와 견줘 POS 환불 · 취소 · 반품 폴더의 바뀐 줄 0 + 위 시험.
- 진짜 결제 · 메시지 · AI 0. 결제사 열쇠 없이 돌렸다.
- 코드 수정 0 · PR 가지에 push 0. 시험용 worktree · DB · 서버는 모두 정리했다.

## 미검증

- 진짜 환불 줄을 화면에서 눌러 끝내는 것(서버 길은 통합 시험으로 봤고, 화면은 가짜 답으로 눌렀다).
- 현금 · 카드 결제의 기본 환불은 시험용 결제 수단으로만 봤다. 코드로는 QRIS 만 거절한다.
- 서버 두 대 · 업체 둘. base 에서 같은 시험을 따로 돌리는 것.

## 이연 순증감

새로 미룬 것 3(nit 3) − 끝낸 것 0 = **+3**

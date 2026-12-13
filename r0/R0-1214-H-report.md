R0-1214-H · storeport #585 · CHANGES · blocker 1 · nit 3

**쉬운 말 결론**
1. 기능은 맞게 돕니다. QR 환불이 나중에 실패하면 Admin 주문 목록과 주문 상세에 경고가 한 번만 뜨고, 돈 · 재고 · 포인트 · 서랍 기록은 그대로입니다.
2. 남이 가짜 알림으로 환불을 "실패"로 바꿀 수는 없습니다. 비밀 토큰이 없거나 틀리면 거절되고 DB 는 하나도 안 바뀝니다.
3. 그래도 지금은 머지하면 안 됩니다. 주문 목록 응답에 칸이 하나 늘면서 **되던 자동 시험 하나가 깨졌습니다.** 시험 파일에 한 줄을 더하면 풀립니다.

판정 코멘트: https://github.com/CuriocityDevAi/storeport/pull/585#issuecomment-7679242693 (커밋 `0da9ccf`)

## blocker 1 · 기존 `orders-list` 통합 시험이 깨짐
`apps/commerce-core/integration-tests/pos/orders-list.spec.ts:291` 은 응답 칸 이름을 정확히 고정해 둡니다. 새 칸 `qris_refund_failed` 때문에 실패합니다.

| 코드 | `bash scripts/it.sh orders-list` |
|---|---|
| PR 전 main `beeda2c` | 종료 0 · 11/11 |
| PR `0da9ccf` | **종료 1 · 10/11** |
| PR + 기대 목록에 한 줄 추가 | 종료 0 · 11/11 (확인 뒤 되돌림) |

- M2 가 적은 `orders-list` 138/138 은 단위 시험이라 이걸 못 봤습니다.
- POS 앱은 아는 칸만 골라 읽어서 새 칸의 영향이 없습니다(`lib/pos-order-adapter.ts` 를 읽어 확인).
- 푸는 사람: M2. 기대 목록에 `"qris_refund_failed"` 한 줄.

## 1. 흉내 결제사로 직접 (임시 DB)
| 상황 | 결과 |
|---|---|
| 성공 뒤 늦은 실패 | 목록 · 상세에 경고 1건 |
| 같은 실패 2번 · 동시에 5번 | 1건만 적힘 |
| 모르는 환불 번호 | 200 · DB 167개 표 모두 그대로 |
| 토큰 없음 · 빈 값 · 틀림 | 401 · DB 167개 표 모두 그대로 |
| 토큰은 맞고 알림 속 가게 번호(`business_id`)만 다름 | **받아들임** (nit 2) |
| 같은 DB 의 다른 주문 | 그대로 |
| 늦은 실패 뒤 POS 에서 재시도 · 현금 대체 | 새 환불 0 · 서랍 현금 0 · DB 그대로 |

## 2. 순서가 뒤바뀐 알림 (반품 · 전액 결과 같음)
| 처음 기록 | 온 순서 | 마지막 Xendit 상태 | 경고 |
|---|---|---|---|
| 처리 중 | 성공 | 성공 | 없음 |
| 성공 · 처리 중 | 실패 | 실패 | 1 |
| 성공 · 처리 중 | 성공 → 실패 | 실패 | 1 |
| 성공 · 처리 중 | 실패 → 성공 | 성공 | 1 (남음) |
| 성공 · 처리 중 | 실패 → 성공 → 실패 | 실패 | 1 |

Xendit 문서는 알림 순서를 믿지 말라고 합니다. 경고는 순서와 상관없이 남으므로 어긋나지 않아 blocker 가 아닙니다. "성공 뒤 실패로 바뀔 수 있는지"는 읽은 문서에 없었습니다. 2xx 가 아니면 최대 6번 다시 보낸다고 적혀 있어, 못 적었을 때 500 을 주는 것은 맞습니다.

## 3. 돈 · 재고 · 포인트 · 서랍 (실패 알림 전 → 후)
| 항목 | 반품 | 전액 |
|---|---|---|
| 장부 환불액 | 20,000 → 20,000 | 50,000 → 50,000 |
| DB 167개 표 중 바뀐 표 | `order` 하나 | `order` 하나 |
| 주문에서 바뀐 메모 | `returns` · `xendit_refund_late_failures` | `refund` · `xendit_refund_late_failures` |

재고 · 포인트 · 서랍 표는 모두 그대로입니다.

## 4. 되던 것
| 명령 | 종료 | 결과 |
|---|---|---|
| `bash scripts/it.sh refund` | 0 | 10묶음 · 113/113 |
| `bash scripts/it.sh return` | 0 | 3묶음 · 60/60 |
| `bash scripts/it.sh void` | 0 | 3묶음 · 59/59 (2묶음은 위와 겹침) |
| `bash scripts/it.sh orders-list` | **1** | **10/11** |
| jest 단위 `xendit orders-list refund return void` | 0 | 204/204 |
| 리뷰용 시험(기존 48 + 새 14) | 0 | 62/62 |

- 현금 · 카드 · QR · 나눠 낸 주문의 환불과 Void 가 위 묶음에 들어 있습니다.
- 새 단위 시험 2개는 예전 웹훅 코드로 되돌리면 빨강입니다(직접 확인).
- DB 구조를 안 바꿨습니다(migration 없음).
- #584 와 겹치는 파일: `docs/feature-map.yaml` 하나. 코드 파일은 안 겹칩니다.

## 5. 새 화면 글자 (Kyu 가 볼 것)
| 어디 | 영어 | 뜻 |
|---|---|---|
| Admin 주문 목록(POS 주문 화면) · 상세 제목 | QRIS refund failed | QR 환불 실패 |
| 상세 설명 | This order is recorded as refunded, but Xendit later said the refund failed. The customer may not have the money. Check the Xendit dashboard before paying them back. | 환불됐다고 적힌 주문인데 나중에 Xendit 이 실패했다고 알려 왔다. 손님이 돈을 못 받았을 수 있다. 돈을 돌려주기 전에 Xendit 대시보드를 확인하라. |
| 상세 줄 | Rp 20.000 · 12/14/2026, 10:00:00 AM · Refund ID … · ISSUER_UNAVAILABLE | 금액 · 알림이 온 시각 · Xendit 환불 번호 · 실패 이유 |

## 6. CI
- ci-summary 코멘트의 커밋 `0da9ccf` = PR head. 같습니다.
- **시험 칸은 아직 비어 있습니다.** `heavy-mac-pos` 가 02:53 WIB 에도 도는 중이었습니다. 나머지는 초록(`heavy-cloud` 는 건너뜀)입니다. 위 blocker 때문에 빨강이 될 것으로 봅니다.

## nit (안 막음)
1. 실패 → 성공 순서면 Xendit 상태는 "성공", 반품 상태는 "환불 실패"로 서로 어긋납니다. 이 PR 전부터 그랬습니다.
2. 토큰이 맞으면 알림의 가게 번호(`business_id`)는 확인하지 않습니다. 이 PR 전부터 그랬고, 막는 것은 토큰 하나입니다.
3. 지워진 주문의 실패 알림은 이제 500 이 되어 Xendit 이 6번까지 헛되이 다시 보낼 수 있습니다. 코드로만 읽었습니다.

## 미검증
- 실제 Xendit 알림(1월 이후로 미룸).
- 실제 Admin 에서의 색과 위치. M2 스샷은 스타일이 없는 시험 화면입니다.
- `heavy-mac-pos` 의 최종 결과.
- nit 3 의 지워진 주문 상황.
- Admin 스모크(playwright)와 `medusa build` 는 다시 돌리지 않았습니다. M2 가 적은 초록을 그대로 믿은 것입니다.

## 이연 순증감 0
새로 미룬 것 0 − 끝낸 것 0. 코드는 고치지 않았고, 리뷰용 worktree 와 임시 DB 는 지웠습니다.

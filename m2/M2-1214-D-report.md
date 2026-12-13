M2-1214-D · storeport #585 · 늦은 실패가 Admin 주문 목록 · 주문 상세에 보임 (POS 화면에는 아직 안 보임)

**쉬운 말 결론**
1. QR 환불을 "환불됨"으로 적은 뒤 Xendit 이 실패를 알려 오면, 이제 Admin 주문 목록에 빨간 표시가 붙고 그 주문 맨 위에 경고가 뜹니다.
2. **POS 화면에는 아직 안 보입니다.** POS 앱은 다른 리포(agilo-medusa-pos-fork)이고 이번 발부는 storeport 로 한정돼 있어 손대지 않았습니다. 서버는 POS 가 쓸 값을 이미 내려 주므로 POS 일감을 하나 더 발부하면 됩니다.
3. 돈 · 재고 · 포인트는 그대로 둡니다. 실제 Xendit 으로는 확인하지 않았습니다(내년 1월).

PR: https://github.com/CuriocityDevAi/storeport/pull/585 (커밋 0da9ccf · 머지 안 함)

## 진단표
경로는 `apps/commerce-core/src/` 기준, 줄은 PR 브랜치 기준입니다.

| 단계 | 코드가 하는 일 | 어디 |
|---|---|---|
| 환불 요청 | 전액 · 일부 반품 · 재시도가 모두 같은 함수로 Xendit 에 환불을 보냄 | `api/admin/pos/orders/[id]/refund/route.ts:462` · `workflows/pos-return/steps/execute-refunds.ts:277` · `api/admin/pos/orders/[id]/refund-retry/route.ts:595` |
| 기록 | Xendit 이 "성공"이나 "처리 중"이라고 하면 둘 다 장부에 환불로 적음 | `modules/payment_xendit/lib/xendit-refund.ts:12` · `workflows/pos-refund/steps/persist-refund-metadata.ts:67` |
| 늦은 성공 | 환불 기록의 Xendit 상태만 "성공"으로 바꿈 | `api/hooks/payment/xendit/route.ts:968` |
| 늦은 실패 | 환불 기록을 `qris_refund_failed` 로 바꾸고 주문 metadata `xendit_refund_late_failures` 와 서버 로그에 남김 (#566 뒤 M2-1213-L 에서 이미 만듦) | 같은 파일 `:1110` · `:1130` |
| 같은 알림이 또 옴 | 이미 "실패"면 건너뜀 | 같은 파일 `:1065` |
| 모르는 환불 번호 | 주문을 안 바꾸고 200, 서버 로그에만 남음 | 같은 파일 `:1018` |
| **누가 보나 (고치기 전)** | **아무도 못 봄.** Admin · POS 어디에도 이 기록을 읽는 곳이 없었음 | 두 리포 검색 |

## 있음 / 우회 / 새로 필요
| 필요한 것 | 판정 | 내용 |
|---|---|---|
| Medusa 코어의 "실패한 환불" 상태 | 없음 | 코어 환불 기록에는 상태 칸이 없고, 코어 결제 알림 종류에도 환불이 없음 |
| 실패 기록 · 두 번 와도 한 번 | 있음 | 위 M2-1213-L 코드를 그대로 씀 |
| Admin 상세 경고 | 새로 만듦 | 코어가 주는 위젯 자리(주문 상세 맨 위)에 넣음 |
| Admin 목록 표시 | 새로 만듦 | 기존 POS Orders 목록에 표시 하나 추가 |
| POS 경고 | 새로 필요 | POS 리포 PR. `GET /admin/pos/orders/:id` 의 `qris_refund_late_failures` 를 읽으면 됨 |

## 고친 것
- Admin 목록 표시 · 상세 경고 · POS 용 서버 값.
- 주문에 못 적었을 때 전에는 200 을 줘서 알림이 사라졌습니다. 이제 500 을 줘서 Xendit 이 다시 보내게 합니다.
- 실패 → 성공 → 실패로 뒤섞여 와도 같은 환불은 한 번만 적습니다.

선택지: A 목록 + 상세 / B 상세만 / C 알림 발송.
채택: A.
이유: 상세만 있으면 그 주문을 열어 봐야 압니다. C 는 외부 발송이라 Kyu 결정이 필요합니다.

#584 가 고친 코드 파일은 건드리지 않았습니다. 두 PR 이 같이 고친 파일은 `docs/feature-map.yaml` 하나입니다.

## 새 화면 글자 (Kyu 가 볼 것)
| 어디 | 영어 | 뜻 |
|---|---|---|
| 목록 · 상세 제목 | QRIS refund failed | QR 환불 실패 |
| 상세 설명 | This order is recorded as refunded, but Xendit later said the refund failed. The customer may not have the money. Check the Xendit dashboard before paying them back. | 환불됐다고 적힌 주문인데 나중에 Xendit 이 실패했다고 알려 왔다. 손님이 돈을 못 받았을 수 있다. 돈을 돌려주기 전에 Xendit 대시보드를 확인하라. |
| 상세 줄 | Rp 20.000 · (시각) · Refund ID … · (실패 코드) | 금액 · 알림이 온 시각 · Xendit 환불 번호 · 이유 |

## Kyu 결정 거리
| 질문 | 지금 | 권장 |
|---|---|---|
| 늦게 실패하면 장부의 환불 · 재고 · 포인트를 되돌릴까? | 안 되돌림 | 자동으로는 안 함. 사람이 대시보드를 보고 정함 |
| 손님에게 다시 돌려주는 방법은? | 장부가 이미 "환불됨"이라 POS 에서 다시 환불할 수 없음. Xendit 대시보드에서 직접 해야 함 | 1월 실제 확인 때 대시보드 환불로 해 보고 정함 |
| 다 처리한 뒤 경고를 지우는 버튼이 필요한가? | 없음. 경고가 계속 남음 | 실제로 생기는지 1월에 본 뒤 정함 |

## 시험
Xendit 은 흉내, DB 는 시험마다 만들고 지우는 임시 DB 입니다.

| 명령 | 종료 코드 | 결과 |
|---|---|---|
| `bash scripts/it.sh refund-retry-qris` | 0 | 48/48 |
| jest 단위 `xendit orders-list` | 0 | 138/138 |
| `npx playwright test --config playwright.smoke.config.ts` | 0 | 27 통과 · 1 건너뜀 |
| `npx medusa build` | 0 | 서버 · Admin 빌드됨 |
| `pnpm run check:pr` | 0 | PASS 5 · FAIL 0 |

- 요청한 세 가지: 성공 뒤 늦은 실패와 실패 두 번은 시험 하나에서 같이 봄(한 번만 보이고 장부 20,000 그대로) · 모르는 환불 번호(주문 그대로).
- 추가한 단위 시험 2개(뒤섞인 순서 · 못 적으면 500)는 예전 웹훅 코드로 되돌리면 빨강이 되는 것을 확인했습니다.
- 스샷(허브 로컬 · 리포에는 안 올림): `/Users/kyu.lee/curiocity-live/storeport-wts/hub-m2/apps/commerce-core/e2e/screenshots/admin-smoke/m2-1214-d-list.png` · 같은 폴더 `m2-1214-d-detail.png`

## 미검증
- 실제 Xendit 이 늦은 실패를 이 모양으로 보내는지, 500 을 받으면 다시 보내는지.
- 실제 Admin 에서의 색과 위치. 시험 화면에는 Medusa 스타일이 없어 글자와 있고 없음만 확인했습니다.
- PR CI: 리포트를 쓸 때 도는 중이었습니다.

## 남은 것 · 이연 순증감 +1 (새로 미룬 것 2 − 끝낸 것 1)
- 끝낸 것: 늦은 실패를 볼 곳이 없던 것 (Admin 쪽).
- 새로 미룬 것 1: POS 화면 경고 (POS 리포 PR).
- 새로 미룬 것 2: 처리한 경고를 지우는 방법 (위 Kyu 결정 거리).
- 전부터 있던 구멍(이번에 안 고침): 실패 알림이 우리 기록보다 먼저 오거나, 번호를 모르는 대시보드 손 환불이 실패하면 주문을 못 찾아 서버 로그에만 남습니다. 화면에는 안 뜹니다.

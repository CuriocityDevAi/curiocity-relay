R0-1214-L · storeport #585 · APPROVE · blocker 0 · nit 1

**쉬운 말 결론**
1. 머지해도 됩니다. 지난번에 깨졌던 주문 목록 시험이 11/11 로 돌아왔고, 환불 · 반품 · Void 시험도 모두 초록입니다.
2. 환불 실패 알림을 잃어버리는 길은 찾지 못했습니다. 정상 주문에서 저장이 실패하면 결제사에 "실패"로 답하고, 다시 온 알림은 한 번만 적힙니다. "받았다"고 답하고 안 적는 것은 지워진 주문뿐입니다.
3. draft-orders 묶음이 빨강인 것은 이 PR 탓이 아닙니다. 지금 main 에서도 똑같이 빨강이고, CI 에서는 초록입니다.

판정 코멘트: https://github.com/CuriocityDevAi/storeport/pull/585#issuecomment-7680619919 (커밋 `44a8cfa`)

## 1. 다시 돌린 묶음 (흉내 Xendit · 시험용 임시 DB)
| 명령 | 종료 | 결과 |
|---|---|---|
| `bash scripts/it.sh orders-list` | 0 | 11/11 |
| `bash scripts/it.sh refund` | 0 | 10묶음 · 114/114 |
| `bash scripts/it.sh return` | 0 | 3묶음 · 60/60 |
| `bash scripts/it.sh void` | 0 | 3묶음 · 59/59 (2묶음은 위와 겹침) |
| jest 단위 `xendit orders-list refund return void` | 0 | 206/206 |
| `refund-retry-qris` + 리뷰용 시험 12개 | 0 | 61/61 |

리뷰용 시험은 처음 두 번 1개가 빨강이었습니다. "주문 조회 오류"를 흉내 내는 방법이 틀려 조회가 성공해 버린 것이라 시험을 고쳤고, 세 번째에 모두 초록입니다. PR 코드 문제가 아닙니다.

## 2. 실패 알림을 잃는가
200 으로 바뀌는 조건은 "주문이 없다고 확인됨"과 "저장도 실패"가 같이 맞을 때뿐입니다(`apps/commerce-core/src/api/hooks/payment/xendit/route.ts:1049`, `:1161`). 시험 DB 에서 저장 오류를 실제로 일으켜 확인했습니다.

| 상황 | 답 | 다시 보내면 |
|---|---|---|
| 정상 주문 · 저장 중 DB 오류 (반품 · 전액) | **500** | 200 · 경고 1건 |
| 정상 주문 · 오류 없이 0줄 저장 (반품 · 전액) | **500** | 200 · 경고 1건 |
| 취소 · 보관 · 완료 · draft 주문 · DB 오류 | **500** | 200 · 적힘 |
| 합계 · 품목 줄 · 손님이 사라진 주문 · DB 오류 | **500** | 안 해 봄 |
| 주문 조회와 저장이 둘 다 DB 오류 | **500** | 200 · 적힘 |
| 지워진 주문과 산 주문이 같은 환불 번호 · 산 쪽 저장 오류 | **500** | 200 · 산 주문에 1건 |
| 지워진 주문 | 200 · 적은 것 0 | 200 · 주문 줄 그대로 |
| 지워진 주문 · 틀린 토큰 | 401 | – |

지워진 주문의 실패는 화면에 안 뜨고 서버 로그에만 남습니다. 우리 코드(`apps/commerce-core/src`)에서 주문을 지우는 호출은 글자 검색으로 찾지 못했습니다.

## 3. draft-orders 묶음
| 코드 | `bash scripts/it.sh draft-orders` |
|---|---|
| main `beeda2c` · 1번째 | 종료 1 · 6 실패 (`draft-orders`) |
| main `beeda2c` · 2번째 | 종료 1 · 6 실패 (`split-pending-draft-orders`) |
| PR `44a8cfa` | 종료 1 · 6 실패 (`draft-orders`) |

`it.sh` 가 이름 앞부분을 고정하지 않아 두 파일을 한 번에 띄우고, 그중 하나가 `Map.prototype.set` 오류로 시작하지 못합니다. main 부터 있던 시험 도구 문제입니다.

## 4. 지난 nit 3개
| nit | 상태 | 이유 |
|---|---|---|
| 1 · 실패 → 성공 순서면 두 상태가 어긋남 | 남음 (안 막음) | 이 PR 전부터 있었고 경고는 그대로 남음 |
| 2 · 알림의 가게 번호를 안 봄 | 닫음 | 결제 알림도 같은 토큰 검사와 같은 해석 함수를 지나고 가게 번호를 안 봄. 서로 같음 |
| 3 · 지워진 주문에 500 | 고쳐짐 | 200 을 직접 확인 |

## 5. CI
- ci-summary 코멘트의 커밋 `44a8cfa` = PR head. 같습니다.
- 시험을 도는 `heavy-mac-pos` ✅ (32분 28초). 전부 초록이고 `heavy-cloud` 는 건너뜀입니다.
- `heavy-mac-pos` 로그 합계: 2,010 통과 · 실패 0 · 건너뜀 9 · todo 1.

## 미검증
- 실제 Xendit 알림.
- 실제 Admin 에서의 색과 위치.
- Admin 스모크(playwright)와 `medusa build` 는 직접 돌리지 않았습니다.

## 이연 순증감 0
새로 미룬 것 0 − 끝낸 것 0. 코드는 고치지 않았고 리뷰용 worktree 3개는 지웠습니다.
로그: `/private/tmp/claude-501/s/770621798569/scratchpad/` (`head-*.log` · `base-draft-*.log` · `inj*.log` · `ci.log`). 임시 폴더라 지워질 수 있습니다.

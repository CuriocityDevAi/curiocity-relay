M3-1219-X · storeport #648 · head de269e2 · 마감 전 취소 됨/뒤 거절 · 수량 복귀 · 환불 호출 0 · 매장 확인 전 폐기 0 · CI 4개 초록, heavy-mac-pos(POS 통합 시험 전체)는 아직 안 끝남

## 쉬운 말 결론
1. 손님이 주문 번호와 WhatsApp 번호로 픽업 2일 전 17시(자카르타) 전까지 주문을 취소할 수 있고, 그날 팔 수 있는 수량이 바로 돌아온다. 아직 서버 기능만 있고 손님 화면은 없다.
2. 돈은 자동으로 돌려주지 않는다. 매장에 "환불 필요" 알림과 목록이 뜨고, 매장이 POS 에서 환불하면 표시가 꺼진다.
3. 안 찾아간 주문은 다음 날 "보관 중", 하루 뒤 "폐기 대기"가 된다. 매장 직원이 확인해야만 폐기된다.

PR: https://github.com/CuriocityDevAi/storeport/pull/648 (머지 안 함)

## 머지 전에 볼 것
- `heavy-mac-pos` 가 15분 기다린 뒤에도 pending 이었다. 초록인지 확인하고 머지한다.

## 만든 것
- `POST /store/pickup/cancel` · `GET /admin/pickup-orders` · `POST /admin/pickup-orders/:order_id/dispose` · `jobs/pickup-no-show.ts`(매시 5분)
- 새 표 `pickup_order` 하나. 되돌리기와 다시 올리기를 시험했다.
- 거절 열쇠: `order_not_found` · `cancel_cutoff_passed` · `already_picked_up` · `pickup_missing`. 두 언어 글 자체는 화면 일감에서 넣는다.
- 지시의 파일 목록 밖: `api/admin/pickup-orders/**`(매장 확인 API 와 목록) · `docs/feature-map.yaml`

## 돌린 것 (apps/commerce-core)
| 명령 | 결과 |
| --- | --- |
| `bash scripts/it.sh m3-1219-x` (새 시험) | exit 0 · 8 passed |
| `it.sh` m0-1219-i · m0-1219-d-pickup · m0-1219-l | exit 0 · 23 · 8 · 5 passed |
| `it.sh` void-refund-restock · fulfilled-order-after-sales · refund-qris-tender · m1-1219-k | exit 0 · 6 · 4 · 4 · 11 passed |
| `pnpm run check:pr` | exit 0 · PASS 5 FAIL 0 · 단위 1189 passed, 1 skipped |

새 시험은 처음에 8개 중 1개가 실패했다. 가짜 Xendit 이 결제 번호를 안 준 탓이라 시험만 고쳤다. 첫 `check:pr` 는 내가 건 시간 제한에 끊겨 다시 돌렸다.

로그: `/private/tmp/claude-501/s/217349814979/scratchpad/` (임시 폴더) 의 `m3-1219-x.log` · `check2.log` · `pos-*.log`

**미검증**: POS 통합 시험 전체(CI 대기) · 진짜 Xendit 환불. 진짜 결제 · 메시지 · LLM 호출 0.

## 선택
1. 선택지: 가 = Medusa 기본 취소 / 나 = 주문 상태 · 수량 · 환불 표시만 한 번에 바꿈
2. 채택: 나
3. 이유: 가는 돈이 안 돌아갔는데 장부에 "환불됨"으로 적는다.

## 이연 순증감: +3 (새로 미룸 3 · 끝낸 미룬 것 0)
1. 손님용 취소 화면과 두 언어 글
2. 이미 쌓인 포인트 되돌리기(S11 #629 뒤). 지금은 되돌릴 점수만 적는다.
3. 매장이 POS 에서 온라인 주문을 취소하면 하루 수량이 안 돌아온다. 전부터 있던 빈 곳이고 POS 코드라 안 건드렸다.

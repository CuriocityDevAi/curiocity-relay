M2-1219-AQ · storeport #657 APPROVE · blocker 0 nit 1 · 범용 5항 통과 0/해당 없음 5 (빠짐 0) · 본 head eceeb5d1a2dcdebd0c2c06b2ac8db80d9472d201

## 쉬운 말 결론
1. 고쳐졌다. 결제하지 않은 다른 기기에서도 마감이 지나면 취소 단추가 없고 WhatsApp 단추가 나온다. 마감 1~2분 전에는 실제로 취소된다.
2. 안전하다. 남의 주문이 있는지 글로 새지 않고, 지난번에 통과한 것도 그대로다.
3. 코드는 머지해도 된다. 다만 Wing 묶음 #659 가 먼저이고, 취소로 끝난 CI(`heavy-mac-pos`)를 다시 돌려 초록을 봐야 한다.

**Kyu 가 볼 화면**: Wing 손님 취소 화면 (`/id/order/cancel`)

리뷰: https://github.com/CuriocityDevAi/storeport/pull/657#pullrequestreview-6429749149 (올리기 전에 리포와 번호를 두 번 확인 · 올린 뒤 주소가 `storeport/pull/657` 인 것 확인 · COMMENT 리뷰 · 본문 첫 줄 `판정: APPROVE`)

## 1. 다른 기기 (저장 없는 새 브라우저 · 폭 390)
| 언제 열었나 | 결과 |
| --- | --- |
| 마감이 지난 지 1분 안 | 취소 단추 0개 · 마감 안내 · WhatsApp 단추 |
| 마감 약 37초 전 | 취소 단추 있음 · 마감 시각이 설정과 같음 |
| 마감 1~2분 전 | 취소됨 (DB 도 `canceled`) |
| 화면을 열어 둔 채 마감이 지남 | 단추가 남아 있음. 두 번 누르면 서버가 거절하고 마감 안내 · 주문 그대로 (nit 1) |
| 서버가 답을 못 함 (4가지) | 취소 단추 0개 |

마감 시각은 시험 DB 의 매장 마감 설정을 바꿔서 맞췄다. 정각 경계(1밀리초 전은 됨 · 정각은 안 됨)는 서버 시험이 본다.

## 2. 주문 있음/없음이 새는가: 안 샌다
- 서버에 더한 것은 한 줄이 아니라 새 주소 `POST /store/pickup/cancel/preview` 다. 그래서 이 주소를 따로 보았다.
- 없는 번호의 답과, 있는 주문에 틀린 전화 · 틀린 코드 · 전화 꼴이 아닌 값 · 빈 코드를 넣은 답이 상태 · 본문 · 헤더까지 모두 같았다(날짜와 요청 번호 헤더는 뺌). 주문이 열려 있을 때 · 마감 뒤 · 취소된 뒤 각각 보았다.
- 1~6번째 시도의 답도 있는 번호와 없는 번호가 같다. 틀린 횟수는 취소와 합쳐서 센다.

## 3. 지난 nit 5개: 모두 고쳐짐
| 지적 | 확인 |
| --- | --- |
| 소문자 주문 번호 | 취소된다 (서버 시험으로 확인 · 걷기의 주문 번호는 숫자뿐이었다) |
| 취소한 뒤 다시 열기 | "취소됨" 화면 · 취소 단추 0개 |
| "tidak bisa dikembalikan" | "tidak bisa diaktifkan lagi" |
| 취소된 화면의 WhatsApp 단추 | 나온다 |
| "Tidak jadi" | "Jangan batalkan" |

## 새 nit 1
- 마감 전에 요약을 열어 두고 마감이 지나면 단추가 남아 있다. [취소하기]를 누를 때 서버에 한 번 더 물어보면 없어진다.
- 발부문의 blocker 글("마감 뒤에도 단추가 보이거나 눌림")을 글자 그대로 읽으면 이것도 걸린다. 지난 판정에서 통과로 보았고 실제로 취소되지는 않아서 nit 로 두었다. 오케가 다르게 보면 고침 일감을 내면 된다.

## 친 명령
| 명령 | 결과 |
| --- | --- |
| `bash scripts/it.sh m3-1219-x` (진짜 Postgres) | 15 passed · 실패 0 (종료 코드는 못 잡음) |
| `pnpm test` (apps/wing) | exit 0 · 42 passed |
| `bash e2e/run.sh aq.spec.ts --project phone-390 --workers 1` (직접 쓴 걷기) | exit 0 · 3 passed |
| `playwright test cancel qris shell walk cart-link checkout --workers 3` | exit 1 · 80 passed · 2 failed |

- 실패 2건은 `shell.spec.ts` "머리와 꼬리가"가 두 화면 크기에서 실패한 것이다. #642 가 없앤 우편번호 칸을 찾는, 전부터 있던 실패다. 취소 시험은 모두 통과했다.
- 지난번에 흔들리던 `checkout` "창 두 개"도 이번에는 통과했다.
- 시험 서버는 9449 · 8447~8449 에 따로 띄웠다. 결제사는 가짜이고 진짜 결제 · 메시지 · LLM 호출 0. 다른 기기 걷기에서 브라우저의 바깥 호출도 0.
- 시험 서버 · 시험 DB · 워크트리를 치웠다. 코드 수정과 push 는 없다.
- 사진 · 로그 · 걷기 파일: `/Users/kyu.lee/.hub-runner/sim-walk/wing/M2-1219-AQ/` (`late-other-device.png` · `before-other-device.png` · `reopened-cancelled.png` · `aq.spec.ts` · `it.log` · `aq.log` · `full.log`)

## 미검증
- POS 통합 시험 전체: CI `heavy-mac-pos` 가 이 head 에서 시작 2분 뒤 취소됐다.
- 진짜 폰 · 배포된 서버.

## 이연 순증감: +1 (새로 미룸 1 − 끝냄 0)
새로 미룬 것은 위 nit 1개다. 지난 nit 5개를 끝낸 것은 M1-1219-AP 리포트가 이미 −5 로 세었다.

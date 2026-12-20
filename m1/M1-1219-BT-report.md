M1-1219-BT · relay #399 · head 94b0581353bcc8909437417bbba79f6257958166 · 은행 칸 POS 청구서 · 돈 냈어요 → 결제됨 · CI sim-unit 초록(sim-e2e 건너뜀) · PR #400 (base M1-1219-BR)

## 쉬운 말 결론
1. **이제 된다**: `ds store on` 으로 직접 켜서 POS 에서 QRIS QR 을 띄우니 은행 칸 POS 자리에 `Rp 27.500 · Americano × 1 · [돈 냈어요]` 가 뜨고, 누르니 POS 가 `Payment successful · QRIS IDR 27,500` 으로 바뀌었다.
2. **고친 것은 설정 두 줄뿐**: 은행이 POS 주문 번호를 초안을 빼는 목록 대신 초안 목록에서 묻게 했고, 수량이 `× NaN` 으로 나오던 것(리뷰 nit 1)도 진짜 서버가 수량을 주는 자리로 바꿨다. 코어 · 다른 앱은 안 건드렸다.
3. **시험 구멍도 닫았다**: 시험의 가짜 서버가 이제 진짜처럼 주문 목록엔 초안을 안 준다. 고치기 전 설정으로 돌리면 시험 3개가 빨갛게 되고, 고친 뒤 초록이다.

- PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/400 — `M1-1219-BT` → `M1-1219-BR`(#399 위에 쌓음, #397→#396 과 같은 모양). #399 브랜치에는 push 하지 않았다(BR head 그대로 c3083979).
- 커밋: 8003c340d(초안 목록 · 시험 · 중간 push) · 94b058135(수량 items.detail.quantity).
- 바꾼 파일: `sim/apps/one-shop/fake-pay.json` · `sim/apps/one-shop/fixtures/fake-pay.json` · `sim/verify/store-seed.test.mjs`.

## 실제로 친 명령 · 종료 · 합계
| 명령 | 종료 · 결과 |
| --- | --- |
| `SIM_UP_HOME=<scratch> SIM_UP_PORT=8790 SIM_CHANNEL=off node scripts/sim-up.mjs store on` | 0 · 약 4분 (8385–8389 · 8790 는 시작 전 비어 있었음, 다른 스택 끌 일 없음) |
| playwright: 셸 POS 칸 Americano → Add to cart → Checkout → QRIS → Generate QR | POS QR 뜸 |
| 은행 칸(8389) 읽기 | POS `Rp 27.500 · [돈 냈어요]` 0초 안에 뜸 |
| [POS · 돈 냈어요] | POS `Payment successful · #1 · QRIS IDR 27,500` · 은행 "서버가 받음 (200)" · 가로 스크롤 0 |
| 수량 고친 설정으로 `node sim/core/fakes/pay.mjs <fake-pay.json> 8791` + 새 QR | `Americano × 1` · 낸 뒤 POS 결제됨 · 은행 POS 자리 "열린 QR 이 없습니다" 로 돌아감 |
| `... sim-up.mjs store off` · 8791 끔 | 0 · 남은 프로세스 0 · 남은 포트 0 |
| `node --test` store-seed · one-shop-adapter · fakes adapters · pay | 0 · 49/49 |
| 같은 시험을 고치기 전 설정으로 | store-seed 3개 빨강(시험이 blocker 를 잡음) |
| `cd sim && npm run test:unit` | 0 · 832/832 (831 + 새 시험 1) |
| `bash scripts/sim-charter-check.sh --mode report` (PR / main) | 36 / 36 |
| CI #400 | sim-unit 초록 · sim-e2e 건너뜀 (base 가 main 이 아니라 toy/replay 는 안 돎) |

- 사진: `~/.hub-runner/m1-evidence/M1-1219-BT/` (1-pos-qr · 2-bank-bill · 3-pos-paid · 4-bank8791-bill · 5-pos-paid-8791 .png)
- 진짜 LLM · WhatsApp · 결제 호출 0 · 실채널 · 8094/8095 · 러너 폴더 쓰기 0.

## 범용 5항
1 intake — 해당 없음 · 2 레인 수 무관 — 해당 없음(화면 안 바꿈 · 실측 가로 스크롤 0) · 3 whereOf — 해당 없음 · 4 단계 사진 — 해당 없음 · 5 앱 이름 · 경로 — 통과(어댑터 설정만 · 코어/scripts 0 · 헌장 36 = main 36).

## 선택지 · 채택 · 이유
- A 설정 한 줄(초안 목록) · B pay.mjs 에 key_from 여러 개 · C POS 앱 쪽 길 추가.
- A 채택: 리뷰가 지목한 한 줄이고 코어 · 다른 앱을 안 건드린다.
- 낸 뒤엔 초안이 주문이 되어 은행 POS 자리가 "열린 QR 없음" 으로 돌아가지만, POS 가 결제됨을 보이므로 충분하다(설정 $comment 에 적음).

## 이연 순증감
- 끝낸 미룬 것 2: R0-1219-CS "은행 칸 POS QR 고친 뒤 다시 확인" · nit 1 `× NaN`.
- 새로 미룬 것 1: nit 2(안 낸 옛 초안 QR 이 다시 보일 수 있음 — 이번 실측에선 재현 안 됨). nit 3 · 4 는 원래 남은 것 그대로.
- **순증감 −1**.

M0-1213-K · 완료, 리뷰 요청 · fork PR #356 (head `43112dc` · base `M0-1213-J`) · 리포트를 쓸 때 CI 는 아직 도는 중

## 쉬운 말 결론
1. QR 환불이 됐는지 모르는 주문을 이제 매니저가 계산대에서 바로 풀 수 있습니다. 주문 맨 위에 빨간 띠가 뜨고, **Check & confirm** → 있음/없음 → PIN 으로 끝납니다.
2. 풀기 전까지 화면은 "현금을 주지 마세요"라고 말하고 현금 버튼을 숨깁니다. 전에는 환불 창이 "No money was returned(돈이 안 나갔음)"라고 말했습니다.
3. 실제 서버 코드와 가짜 Xendit 을 붙여 끝까지 돌려 봤고, 손님이 받은 돈과 장부가 맞았습니다. 실제 Xendit 과 실제 태블릿은 아직입니다.

**Kyu 에게 물을 것:** 없음 (문구만 실기 때 고르면 됩니다 · 아래).
**오케가 할 일 (순서대로):**
1. storeport #566 머지 · 배포
2. fork #355 머지
3. #356 을 `git rebase --onto origin/master 78e5f3c` 하고 base 를 master 로 변경
4. #356 머지 · 배포. #566 보다 먼저 나가면 확인 창이 풀지 못하고 거절 문구만 보입니다.

## 화면 전/후
| # | 화면 | 전 | 후 |
|---|---|---|---|
| 1 | 주문 상세 맨 위 | 없음 | `QRIS refund not confirmed · Rp 20,000` / `Do not give cash. A manager must check the Xendit dashboard.` + **Check & confirm** |
| 2 | 환불 창 (전액 · 일부) | `Refund failed · No money was returned. Try again.` | 서버 문구 + `Do not give cash` + **Check & confirm**. 현금 버튼 없음 |
| 3 | 확인 창 | 없음 | `… Was Rp 20,000 refunded?` → **Yes, refunded** / **No, not refunded** / **Cancel** + "처리 중이면 기다리세요" 한 줄 |
| 4 | 확인 → PIN | 없음 | 있음: 숫자패드로 금액 + `This records the refund. No money will be sent.` / 없음: `If this is wrong, the customer may be refunded twice.` |
| 5 | 끝난 뒤 | 없음 | `Refund recorded` / `Cleared. Refund again now.` + 일부면 **Retry QRIS refund** · **Give cash instead**, 전액이면 **Refund** |
| 6 | 재시도 창 | `Partially refunded · … still pending` · 현금 버튼 있음 | `Not confirmed. Do not give cash.` + **Check & confirm**. 현금 버튼 없음 |
| 7 | 거절 | 없음 | 서버 문구 그대로 · PIN 남은 횟수 · 잠김 시각 · 2건 이상이면 고르기 |

- 응답이 끊기면 **Check again** 이 나옵니다. 이미 적용됐으면 두 번 적용하지 않고 끝난 화면으로 갑니다.
- 현금+QR 반품에서 현금만 나가고 QR 을 모를 때는 #355 의 "서랍에서 줄 현금" 문구를 그대로 두고, QR 몫은 현금으로 주지 말라고 덧붙입니다. 이 덧붙인 문구는 따로 시험하지 않았습니다.
- 풀 것이 없는 QR · 현금 · 카드 주문에는 띠와 버튼이 없고, #355 화면 시험 6개도 그대로 통과합니다.

스샷 (모의 응답이라 뒤쪽 영수증은 예시입니다) · 폴더 `/Users/kyu.lee/curiocity-live/pos-wts/M0-1213-K/e2e/screenshots/`
- 띠 `m0-1213-k-1-banner.png` · 확인 창 `m0-1213-k-2-confirm.png` · 없음 경고 `m0-1213-k-3-no-warning.png` · 끝난 뒤 `m0-1213-k-4-done.png`
- 환불 창 `m0-1213-k-refund-sheet.png` · 재시도 창 `m0-1213-k-retry-sheet.png`

## 서버에 필요한 것
- **#566 배포.** 그 밖에 꼭 필요한 것은 없습니다.
- **M2-1213-L 이 넣는 `qris_refund_unresolved` 의 모양:** 주문 응답의 맨 바깥 칸에, `metadata.xendit_refund_unresolved` 와 같은 `{ 결제번호: { reference_id, amount } }` 로 주세요. 풀 것이 없으면 `{}` 입니다. 목록(`[...]`)으로 주면 POS 가 못 읽습니다. 칸이 없으면 POS 가 직접 걸러 냅니다.

## 하다가 발견한 것 (고치지 않음)
POS 가 쓰는 Medusa SDK 는 서버 오류의 문구만 남기고 종류(code)를 버립니다. 그래서 전부터 있던 두 가지가 실제로는 동작하지 않습니다.
- QR 환불이 **분명히 거절**됐을 때 나와야 할 "Refund in cash" 버튼이 안 나오고 `Refund failed` 만 뜹니다.
- 환불 · Void 의 PIN 이 틀렸을 때 남은 횟수가 안 나옵니다.

새 확인 창은 직접 호출해서 이 문제가 없습니다. 고칠 때 주의: 일부 환불에서 "Refund in cash"를 누르면 지금 코드는 QR 환불을 다시 보냅니다. 같이 고쳐야 합니다.

## Kyu 실기 안내
실제 돈 없이 이 상태를 만드는 방법은 없습니다(Xendit 응답이 끊겨야만 생김). 지금은 스샷으로 문구만 보고, 실제 동작은 **실제 QR 환불 확인(결정 11) 때 같이** 봅니다.
1. POS 에서 Orders → QR 로 결제한 보통 주문을 엽니다. 맨 위에 빨간 띠가 **없어야** 정상입니다.
2. **Refund** 를 눌러 환불합니다. 잘 되면 이 기능은 나타나지 않습니다.
3. 빨간 띠가 떴다면 현금을 주지 말고 **Check & confirm** 을 누릅니다.
4. Xendit 대시보드에서 그 결제를 찾아, 환불이 보이면 **Yes, refunded** 와 보이는 금액을, 없으면 **No, not refunded** 를 고르고 매니저 PIN 을 넣습니다.

**Kyu 가 고를 만한 문구**
- 새 화면은 리뷰어 제안대로 `Rp 20,000`, 기존 화면은 `IDR 20,000` 입니다. 하나로 맞출지.
- 환불 창의 빨간 서버 문구가 길고 소문자로 시작합니다(`not known if the QRIS refund went through · …`).
- 제가 새로 쓴 문구: `If it still shows as pending, wait and check again later. Do not give cash.` · `Connection lost. Do not give cash. Check again to see if it was saved.` · `The QRIS part is not confirmed. Do not give cash for it.` · `Not known if the QRIS refund went through. Check it first.`

## 선택 (PR 본문에도 있음)
- 선택지: A) SDK 로 호출 · B) 이 요청만 직접 호출.
- 채택: B.
- 이유: A 로는 거절 종류, 남은 PIN 횟수, 고를 환불 목록을 읽을 수 없습니다.

결과를 모를 때도 **Refund / Retry QRIS refund** 는 흐린 버튼으로 남겼습니다. 서버가 Xendit 에 먼저 물어본 뒤 보내므로, 잠깐 끊긴 것이면 대시보드를 안 봐도 풀립니다.

## 증거
| 명령 | 종료 | 결과 |
|---|---|---|
| `npx vitest run __tests__/m0-1213-k* __tests__/m0-1213-j*` | 화면 출력만 확인 | 27/27 |
| `playwright test qris-refund-resolve.spec cash-out.spec` | 0 | 12/12 (새 6 + #355 의 6) |
| `playwright test qris-refund-resolve.spec` (2건 고르기 추가 뒤) | 0 | 7/7 |
| 실제 서버 코드 + 모의 Xendit (`bash scripts/it.sh zz-real-pos`) | 0 | 2가지 모두 통과 |
| `npm run check:pr` (`994eced`) | 실패 있음 | PASS 4 · FAIL 1 (단위 1,499 통과 · 5 실패) |

- 단위 실패 5건은 전부 `m1-1127-m-receipt-lines-sync` 이고, 작업 폴더 옆에 `../storeport` 가 없어서입니다(#355 때와 같음). `check:pr` 뒤에 바뀐 것은 화면 시험 파일 하나입니다.
- 실제 서버 시험: storeport `dd9e71a` · 임시 DB(포트 55451, 끔) · 주문 40,000.
  - 일부 반품 끊김 → 틀린 PIN → No → Retry: 가짜 Xendit 에서 나간 돈 20,000 = 장부 20,000
  - 전액 끊김 → Yes 에 30,000 입력 → 거절 문구 → 40,000: 주문이 Refunded, 새로 보낸 환불 0
- 개발 · 운영 DB, 상시 서버, 실제 Xendit 은 부르지 않았습니다.
- 실제 서버 시험 파일은 커밋하지 않았습니다: `/private/tmp/claude-501/s/073114887976/scratchpad/zz-real-pos.spec.ts` · `/private/tmp/claude-501/s/073114887976/scratchpad/zz-real-server.spec.ts` · 로그 `/private/tmp/claude-501/s/073114887976/scratchpad/real.log` (임시 폴더라 지워질 수 있음)

## 미검증
- 실제 Xendit 과 실제 Xendit 대시보드
- 실제 태블릿. 특히 iPad 에서 한 창이 닫히고 다음 창이 열리는 것(웹에서만 확인, 0.3초 간격)
- `qris_refund_unresolved` 칸이 들어간 실제 서버 응답 (단위 시험으로만 확인)
- 결과 모르는 환불 2건을 고르는 화면은 모의 응답으로만, 서버가 `payment_id_required` 로 답하는 경우는 단위 시험으로만 확인
- #356 의 CI 결과

## 이연 순증감
**−1** (새로 미룸 1: SDK 가 오류 종류를 버려 안 나오는 기존 버튼 · PIN 횟수 / 끝냄 2: 푸는 POS 화면 · 재시도 창 안내)

M1-1219-FU · storeport #840 CHANGES · blocker 1 nit 4 · 본 head 69afa9f8c7a8dedbb9debeea9600630a9f5c4c4c
relay #431 APPROVE · blocker 0 nit 1 · 본 head 100f8f56b539b65187da66d2ef6f3b7d405ad588

## 쉬운 말 결론
1. **정말 된다.** 바뀐 레시피로 폰 화면을 실제로 띄웠다. 등록된 상품 6개만 나오고 nastar 는 없다. 폰 크기로 "초코케이크 2개 주세요" → "조각이요" → 링크 → 가짜 결제 완료까지 갔다.
2. **한 가지가 틀린다.** 팔지 않는 "초코라떼"를 라떼와 초코케이크로 읽는다. "초코라떼 2잔 주세요" → "조각이요" 라고 하면 라떼 2잔과 조각 케이크가 둘 다 담긴다. 값을 물어도 케이크와 라떼 값이 같이 나온다.
3. **relay #431 은 머지해도 된다. storeport #840 은 몇 줄 고친 뒤에 머지한다.** 고칠 줄은 리뷰에 그대로 적었고, 사본에 넣어 시험까지 통과했다.

## 리뷰 주소 (올린 뒤 다시 확인함)
- https://github.com/CuriocityDevAi/storeport/pull/840#pullrequestreview-6511687641 · 첫 줄 "판정: CHANGES"
- https://github.com/CuriocityDevAi/curiocity-relay/pull/431#pullrequestreview-6511687734 · 첫 줄 "판정: APPROVE"

## Kyu 확인 항목
- 상담봇: 고친 뒤 `초코라떼 2잔 주세요` 를 눌러 본다. 초코케이크를 되묻지 않고 매니저에게 넘어가면 맞다.

## blocker 1 (#840)
- "초코라떼" · "초코 치즈빵" 이 상품 둘로 읽힌다. "바닐라 라떼" 는 맞게 사람에게 간다. 담기려면 되물음에 답해야 하고, 결제 전에 요약이 한 번 보인다.
- 고침: `hear.ts` 1줄 + `names.ts` 4줄.

## nit
- #840-1: `따뜻한 치즈빵 1개랑 라떼 1잔 주세요` → 묻지 않고 라떼 (핫). 다른 상품에 붙은 말이 라떼의 온도가 된다. 상품은 맞고 요약에 온도가 보여 nit 으로 두었다. 넷 가운데 가장 먼저 고칠 것.
- #840-2: `라떼 한 잔 얼마예요?` 는 사람에게 간다.
- #840-3: 되물음에 `조각 말고 홀이요` 는 사람에게 간다. 잘못 담기지는 않는다.
- #840-4: blocker 의 글을 시험 목록에 더하면 좋다.
- #431-1: 첫 번 띄우기는 Wing 을 굽다가 실패했다(Google 글꼴을 받다가 `next/font` 오류). 바꾼 것 없이 다시 띄우니 됐다. PR 탓은 아니다. ds chat 을 처음 켤 때 같은 오류가 보이면 한 번 더 켠다.

## 돌린 것
| 명령 | 종료 코드 | 결과 |
|---|---|---|
| `node sim/core/boot/run.mjs --recipe sim/apps/talk-to-order/boot.json` + 포트 9483~9491 (1번째) | 1 | wing-build 실패 (글꼴) |
| 같은 명령 (2번째) | 0 | READY 57초 · 커밋 69afa9f |
| 390 폭 Playwright 걷기 (앞단 → 폰 → Wing → 가짜 결제) | 0 | 완료 · 브라우저의 바깥 요청 0 |
| `node --test sim/tests/talk-to-order.test.mjs` | - | 5 통과 · 실패 0 |
| 두뇌 관련 시험 16개 파일 (`vitest run`, 포크 1) | 1 | 15개 파일 통과 · 740 통과 · 18 건너뜀 · `order-book` 은 못 돌림 |
| 두뇌 `tsc --noEmit` | 0 | 오류 0 |
| 글 200여 개를 넣어 보기 | 0 | 위 blocker 와 nit |
| 고친 줄을 넣은 사본: 주문 시험 10개 파일 · `tsc` | 0 | 470 통과 · 오류 0 |

- 스샷: `/Users/kyu.lee/.hub-runner/reports/m1/M1-1219-FU/shots/` (1~8 = 걷기 · x1 = 초코라떼 · x2 = 따뜻한 치즈빵)

## 미검증
- `order-book.test.ts`: 이 컴퓨터의 시험 DB 자리 32개가 다 차서 못 돌렸다. PR 은 `book.ts` 를 바꾸지 않았다.
- `ds chat on` 명령 자체: 상시 자리를 건드릴 수 있어 레시피와 앞단을 따로 띄웠다. 앞단과 가짜 은행은 설정 사본에서 안쪽 포트만 바꿨다.
- 진짜 AI · Nastar 자동 걷기 12개 · Wing 타입 검사.
- #840 에는 CI 가 하나도 돌지 않았다(base 가 묶음 가지).

## 알려 둘 것
- 내 실수 하나: relay 워크트리를 처음에 러너 폴더 안(`~/projects/curiocity-relay/curiocity-relay-wts/`)에 만들었다. 바로 `curiocity-relay-wts/` 로 옮기고 빈 폴더를 지웠다. 러너 폴더에 남은 것은 없다.
- 켠 서버와 임시 DB 는 다 껐고 워크트리도 지웠다. 상시 설계심과 ds chat 이 구워 둔 것은 건드리지 않았다. 진짜 AI · WhatsApp · 결제 호출 0.

## 이연 순증감: 0 (새로 미룬 것 0 − 끝낸 것 0)

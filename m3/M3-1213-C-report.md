부분 완료 — PR #267 (relay · CI 초록 · 머지 안 함). 재료 저장 · 번호 가림 · 거절 · 새 DB 재생은 됐고, 회귀 `sim-script-live` 가 두 번 실패했는데 원인을 못 정했다.

## 쉬운 말 결론
1. 이제 승인하면 "나중에 사람 없이 다시 걸을 재료"가 같이 저장되고, 하나라도 빠지면 승인이 안 되면서 이유가 화면에 뜬다.
2. 금액은 누른 그대로 남고 손님 번호는 어디에도 안 남는다. 저장된 재료만으로 새 DB 에서 다시 걸어 현금 3/3 · QRIS 2/2 초록이었다.
3. 단, 손님 화면에 앞 손님 화면이 남아 있으면 다음 재생은 빨강이다(4번 중 4번). 다음 작업(L3)에서 재생 전에 화면을 비워야 한다.

막힌 것: 60분 상한. `sim-script-live` 실패가 이번 변경 탓인지 먼저 가려야 한다(원본 코드로 같은 시험을 돌려 비교) — 머지 전에 다음 검증 세션이 할 수 있음.

## 재료 4종이 저장된 모습 (번호 없음)
`path.json` 의 `replay`:
```json
{"seed":{"source":"fallback_seed","dev_db_copy":false,"files":["seed/idr-seed.ts","seed/img"],"files_sha256":"8b9eb617…","data_sha256":"7d6c59e7…","data_count":4},
 "start":{"region":"Test Region","currency":"idr","register":"open","login":{"pos":"signed_in","cd":"signed_in"}},
 "customer":{"state":"first_visit","by":"screen"},"private_slots":{"phone":10}}
```
`trace.jsonl` — 현금 금액 단계(숫자 남음) / 번호 단계(가림 + 번호 자리 표시) · `wait_for` = 무엇이 보일 때까지:
```json
{"n":6,"app":"pos","testid":"numpad-key-7","label":"7","screen":"pos.tender.cash","wait_for":[{"app":"pos","path":"/checkout/tender-cash/*","testid":"numpad-key-5"}]}
{"n":7,"app":"cd","testid":"key-•","label":"•","screen":"cd.keypad","private":"phone","wait_for":[{"app":"cd","path":"/customer-display-web/","testid":"key-•"}]}
```
번호 검색: 저장 파일 21개(채널 · 기록 폴더 · 관찰 로그 · 대본)에서 0건. 시험 안의 자동 검사도 같은 것을 본다.

## 번호 가림 화면 표
기준은 `sim/apps/meros-pos-cd/sim.config.json:249` (`private_inputs`). POS 는 금액·번호·PIN 이 모두 `numpad-key-N` 이라 바깥 testid 로 가른다. 목록에 없는 숫자판은 가리고 승인을 거절한다.

| 화면 | testid | 위치 | 처리 |
|---|---|---|---|
| 손님 화면 키패드 | keypad-panel | storeport KeypadPanel.tsx:120 · :175 | 가림 · 실제로 걸음 |
| 손님 화면 키패드(옛 화면) | keypad-screen | storeport KeypadScreen.tsx:90 · :265 · :502 | 가림 · 단위만 |
| 번호 다시 넣기(Change number) | 위 키패드와 같음 | KeypadPanel.tsx:175 | 가림 · 걷지 않음 |
| POS 손님 추가 | add-customer-phone-numpad | app/customer-lookup.tsx:75 | 가림 · 단위만 |
| POS 손님 연결 | link-customer-sheet / -numpad | loyalty/LinkCustomerSheet.tsx:123 · :142 | 가림 · 단위만 |
| POS 결제 중 손님 연결 | customer-link-sheet / -numpad | payment/CustomerLinkSheet.tsx:257 · :282 | 가림 · 단위만 |
| POS 나중에 연결 | late-link-phone | orders/LateLinkCustomerSheet.tsx:252 | 가림 · 단위만 |
| 배달 · 수령 연락처 | delivery-phone · fulfill-contact | payment/DeliveryInputs.tsx:122 · orders/FulfillSheet.tsx:178 | 가림 · 단위만 |
| PIN | numeric-keypad | ui/NumericKeypad.tsx:33 | 가림 · 단위만 |
| 금액(현금·분할·카드·재승인·환불) | cash- · split-first-amount- · card- · retry-approval- · void-refund-numpad | CashTenderPanel.tsx:157 · split-tender:823 · CardTenderPanel.tsx:159 · orders.tsx:345 · VoidRefundSheet.tsx:802 | 그대로 남김 · 현금만 실제로 걸음 |

## 재생과 거절 결과
- 걸은 적 없는 새 DB(포트 8089) · 저장된 대본만으로: 손님 화면을 비운 상태에서 현금 3/3 · QRIS+번호 2/2 초록. 비우지 않고 이어 돌린 4번은 모두 빨강(결제 버튼이 잠김).
- 걸었던 DB 에서: 두 경로 각각 보통 5/5 · 바쁨 2/2 초록. **새 DB 에서 5·2 는 못 채움.**
- 재료 하나(상품 데이터 지문)를 지우면 승인 거절 + 팝업 글: "나중에 다시 걸을 재료가 빠져 저장하지 않았어요 — …"
- 손님 상태를 화면으로 모르면 팝업이 "처음 온 손님 / 전에 온 손님"을 묻고, 답하면 승인됨.
- 옛 기록: 실제 채널 사본(기록 1건 · 실패 케이스)이 그대로 읽히고 파일 변화 없음. 승인된 옛 기록의 "재생 불가"는 단위 시험으로만 확인(사본에 승인 기록이 없음).

## 넣은 검사와 "망가뜨리면 빨강"
| 검사 | 망가뜨린 것 | 결과 |
|---|---|---|
| 영수증 합계 | 영수증 합계만 99,000 으로 바꿈(실제 앱) | 빨강 |
| 승인 때 없던 오류 문구 | "Payment failed" 가 1초 뒤 뜸(가짜 앱) | 빨강 |
| 누른 버튼의 글자 | Cash → Refund(가짜 앱) | 빨강 |

같은 이름의 두 번째 요소(`.first()`)는 시간이 모자라 안 함 → L3 목록.

## 회귀 (명령 · 종료 코드)
| 명령 | 결과 |
|---|---|
| `node --test` (store · build · shell · replay · 대본 생성기 · 앱 설정) | 153 통과 / 0 실패 |
| `node --test scripts/__tests__/sim-script-red/red.test.mjs` | 17 통과 / 0 실패 |
| `playwright -c scripts/__tests__/sim-approval` | 6 통과 · exit 0 |
| `playwright -c scripts/__tests__/sim-script-live` | **2번 모두 exit 1.** 1차(5 · 2): 초록 7/7 뒤 "1초 뒤 값이 바뀜" 칸. 2차(보통 1): 초록 1/1 · 그 칸과 "금액 깨기"는 통과, "버튼 없애기" 칸. 두 번 다 빨강은 났지만 기대한 자리가 아님(2차는 3단계에서 손님 화면 QRIS 금액을 기다리다 멈춤). 이번 변경 탓인지 · 쓰던 DB 에 남은 화면 탓인지 **원인 미확정** · 원본 코드와 비교 안 함 |
| `playwright -c scripts/__tests__/sim-flow` | 103개 중 102 통과 · 1 실패. 실패 = 1440×900 카드 넘침(전부터 흔들리던 것 · 고치지 않음). 같은 코드로 따로 돌린 1번은 통과 |
| `bash scripts/sim-charter-check.sh` | 로컬 36(기준과 같음). CI 는 낱말 2건으로 빨강이었다가 마지막 커밋에서 초록 |

회귀에서 찾아 고친 제 버그: 마지막 버튼을 누르자마자 끝내면 승인이 거절되던 것 · 영수증 합계 칩이 타임라인 카드를 넘치게 하던 것.
로그: `/private/tmp/claude-501/s/640540434702/scratchpad/final/` · `/private/tmp/claude-501/s/640540434702/scratchpad/fresh/` · `/private/tmp/claude-501/s/640540434702/scratchpad/fresh2/` · 거절 화면 `/private/tmp/claude-501/s/640540434702/scratchpad/log1/reject.png` · 손님 묻기 `/private/tmp/claude-501/s/640540434702/scratchpad/final/mat/ask-customer.png`

## 기술 선택 (3줄)
- 선택지: A 숫자 버튼 testid / B 바깥 testid 목록 / C 화면 이름
- 채택: B
- 이유: POS 는 금액과 번호의 버튼 testid 가 같아 A 는 불가능하고, B 는 목록에 없으면 가리고 거절하므로 번호가 새지 않는다

## L3 에 넘길 목록
- 사람 없는 재생기: 지금 재료로 처음 손님 경로는 충분. **재생 전에 손님 화면을 비우거나 매번 새 DB 를 쓰는 일**이 더 필요
- 재방문 손님 = 미리 심은 번호(`SIM_REPLAY_PHONE`) · PIN 경로 = `SIM_REPLAY_PIN` 필요 · 주문 id 가 든 버튼은 재생 불가
- 외부 결제: 이번 QRIS 는 시험용 QR 의 Simulate 로 재생됨. 진짜 Xendit 시험 모드 + 웹훅은 안 해 봄
- 같은 이름의 두 번째 요소(`.first()`)
- 잠깐 떴다 사라지는 오류(MutationObserver) · 값만 바뀐 재승인을 안 묻는 것 · A→B 승인 뒤 A 를 걸으면 "비교할 기준이 없어요" · 덮어쓸 때 이전 판 보관 · DB 없는 시험을 CI 에 연결
- 이미 쌓인 옛 관찰 로그(`http-proxy.jsonl`)에는 요청 본문이 그대로라 번호가 있을 수 있음. 건드리지 않았음 — 지울지는 Kyu 결정
- 끝내지 않은 경로의 브라우저 임시 저장과 화면 사진, 글로 친 이름은 가리지 않음

## Kyu 실기 안내 3단계 (PR 머지 + 설계심 반영 뒤)
1. https://air-m1.taild09147.ts.net/ 를 연다. 왼쪽 POS 에서 상품 하나 → Checkout → Cash → 금액을 숫자판으로 누르고 Process payment. → 오른쪽 손님 화면에 결제 완료가 보이면 정상.
2. 위쪽 **통과로 종료** → **전체 승인**을 누른다. → 팝업이 닫히면 정상. "재료가 빠져 저장하지 않았어요 — …"가 뜨면 그 글을 그대로 알려 주면 된다.
3. **경로 목록**을 연다. → 방금 경로에 "재생 불가" 글이 **없으면** 정상. 예전에 승인한 경로에는 "재생 불가 · 다시 승인 필요"가 붙는 것이 정상.

## 미검증
- 새 DB 에서 보통 5 · 바쁨 2 (현금 3 · QRIS 2 까지만) · `sim-script-live` 전체 초록
- 경로 목록의 "재생 불가" 글을 실제 브라우저에서 보는 것 · POS 쪽 번호 숫자판과 번호 다시 넣기를 실제로 걷는 것 · 재방문 손님 재생
- Air 상시 설계심에는 반영하지 않음(강제 재배포 금지)

## 이연 순증감
0 (새로 미룬 것 4: 재생 전 화면 비우기 · 재방문/PIN 번호 · 주문 id 버튼 · 옛 로그 − 끝낸 것 4: 키패드 숫자 단계 가림 · 영수증 합계 · 오류 문구 · 버튼 글자)

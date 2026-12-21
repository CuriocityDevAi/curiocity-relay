M0-1219-BV · fork #372 · head a5d31e7753d1efc37d9db52982ddff587e17d9bf · 날짜 꼴 "5 Dec 13:00–15:00" · 상태 칩 "Awaiting pickup" · CI 초록

## 쉬운 말 결론
1. **날짜를 헷갈리지 않는다.** POS 픽업 칩이 "12/05" 대신 "5 Dec 13:00–15:00" 으로 나온다.
2. **돈을 낸 픽업 주문은 "Awaiting pickup" 으로 보인다.** 미결제 · 취소 · 건네준 주문과 Takeaway · Pre-order · Delivery 주문은 전과 같다.
3. **인니어 "5 Des" 는 준비만 됐고 화면에는 아직 안 나온다.** POS 에 언어 설정이 없고 화면이 모두 영어라서다.

PR: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/372 (머지하지 않음 · 충돌 없음 · 앞뒤 사진은 PR 본문)

## 알아 둘 것
- **지시서 목록 밖 파일도 고쳤다.** 날짜 글을 만드는 함수가 `lib/pos-order-adapter.ts` 에 있어서다. 그 시험과 `e2e/flows/06-orders-wing-pickup.spec.ts` 의 기대값도 바꿨다. 결제 · 주문 만들기 코드는 건드리지 않았다.
- **검색 목록은 서버가 고쳐져야 완전하다.** M2-1219-BW 가 찾은 대로 서버가 `payment_status` 를 `null` 로 주면, 검색 목록에서는 "Awaiting pickup" 이 나오지 않는다. storeport 일감이다.

## 선택지 (인니어 "5 Des")
- 선택지: A) 언어 인자만 준비 · B) 태블릿 언어를 따름 · C) POS 언어 설정 신설
- 채택: A. `wingPickupText(metadata, 'id')` 가 "5 Des" 를 내고 시험도 있다. 부르는 곳은 모두 영어다.
- 이유: B 는 영어 화면에 "Des" 만 섞인다. C 는 이 일감보다 크다.

## 확인한 것
| 명령 | 결과 |
| --- | --- |
| `npm run check:pr` | 종료 코드 0 · PASS 5 · FAIL 0 · 단위 시험 1718 통과 |
| `npx expo export -p web` | 종료 코드 0 |
| `npx playwright test --config playwright.config.ts e2e/flows/06-orders-wing-pickup.spec.ts` | 4 통과 (360px · 1194px · 기본 목록 · 검색 목록) |
| `node scripts/run-all.mjs assertions` | 종료 코드 1 · 49 중 48 통과. `m0-1103-c` 는 이 컴퓨터에 `magick` 이 없어 실패했고, CI 의 assertions 는 통과 |
| PR CI | lint · unit-tests · assertions · flow-tests · playwright 통과 · heavy-cloud 건너뜀 |

- `check:pr` 첫 실행은 단위 시험 5개가 실패했다. 워크트리 옆에 비교용 storeport 폴더가 없어서였다. 워크트리를 `~/projects/pos-M0-1219-BV` 로 옮긴 뒤 모두 통과했다.
- `check:pr` 은 코드 커밋에서 돌렸다. 그 뒤 커밋은 사진 4장뿐이다.
- 사진: 포크 가지의 `docs/M0-1219-BV-{before,after}-{360,1194}.png`
- 진짜 LLM · WhatsApp · 결제 호출 0. 화면 시험의 서버 응답은 가짜다.

## 미검증
- 진짜 storeport 서버
- 실제 태블릿
- 주문 상세 화면의 상태 칩(목록과 같은 함수를 쓰지만 열어 보지 않음)

## 이연 순증감
**-1** (새로 미룬 것 1: 인니어 화면에서 "5 Des" 보이기 · 끝낸 것 2: M2-1219-BW nit 1 · 2)

범용 5항은 설계심 PR 용 점검표라 POS 리포인 이 PR 에는 해당 없음.

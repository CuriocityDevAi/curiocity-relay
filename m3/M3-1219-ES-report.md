M3-1219-ES · storeport #1060(base G-next) · 빨강 2 → 0 · 까닭(시험) · 제품 고장 ✅없음 · CI 가 안 돌리는 시험 폴더 13

**쉬운 말 결론**
1. 이미 빨갛던 시험 둘을 초록으로 만들었다(손님 문장 4/6 → 6/6 · 로열티 화면 0/9 → 9/9). 손님이나 돈에 닿는 고장은 아니었다.
2. 둘 다 화면과 글은 바뀌었는데 시험이 읽는 자리를 같이 고치지 않아서 빨개졌다. CI 가 부르지 않는 시험이라 아무도 몰랐다.
3. CI 가 안 돌리는 시험 폴더가 13곳 있다. 가장 큰 것은 Wing 의 단위 시험 498개 전부다. 지금은 모두 초록이고, 맥에서 push 할 때만 돈다.

**먼저 알 것**
- 일감은 "그 두 시험 파일만"이라 했는데, 시험 본문이 아니라 시험이 읽는 자리가 낡은 것이었다. 그래서 시험용 껍데기 한 줄 · 문장 표(`scripts/customer-sentences.mjs`) · 거기서 뽑는 문서(`customer-sentences.html`)를 고쳤다. 두 시험 파일과 제품 코드는 그대로다.
- #1060 은 base 가 main 이 아니라 CI 가 돌지 않는다.
- push 는 막히지 않았다(`--no-verify` 안 씀). 원격 커밋 = 내 HEAD = `f6dd9805`.

## 언제부터 · 왜
| 시험 | 시작 | 까닭 |
| --- | --- | --- |
| 로열티 화면 `loyalty-gate.spec.ts` | 2026-11-24 `989d7bd5` (#417) | 화면을 새 자리로 옮겼는데 시험용 껍데기는 옛 자리를 그렸다. 바로 앞 커밋 초록 · 이 커밋 빨강(9개 중 2개를 돌려 확인) |
| 손님 문장 `customer-sentences.test.mjs` | 2026-12-28 `f24dd1b4` (#915) | 봇의 배달 글 6개가 들어왔는데 "언제 나가나" 표에 안 적혔다. 그 뒤 Wing 의 새 글도 쌓였다(커밋마다 되짚어 확인) |

## 고른 길
- 선택지: 시험의 기대를 느슨하게 / 표를 채움 / 새 글 묶음을 모두 "넣지 않는 것"으로.
- 채택: 표를 채움. 한 장의 문장이 526 → 618 로 늘었다. 로그인 · 내 정보 · 안내문 같은 묶음 12개만 "넣지 않는 것"에 이름을 적었다.
- 이유: 느슨하게 하면 시험을 없애는 것과 같고, 모두 빼면 손님이 주문 중에 보는 글이 검토에서 빠진다.

## CI 가 안 돌리는 시험 (목록만 · 고치지 않음)
왜 안 돌았나: 손님 문장 시험은 CI 에 부르는 줄이 없다. 로열티 시험은 2026-11-16 `202997d8` (#293)이 관리자 화면 검사를 smoke 만 돌게 바꾸며 빠졌다.

| 폴더 | 안 도는 것 | 지금 |
| --- | --- | --- |
| `apps/wing/src` | 67파일 전부 | 498 초록 |
| `apps/wing/e2e` | 71 중 68 | 미검증 |
| `apps/careagent-admin/e2e` | 8 전부 | 미검증 |
| `apps/commerce-core/e2e` | 4 중 3 | 로열티 초록 · 나머지 2 미검증 |
| `packages/event-contracts` | 전부 | 21 초록 |
| `packages/receipt-lines` | 전부 | 50 초록 |
| `packages/receipt-view-model` | 전부 | 15 초록 |
| `scripts` | 6 중 4 | 초록 |
| `.github/scripts` | 5 중 2 (ci-summary · route-heavy) | ci-summary 초록 · route-heavy 미검증 |
| `apps/commerce-core/scripts` | it-template | 미검증 |
| `apps/customer-display/scripts` | native-diff | 11 초록 |
| `docs/careagent/whatsapp-test` | check-door | 18 초록 |
| `infra/careagent-chatwoot/tests` | fixtures | 6 초록 |

## 돌린 것 (진짜 AI · WhatsApp · 결제 0)
- `node --test scripts/customer-sentences.test.mjs` → 6/6.
- `playwright test loyalty-gate.spec.ts` (빈 포트 5391 · 가짜 API · 한 번에 하나) → 9/9.
- commerce-core `tsc --noEmit` 종료 0 · 고친 파일 prettier 통과. lint 는 돌리지 않았다.
- push 훅(두 번 다 종료 0): commerce-core 1533(원래 건너뛰던 것 1) · Wing 498 · careagent-contracts 419 · careagent-admin 168 초록. 훅은 여러 패키지를 함께 돌려서, 그동안은 "한 번에 하나"가 아니었다.

## 내기 전에
- 시험을 지우거나 건너뛰게 함 → 안 함. 시험 파일 둘은 한 글자도 안 바뀌었고 수도 6 · 9 그대로다.
- 제품 코드를 고침 → 안 함. PR 의 파일 셋은 시험용 껍데기 · 문장 표 도구 · 뽑은 문서다.
- 일부러 깨뜨려 봄: 표에서 한 줄을 빼니 2개가 빨강이 됐다.

## 미검증
- 위 표의 "미검증" 칸.
- 상담봇 두뇌의 시험은 돌리지 않았다(고친 두뇌 파일이 없어 훅도 건너뜀).

## 다음 일감으로
1. CI 에 안 도는 시험을 넣기. Wing 단위 시험부터 권한다.
2. CI 의 로열티 필터(`ci.yml` 의 `loyalty_admin`)가 옛 자리를 본다. 새 로열티 화면만 바뀌면 관리자 화면 검사가 켜지지 않는다.

이연 순증감: 0 (새로 2 − 끝낸 2)

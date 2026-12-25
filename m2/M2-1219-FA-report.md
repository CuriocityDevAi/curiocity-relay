M2-1219-FA · storeport #800 · head bf67e6484e0f8b270a9ce8a4c12c1b47e8c74b0e · 커스텀 상품 → 링크 0

## 쉬운 말 결론
1. **커스텀 케이크를 주문하겠다는 글에는 이제 결제 화면 링크가 나가지 않고 사람에게 간다.** 상품 이름이나 주소 이름에 커스텀이라는 말이 있으면 막는다.
2. **보통 상품은 그대로다.** 같은 가게에서 nastar 를 주문하면 전처럼 nastar 화면 링크가 나간다.
3. **남은 구멍 하나**: 이름에도 주소 이름에도 커스텀이라는 말이 없는 커스텀 상품은 알아보지 못한다. 머지는 R0 가 다시 보고 CI 가 초록이 된 뒤다.

## 못 고친 것 · 알릴 것
- 이름과 handle 둘 다 커스텀이라는 말이 없는 상품(예: `Kue Pesanan` / `kue-pesanan`)은 코드로 알아볼 표시가 없다. 이 경우는 돌려 보지 않았다.
- 🔴 **M2-1219-EY 의 커밋 3개(c750bd2a · f17f264e · e60620e3)는 이 기계의 로컬 가지 `M2-1219-EY` 에만 있다.** 그 일이 60분 제한으로 멈춰 원격에 가지가 없다. 건드리지 않았다. 허브 워크트리 `hub-m2` 는 지금 `M2-1219-EX` 가지다.

## 바뀐 줄
- `apps/careagent-brain/src/gates/order-link.ts`
  - `./words` 에서 `has` 를 더 가져옴
  - `CUSTOM` · `isCustom`: 리뷰에 적힌 그대로. 상품 이름과 handle 을 함께 본다(인도네시아어 · 영어 · 한국어 · 일본어)
  - `if (!all.length) …` 바로 다음: `if (all.some(isCustom)) return { why: "human_by_setting" };`
  - 그 위에 주석 한 줄: 커스텀 주문서(계획서 C11)가 생기면 바뀔 자리
- `apps/careagent-brain/tests/order-link.test.ts`: 시험 9개 더함
- main `7176ba78` 을 합침(충돌 없음 · 합친 커밋 0fe588d7) · 고침 커밋 bf67e648
- PR #800 본문: 커스텀 상품이 있는 가게의 줄과 이번 검사 결과를 더함

## 내기 전에 스스로 깨뜨려 본 것
- 커스텀이라는 말이 없는 상품(handle 만): 이름 `Kue Pesanan`, handle `custom-cake` 로 "mau pesan kue pesanan" 과 그 화면의 "mau pesan ini" · "bisa order online ga?" → 모두 사람, 링크 0.
- 보통 상품이 같이 막히는지: 커스텀 상품이 있는 가게에서 "mau pesan nastar" · nastar 화면의 "mau pesan ini" → nastar 링크. "bisa order online ga?" → 주문 첫 화면. 막히지 않음.
- 리뷰의 글 넷과 앞 대화에서 말한 커스텀 상품("mau pesan itu") → 모두 사람, 링크 0.
- 고침을 끄고 돌리면 새 시험 9개 중 8개가 실패한다(나머지 하나는 보통 상품 시험이라 통과가 맞다).

## 실제로 돌린 것 (`VITEST_MAX_FORKS=1 VITEST_MIN_FORKS=1`)
| 명령 | 종료 | 합계 |
|---|---|---|
| `npx vitest run tests/order-link.test.ts` (고침 끔) | 1 | 8 실패 · 123 통과 |
| `npx vitest run tests/order-link.test.ts` (고침 넣음) | 0 | 131/131 |
| `npx vitest run order-link talk-before rule-answer easy shop-products wing-products words` | 0 | 8파일 · 590/590 |
| `npx tsc --noEmit` (careagent-brain) | 0 | 오류 0 |
| `scripts/naming-check.sh` | 0 | 통과 |
| `git push origin M2-1219-EX` (훅이 전체 시험) | 0 | 두뇌 3878/3878 · 약속 414/414 · 관리 화면 160/160 · Wing 통과 |
| `git ls-remote origin M2-1219-EX` | 0 | bf67e648 = 내 HEAD |

- 로그: `/private/tmp/claude-501/s/371577285949/scratchpad/red.txt` · `/private/tmp/claude-501/s/371577285949/scratchpad/green.txt` · `/private/tmp/claude-501/s/371577285949/scratchpad/rel.txt` · `/private/tmp/claude-501/s/371577285949/scratchpad/push.txt` (임시라 지워질 수 있다)
- 진짜 AI · 진짜 WhatsApp · 진짜 결제 호출 0. 설계심과 남의 프로세스는 건드리지 않았다.

## 미검증
- 새 커밋의 CI: 22:37 WIB 에 막 시작해 대기 중이었다. GitHub 은 충돌 없음(MERGEABLE)으로 표시.
- `pnpm run check:pr` 한 묶음은 돌리지 않았다. eslint 는 careagent-brain 에 설정이 없어 돌지 않는다.
- 진짜 상품 서버의 `Custom Cake` 로는 해 보지 않았다(시험은 지어낸 상품).

## 다음 일감으로
- 커스텀 상품을 이름 대신 상품의 표시(태그나 칸)로 알아보기. C11 커스텀 주문서와 함께 하면 맞다.
- M2-1219-EY 의 로컬 커밋 3개를 이어서 push 하기.

이연 순증감: +1 (새로 미룸 1: 말이 없는 커스텀 상품 알아보기 · 끝낸 것 0)

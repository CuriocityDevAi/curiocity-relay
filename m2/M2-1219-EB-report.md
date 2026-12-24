M2-1219-EB · storeport #772 · 겹치는 이름

**쉬운 말 결론**
1. "Choco chip brownies"(안 파는 것)를 물어도 이제 싼 AI(Haiku)가 Choco Chip Cookie 값을 보내지 못한다. 리뷰의 글 9개에서 샌 것이 9 → 0 이다.
2. 파는 상품 이름을 코드로 바꿔 만든 글 928개에서도 샌 것이 768 → 0 이다. 아는 상품과 가게 안내는 그대로 24개 중 15개가 Haiku 부터다.
3. 재리뷰를 받을 수 있다. 로컬 시험은 모두 통과했고 GitHub CI 는 리포트를 쓸 때 도는 중이었다. 진짜 AI 로는 재지 않았다.

**못 고친 것 (먼저 알림)**
- 그림 글자는 말로 보지 않는다: `nastar 🧀 berapa kak` 는 Nastar 값이 나간다.
- 때나 시각의 말만 더한 글(`nastar kue pagi berapa`)도 Nastar 로 본다.
- Sonnet 이 다른 상품을 고르면 막을 검사가 없는 것은 main 과 같다.

**Kyu 확인 항목**: 상담봇에 "Choco chip brownies berapa kak?" 를 물어 Choco Chip Cookie 값이 오지 않는지 본다.

## 한 일
- PR: https://github.com/CuriocityDevAi/storeport/pull/772 · 가지 `M2-1219-DP` · head `8420489e` (`git ls-remote` 로 원격 = 내 HEAD 확인). 최신 main(9354f206) 합침 · 충돌 0.
- 일감 머리에는 새 가지 `M2-1219-EB` 라고 있지만 [REQ] 1 이 #772 가지에 이어서라고 해 그대로 이었다. 새 PR 은 없다.
- `src/ladder/answer.ts`: 부른 상품의 이름을 빼고도 코드가 모르는 말이 글에 남으면 Sonnet 에서 시작한다.
- 시험: `haiku-first` 에 23개 더함. `haiku-first` 1개 · `ladder` 2개는 새 규칙에 맞게 고쳤다(까닭은 PR 본문).

## 선택지
- (A) 리뷰의 patch 그대로: 이름 바로 앞뒤 낱말만 본다 · (B) 글 전체의 낱말을 본다.
- 채택: B.
- 이유: A 는 리뷰의 9개는 막지만 만든 글 928개 중 408개가 샌다(`nastar yang keju` · `nastar (keju)`). 24개 중 15개는 둘 다 같다.
- 대가: 모르는 말이 하나라도 있으면 Sonnet 이라, 실제 손님 글에서는 Haiku 비율이 15/24 보다 낮을 수 있다(`Nastar cocok buat hadiah lebaran berapa ya` 도 이제 Sonnet 부터).

## 내기 전에
- 이름이 겹치는 안 파는 상품에 파는 상품 값이 나가는지: 리뷰의 글 9개 → 0 · 만든 글 928개 → 0. 따로 20개를 손으로 더 넣어 보니 `nastar tahu`(두부)가 새어 고치고 시험에 넣었다. 남은 것은 위의 그림 글자와 때의 말이다.
- 정말 그 상품인 글 11개(줄여 부름 · 한 글자 오타 · 한국어 이름): 사람에게 바로 간 것 0. Haiku 부터 5 · Sonnet 부터 6, 모두 봇이 답했다(가짜 AI 가 맞는 상품을 고를 때).
- 다른 상품 화면에서 `Kastengel bisa diambil di mana kak?`: 화면의 상품 값이 나가지 않는다. 같은 화면에서 영업시간을 물으면 그대로 Haiku 다.
- `있어요` 를 300번 붙여 쓴 글에도 멈추지 않는다.

## 실측 (`VITEST_MAX_FORKS=2 VITEST_MIN_FORKS=1`)
| 명령 | 종료 코드 | 합계 |
| --- | --- | --- |
| `npx vitest run tests/haiku-first.test.ts` (고치기 전 코드) | 1 | 12 실패 · 42 통과 (예상대로) |
| 같은 시험 (리뷰의 patch) | 1 | 4 실패 · 50 통과 |
| `npx vitest run tests/{haiku-first,ladder,facts-bundle,wrong-ai,evals}.test.ts` | 0 | 630 통과 (마지막 고침 전) |
| `npx vitest run tests/{haiku-first,ladder}.test.ts` (마지막 코드) | 0 | 135 통과 |
| `npx tsc --noEmit -p .` | 0 | - |
| `pnpm run check:pr` | 0 | PASS 5 · FAIL 0 |
| `git push` 훅 | 0 | 두뇌 2,366 · 관리자 153 · 약속 410 통과 |

- 로그: `/private/tmp/claude-501/s/738661338751/scratchpad/` (임시 폴더라 지워질 수 있다)
- 진짜 AI · WhatsApp · 결제 호출 0. 머지 안 함.

## 미검증
- 진짜 Haiku · Sonnet 의 답.
- 실제 손님 글에서 Haiku 로 시작하는 비율.
- 이 head 의 GitHub CI 결과.

## 이연 순증감
+1 = 새로 미룬 것 2(그림 글자 · 때의 말만 더한 이름) − 끝낸 것 1(리뷰 nit 1: 아는 것과 모르는 것을 섞은 글은 이제 Sonnet 부터)

## 다음 일감으로
- 음식 그림 글자(🧀 등)를 모르는 말로 보기.
- 리뷰 nit 2(숫자 없는 "Kastengel juga sama") · nit 3(안 파는 상품의 위치를 물으면 주소만 답함)은 고치지 않았다.

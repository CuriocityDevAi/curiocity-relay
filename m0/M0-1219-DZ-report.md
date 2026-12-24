M0-1219-DZ · storeport #772 CHANGES · blocker 1 nit 3 · 본 head 8cd036aba9e5e454da4a9da74b1efdb7c7a1a583

**쉬운 말 결론**
1. 정말 되나: 지난번에 샌 글은 막혔다. 새로 지은 글 15개에서 싼 AI(Haiku)가 엉뚱한 상품을 골라도 나간 것은 0개다. 아는 상품과 가게 안내는 그대로 Haiku 부터다(24개 중 15개).
2. 안전한가: 아직 한 군데 샌다. "Choco chip brownies"(안 파는 것)를 물으면 Choco Chip Cookie 값 Rp 18.000 이 나간다. 이름 앞부분이 파는 상품과 겹치는 글 9개가 모두 그랬다. main 은 이런 글을 Sonnet 이 먼저 본다.
3. 머지해도 되나: 아직 안 된다. 고칠 코드를 돌려 보고 리뷰에 그대로 적었다. 넣으면 9개가 0개가 되고 15/24 는 그대로다. 기대값 1개만 바꾸면 된다.

**Kyu 확인 항목**: 상담봇. 고친 뒤 "Choco chip brownies berapa kak?" 를 물어 Choco Chip Cookie 값이 오지 않는지 본다.

## 리뷰 주소
- https://github.com/CuriocityDevAi/storeport/pull/772#pullrequestreview-6501978059
- 리포(`CuriocityDevAi/storeport`)와 번호(772)를 올리기 전후로 확인했다. COMMENT 리뷰이고 첫 줄이 `판정: CHANGES` 다.
- 프롬프트의 가지 이름은 `M2-1219-DZ` 지만 실제 PR 가지는 `M2-1219-DP` 다. head sha 는 프롬프트와 같다.

## [REQ] 답
1. **바뀐 줄**: `8cd036ab` 의 `ladder/answer.ts` · `ladder/text.ts` · 시험 2개만 봤다(main 합친 것은 뺐다).
2. **새 글 15개**(안 파는 것 3 · 오타 2 · 한국어 2 · 일본어 2 · 섞기 3 · 다른 상품 화면 3): 묻지 않은 상품의 값이 나간 것은 PR 0 · main 0. 이와 따로 지은 "이름이 겹치는 안 파는 상품" 9개는 PR 에서 9개 모두 샜다. main 에서는 그중 3개만 돌렸고 0개였다.
3. **Haiku 부터**: 24개 중 15개로 PR 숫자와 같다. 새로 지은 아는 상품 7개와 가게 안내 2개도 모두 Haiku 에서 시작했다.

## 실측 (`apps/careagent-brain` · `VITEST_MAX_FORKS=2 VITEST_MIN_FORKS=1`)
| 명령 | 종료 코드 | 합계 |
| --- | --- | --- |
| `npx vitest run tests/{haiku-first,ladder,facts-bundle,wrong-ai,evals}.test.ts` (PR head) | 0 | 608 통과 |
| `npx vitest run tests/zz-m0.test.ts` (내 글 19개 × 가짜 Haiku 5가지 · PR 과 main 따로) | 0 · 0 | 결과를 찍어 견주는 시험 |
| `npx vitest run tests/zz-m1.test.ts` (내 글 15개 · PR 만) | 로그로 1 통과 확인 | 위와 같음 |
| 고침을 넣고 `npx tsc --noEmit -p .` | 0 | - |
| 고침을 넣고 내 시험 2개 | 0 | 이름이 겹치는 9개 중 샌 것 0 |
| 고침을 넣고 위 5파일 | 1 | 607 통과 · 1 실패(`haiku-first` 의 `nastar sama kastengel`. 이제 처음부터 Sonnet 이라 기대값만 바꾸면 된다) |

- 로그 · 내 시험 · 고침 patch: `/private/tmp/claude-501/s/459270655248/scratchpad/` (임시 폴더라 지워질 수 있다)
- 진짜 AI · WhatsApp · 결제 호출 0. 코드 push 0. 리뷰용 워크트리 2개는 지웠다.

## 미검증
- 진짜 Haiku 가 이런 글에서 얼마나 자주 틀리는지.
- 두뇌 시험 전체와 Postgres 시험은 다시 돌리지 않았다.
- 이 head 의 GitHub CI: 리뷰를 올릴 때 아직 도는 중이었다. 머지 전에 확인해야 한다.
- 고침의 낱말 목록은 시험 글을 보며 골랐다. 실제 손님 글에서는 Sonnet 으로 더 갈 수 있다.

## nit (막지 않는다)
1. 아는 것과 모르는 것을 섞어 물으면 아는 것만 답하고 모르는 쪽은 말없이 빠진다(고침을 넣으면 Sonnet 부터).
2. AI 가 숫자 없이 "다른 것도 값이 같아요"라고 쓰면 검사를 지난다. 다음 일감으로 권한다.
3. 안 파는 상품을 어디서 찾느냐고 물으면 주소만 나간다.

## 이연 순증감
+1 (새로 미룬 것 1: nit 2 의 "값이 같아요" 막기 · 끝낸 것 0. blocker 는 이 PR 에서 고친다)

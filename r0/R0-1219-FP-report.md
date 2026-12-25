R0-1219-FP · storeport #772 CHANGES · blocker 1 nit 2 · 본 head 8420489ea85cf8eded7a50226f73a9b3f7da5aba

**쉬운 말 결론**
1. 정말 되나: 지난번에 지적한 글은 다 막혔다. 하지만 파는 이름 둘을 붙인 안 파는 상품("Red velvet nastar")이나 "jam"(잼) 같은 말이 붙으면, 싼 AI(Haiku)가 파는 상품의 값을 그대로 보낸다.
2. 안전한가: 싼 AI 만 틀리게 하면 새 글 20개 중 7개가 샌다. main 은 0개다. 다만 비싼 AI(Sonnet)도 똑같이 틀리면 main 도 샌다.
3. 머지해도 되나: 아직 아니다. 막는 patch 를 리뷰에 그대로 붙였다. 내 쪽에서 돌리니 새는 글 0, 싼 AI 비율은 그대로, 시험은 모두 초록이다. 넣은 뒤에는 그 줄만 보면 된다.

- Kyu 확인 항목: 상담봇. 지금 볼 것 없음(머지 뒤 확인).
- 리뷰: https://github.com/CuriocityDevAi/storeport/pull/772#pullrequestreview-6502252795
  - 올리기 전에 리포 `CuriocityDevAi/storeport` · 번호 772 · head 를 다시 확인했고, 올린 뒤 주소도 `storeport/pull/772` 다. 같은 계정이라 COMMENT 이고 본문 첫 줄이 `판정: CHANGES` 다.

## [REQ] 결과
1. **본 범위**: `8cd036ab` 뒤 커밋 `8420489e` 하나(`ladder/answer.ts` 와 시험 2개). main 합친 것(`301fe564`)은 뺐다.
2. **새 글 20개**(Haiku 만 틀리게 · Sonnet 은 "못 답함"): 값이 나간 글은 main 0 · PR 7 · patch 0.
   - 이름 둘을 붙인 글 4 · `jam` 2 · `Nastar lengkap` 1(뜻이 애매한 글이다).
3. **PR 이 적은 남은 것**(그림 글자 2 · 때의 말 2): main 0 · PR 4 · patch 0. main 에서는 새지 않는다.
   - 2번과 3번의 11개 모두, Sonnet 도 표시된 빈칸을 그대로 쓰면 main 에서도 똑같이 샌다.
4. **평범한 손님 글 20개**: Haiku 에서 시작 main 10 · PR 13 (65%) · patch 13. 15/24 (63%)보다 낮지 않다. 글은 내가 지었고 실제 손님 글의 비율이 아니다.
   - main 에서 봇이 답하는데 PR 에서 사람에게 가는 글은 0개다.

## 실측 (`apps/careagent-brain` · `VITEST_MAX_FORKS=2 VITEST_MIN_FORKS=1`)
| 명령 | 종료 코드 | 합계 |
| --- | --- | --- |
| PR: `npx vitest run tests/{haiku-first,ladder,facts-bundle,wrong-ai,evals}.test.ts` | 0 | 631 통과 (15/24 · 928개 중 샌 글 0) |
| PR: `npx tsc --noEmit -p .` | 0 | - |
| PR · main 각각: `npx vitest run tests/zz-probe.test.ts` (내가 만든 글 44개) | 0 · 0 | 위 숫자 |
| patch 넣고: 위 5파일 + `zz-probe` | 0 | 632 통과 (631 + 내 것 1) |
| patch 넣고: `npx tsc --noEmit -p .` | 0 | - |

- 견준 main 은 `9354f206` 이다.
- 코드 수정 · PR 가지 push 0. patch 는 내 임시 워크트리에서만 돌렸고, 그 워크트리 2개는 지웠다. patch 전문은 리뷰에 있다.
- 진짜 AI · WhatsApp · 결제 호출 0.

## 미검증
- 두뇌 시험 전체와 Postgres 시험(다시 돌리지 않음).
- CI `heavy-mac-cd`: 07:07 WIB 에 아직 도는 중이었다. 건너뛴 `heavy-cloud` 둘을 빼면 나머지는 통과.
- 진짜 Haiku 가 얼마나 자주 이렇게 틀리는지.

## 다음 일감으로 (막지 않음)
- `order` · `pesan` · `left` 를 아는 말에 더하면 Haiku 비율이 오른다.
- `Red velvetnya udah ada lagi belum kak?` 는 main 과 PR 모두 사람에게 간다.

## 이연 순증감
+2 (새로 미룬 것 2: 위 "다음 일감으로" 둘 · 끝낸 것 0)

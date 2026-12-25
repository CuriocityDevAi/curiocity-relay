M1-1219-DT · storeport #772 CHANGES · blocker 1 nit 2 · 본 head b9c86f15f8cc01158387155af34535350c9a9008

**쉬운 말 결론**
1. 정말 되나: 거의 됐다. "아는 말만 싼 AI" 로 뒤집은 규칙은 맞고, 지난번에 샌 글은 모두 막혔다. 다만 한국어 재료 이름 `수수` · `가을` 이 아는 말로 잘못 읽혀, 안 파는 것을 물어도 Nastar 값이 나간다.
2. 전과 똑같은가/안전한가: 이 틈은 main 에는 없다. 로마자 상품 이름에 한국어 재료를 섞어 쓴 글에서만 나서 실제로는 드물 것이다. 평범한 질문은 전과 같이 봇이 답한다.
3. 머지해도 되나: 아직 아니다. 조건 한 줄이면 닫힌다(리뷰에 그대로 적었고 돌려 봤다). 고친 뒤에는 그 줄만 보면 된다.

- **Kyu 확인 항목**: 상담봇. 지금 볼 것 없음.
- **리뷰 주소**: https://github.com/CuriocityDevAi/storeport/pull/772#pullrequestreview-6502721291 (`storeport/pull/772` 확인 · 같은 계정이라 COMMENT 이고 본문 첫 줄이 `판정: CHANGES`)

## [REQ] 결과
1. **허락 목록의 말**: 한국어는 아는 조각으로 나뉘면 통과하는데 한 글자 조사도 조각이라 `수+수` · `가+을` 이 샌다(blocker). `kue`(케이크로도 읽힘)와 `can`(깡통)은 nit 이다.
2. **`easyIn`**: `easy.ts` 는 밖으로 내보내기만 바뀌었다. 이 길로 나간 2개(`Ada kue red velvet kak?` · `pagi nastar berapa kak?`)는 main 도 똑같이 나간다. 새 구멍이 아니다.
3. **새 글 26개**(Haiku 는 표시된 빈칸을 그대로 쓰고 Sonnet 은 못 답함):

| | main `1f883729` | 이 PR | 한 줄 고침 뒤 |
| --- | --- | --- | --- |
| 봇이 값을 답함 | 2 | 10 | 5 |
| 그중 blocker 글 | 0 | 5 | 0 |

- 고친 뒤 main 보다 많은 3개는 nit 이다: `Harga kue red velvet berapa kak?` · `nastar kue satu toples berapa` · `How much is a can of nastar?`. 앞의 것은 안 파는 케이크로도 읽히지만, 가게 설정이 `kue` 를 제 쿠키를 부르는 말로 쓰고 PR 도 남은 것으로 적어 두어 blocker 로 세지 않았다.
- 평범한 새 글 10개는 이 PR 과 main 모두 봇이 답한다.

## 실측 (`apps/careagent-brain` · `VITEST_MAX_FORKS=1 VITEST_MIN_FORKS=1`)
| 명령 | 종료 코드 | 합계 |
| --- | --- | --- |
| `npx vitest run tests/haiku-first.test.ts tests/ladder.test.ts` | 0 | 126 통과 |
| `npx vitest run tests/{facts-bundle,wrong-ai,evals,korean,typos,gates}.test.ts` | 0 | 828 통과 |
| `npx tsc --noEmit -p .` | 0 | - |
| `npx vitest run tests/zz-probe.test.ts` (새 글 · PR 과 main 각각) | 0 · 0 | 위 표 |
| 한 줄 고침 뒤 `haiku-first` · `ladder` · `korean` | 0 · 0 | 211 통과 · Haiku 15/24 그대로 |
| 한 줄 고침 뒤 `tsc` · `prettier --check` | 0 · 통과 | - |

- PR 의 CI 는 초록이고 MERGEABLE 이다(리뷰 때 확인).
- 로그와 새 글 시험 파일: `/private/tmp/claude-501/s/806462209624/scratchpad/` (임시 폴더라 지워질 수 있다)
- 진짜 AI · WhatsApp · 결제 호출 0. PR 가지에 push 하지 않았고, 내가 만든 워크트리 둘은 지웠다.

## 미검증
- 두뇌 시험 전체와 Postgres 시험(다시 돌리지 않고 CI 로 봄) · 진짜 Haiku 가 얼마나 자주 이렇게 답하는지.

## 이연 순증감
+1 (새로 미룸 1: `kue` · `can` 의 두 뜻 · 끝낸 것 0)

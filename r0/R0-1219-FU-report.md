R0-1219-FU · storeport #772 CHANGES · blocker 1 nit 1 · 본 head 11dc58a9eab6240e0460a02e6dd53ecc1e3bdd0e

**쉬운 말 결론**
1. 정말 되나: 지난번에 샌 글 5개는 모두 막혔다. 그런데 지난 리뷰가 적어 준 한 줄이 모자랐다. `혹시수수 nastar 있어요?` 처럼 앞말에 재료 이름을 붙여 쓰면 아직 Nastar 값이 나간다.
2. 전과 똑같은가/안전한가: 평범한 한국어 물음 10개는 모두 봇이 답한다. 이 틈은 main 에는 없다. 띄어쓰기를 빼먹은 글에서만 나서 실제로는 드물 것이다.
3. 머지해도 되나: 아직 아니다. 함수 하나를 몇 줄 고치면 닫힌다(리뷰에 그대로 적었고 돌려 봤다). 고친 뒤에는 그 함수만 보면 된다.

- **Kyu 확인 항목**: 상담봇. 지금 볼 것 없음.
- **리뷰 주소**: https://github.com/CuriocityDevAi/storeport/pull/772#pullrequestreview-6502971832 (`storeport/pull/772` 를 올리기 전과 뒤에 확인 · COMMENT 이고 본문 첫 줄이 `판정: CHANGES`)
- **PR 가지**: 발부서에는 `M0-1219-ED` 로 적혀 있으나 실제 가지는 `M2-1219-DP` 다. head sha 는 발부서와 같고, 올리기 직전에도 그대로였다.

## [REQ] 결과
1. **바뀐 줄**: `b9c86f15` 뒤 커밋 1개, `answer.ts` 의 `splits` 조건과 시험 추가. 낱말의 첫 조각만 막아서 긴 말 뒤의 `수+수` · `가+을` 은 통과한다(blocker).
2. **평범한 물음 10개**: 이 PR · main · 고침 뒤 모두 10/10 봇 답. `nastar는 얼마인가요?` 는 셋 다 Sonnet 에서 답한다.
3. **head**: 리뷰를 올리기 직전에 다시 확인했고 같았다.

| 샌 글 수 | main `2b7ca05f` | 이 PR | 고침 뒤 |
| --- | --- | --- | --- |
| 지난 리뷰의 5개 | 0 | 0 | 0 |
| 붙여 쓴 새 글 7개 | 0 | **7** | 0 |
| 아는 긴 말 × (`수수` · `가을` · `살수`) 345개 | 0 | **210** | 0 |
| 한 글자 조각 둘 324개 | 100 | 100 | 100 |

- 한 글자 둘의 100개는 `요요` · `은은` 처럼 조사를 되풀이한 글이고 main 과 수가 같다.
- nit: 띄어 쓴 `수 수 nastar` · `가 을 nastar` 도 샌다. 이렇게 적는 손님은 거의 없다.

## 실측 (`apps/careagent-brain` · `VITEST_MAX_FORKS=1 VITEST_MIN_FORKS=1`)
| 명령 | 종료 코드 | 합계 |
| --- | --- | --- |
| `npx vitest run tests/{haiku-first,ladder,korean,wrong-ai}.test.ts` (이 head) | 0 | 331 통과 |
| `npx tsc --noEmit -p .` (이 head) | 0 | - |
| 새 글 시험 (이 PR · main · 고침 뒤, 각각) | 0 · 0 · 0 | 위 표 |
| 고침 뒤 `haiku-first` · `ladder` · `korean` | 0 | 212 통과 · Haiku 에서 시작 15/24 그대로 |
| 고침 뒤 `npx tsc --noEmit -p .` | 0 | - |

- 로그 · 새 글 시험 · 고침 diff: `/private/tmp/claude-501/s/303398521018/scratchpad/` (임시 폴더라 지워질 수 있다)
- 진짜 AI · WhatsApp · 결제 호출 0. PR 가지에 push 하지 않았고, 내가 만든 워크트리 셋은 지웠다. 설계심은 건드리지 않았다.

## 미검증
- 두뇌 시험 전체와 Postgres 시험(다시 돌리지 않음).
- CI 의 `heavy-mac-cd` · `heavy-mac-pos` 는 08:44 WIB 에 아직 도는 중이었다. 끝난 결과는 못 봤다.
- 고침의 `prettier` · lint 는 돌리지 않았다.

## 이연 순증감
0 (새로 미룬 것 0 · 끝낸 것 0)

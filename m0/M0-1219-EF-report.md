M0-1219-EF · storeport #772 APPROVE · blocker 0 nit 1 · 본 head 281100c02f8decc55679d340f901c45de17e894c

**쉬운 말 결론**
1. 된다. 한국어 낱말을 조각내 알아보던 규칙이 이 PR 의 코드에서 없어졌고, 그 규칙 때문에 새던 글은 모두 막혔다.
2. 안전하다. 가짜 AI 로 견준 글에서 main 보다 틀린 값이 더 나간 것은 0개다. 평범한 상품 질문 15개는 전과 같이 모두 봇이 답한다.
3. 머지해도 된다. 단 CI 의 `heavy-mac-cd` 가 09:34 WIB 에 아직 도는 중이었으니, 초록이 된 것을 보고 머지한다.

**Kyu 확인 항목**: 상담봇 — 따로 할 것 없음. 싼 AI 로 시작하는 비율은 지어낸 질문 24개 중 15개 그대로다.

## 리뷰 주소
- https://github.com/CuriocityDevAi/storeport/pull/772#pullrequestreview-6503297300 (올린 뒤 `storeport/pull/772` 확인)
- 같은 계정이라 COMMENT 리뷰이고 첫 줄이 `판정: APPROVE` 다.
- head 는 시작할 때와 올리기 직전 모두 같았다. 일감에는 가지가 `M2-1219-EG` 로 적혀 있지만 PR 의 실제 가지는 `M2-1219-DP` 다. head 는 일감과 같다.

## [REQ] 별 결과
| 번 | 결과 |
| --- | --- |
| 1 | `splits` 삭제 확인. 조각으로 알아보는 길은 쉬운 답 관문 `easyIn` 에만 남았고 main 에 있던 것이다(이 PR 은 `easy.ts` 에서 `export` 만 바꿈) |
| 2 | 앞 리뷰들의 표에 적힌 손님 글은 모두 시험 파일에 있다. 새 시험을 고치기 전 `11dc58a9` 코드에 돌리면 3개 빨강(적은 글 13개 · 만든 글 732개가 샘), 지금은 0 |
| 3 | 새 글 15개: 봇이 답한 것은 main 1 · PR 1(같은 글 `Nastar kue ada kak?`). 나머지 14개는 둘 다 사람 |
| 4 | 올리기 직전 head 같음 |

더 해 본 것: 코드로 만든 한국어 글 4,995개. 봇이 답한 글은 main 400 · PR 403.

## nit
1. 더 나간 셋은 `nastar 있어요 에요` · `nastar 있어요 이야` · `nastar 있어요 이죠`(종류를 price 로 둔 때)다. 정말 Nastar 를 물은 글이고 값도 맞다. PR 본문 표의 "같은 글"에 예외로 적으면 된다.

## 실측 (`VITEST_MAX_FORKS=1 VITEST_MIN_FORKS=1` · `apps/careagent-brain`)
| 명령 | 종료 코드 | 합계 |
| --- | --- | --- |
| `npx vitest run tests/{haiku-first,ladder,facts-bundle,wrong-ai,evals,korean,typos,gates}.test.ts` | 0 | 8파일 956 통과 |
| 같은 `haiku-first` 를 `11dc58a9` 의 `src/ladder` · `src/gates` 로 | 1 (기대한 빨강) | 3 실패 |
| 견주는 임시 시험 `zz-ef.test.ts` (PR · main `80dbc5fb`) | 0 · 0 | 위 숫자 |
| `npx tsc --noEmit -p .` | 0 | - |
| `npx prettier --check` (바뀐 5파일) | 0 | - |

로그: `/private/tmp/claude-501/s/757171195933/scratchpad/green.log` · `/private/tmp/claude-501/s/757171195933/scratchpad/red.log` (임시 폴더라 지워질 수 있다)

- 진짜 AI · WhatsApp · 결제 호출 0. 더해진 src 줄에 새 바깥 호출 없음.
- 코드 수정 · push 0. 내가 만든 워크트리 2개는 지웠다. 설계심과 남의 프로세스는 건드리지 않았다.

## 미검증
- 두뇌 시험 전체와 Postgres 시험(따로 돌리지 않음) · `heavy-mac-cd` 의 결과 · 진짜 AI 의 답.

## 이연 순증감
0 (새로 미룸 0 · 끝낸 것 0)

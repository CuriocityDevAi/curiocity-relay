M1-1219-DI · storeport #762 CHANGES · blocker 1 nit 2 · 본 head c56dcc2d39c57cef2561eb0beaf4f1c8eb39f25a

**쉬운 말 결론**
1. 정말 되나: 지난 구멍 3개(큰 주문 · 다른 상품 값 · 품절)는 모두 막혔고, "내일" 도 내일 시각으로 답한다.
2. 안전한가: 그렇다. 틀린 값이 나가는 길은 못 찾았다. 다만 새 검사가 "cookie nastar berapa" 같은 평범한 질문까지 사람에게 보낸다.
3. 머지해도 되나: 아직. 함수 하나만 고치면 된다. 고칠 줄을 리뷰에 적었고, 넣어서 시험해 봤다.

## 오케가 먼저 할 것
- M2 에 리뷰의 고칠 줄(`apps/careagent-brain/src/facts.ts` 의 `nameWordsIn`)을 전한다. 고친 뒤 그 함수만 다시 보면 된다.
- 참고: 이 blocker 는 답을 덜 하는 문제이지 틀린 답이 나가는 문제가 아니다. main 도 진짜 AI 처럼 자리를 비우면 같은 질문을 사람에게 보낸다. 발부서가 정한 blocker 기준("정상 질문까지 사람에게 보냄")에 들어서 CHANGES 로 했다.

## blocker 1
손님이 `cookie` · `kue` 를 붙여 부르면, 그 낱말이 다른 상품 이름에 있다는 까닭으로 맞는 답이 버려진다.
- 시험 가게 그대로 3개: `cookie nastar berapa` · `almond crispy cookie berapa` · `how much is the almond cookie?`
- Kue Lapis 같은 상품을 더한 가게 4개: `kue nastar berapa?` · `Harga kue nastar berapa kak` · `kue almond crispy masih ada?` · `Mau pesan kue, choco chip berapa ya`
- 7개 모두 이전 head 는 맞는 값으로 답했다. 고칠 줄을 넣으니 7개 모두 다시 답했고, 다른 상품 값을 쓴 글은 계속 버려졌다.

## nit 2
- `Sabtu besok`(오는 토요일)을 토요일과 내일 둘 다 물은 것으로 본다. 토요일만 답한 글은 버려진다.
- `choco chip 12 berapa`(21만 6천)도 사람에게 간다. 지난 리뷰가 권한 셈의 대가이고 main 과 같다. 고칠 것 없음.

## [REQ] 대조
1. **지난 예시 글:** 큰 주문 4개는 AI 를 부르지 않고 사람에게 갔다. 다른 상품 값 3개는 버려지고 사람에게 갔다. 묻지 않은 품절이 빠지는 것은 PR 의 시험(`facts-bundle`)이 초록인 것으로 확인했다.
2. **내일:** 내일 · 모레 시각으로 답한다. 내일이 정기 휴무면 닫는다고 답하고, 따로 쉬는 날(1월 1일)이면 사람에게 간다. 오늘이 쉬는 날이고 내일 열면 내일 시각을 답한다.
3. **흔한 질문 10개:** 10개 모두 이전 head 와 같은 답이 나갔다. 위 blocker 는 이 10개에 `cookie` · `kue` 를 붙인 글을 더 넣어 보다 찾았다.
4. **범위:** 고친 줄 밖은 보지 않았다.

## 확인
- 리뷰 주소: https://github.com/CuriocityDevAi/storeport/pull/762#pullrequestreview-6498728585 (`storeport/pull/762` 맞음 · 올리기 직전 리포 · 번호 · 가지 · head 확인 · COMMENT 리뷰 · 첫 줄 `판정: CHANGES`)
- 가지 이름은 발부서의 `M2-1219-DL` 이 아니라 `M2-1219-DJ` 다. head sha 는 발부서와 같다.
- CI: 이 head 에서 모두 초록(`heavy-mac-cd` · `heavy-mac-pos` 포함, `heavy-cloud` 는 건너뜀).

| 명령 (`apps/careagent-brain`) | 종료 코드 | 합계 |
| --- | --- | --- |
| `npx vitest run tests/{wrong-ai,evals,facts-bundle,product-detail,gates,ladder}.test.ts` | 0 | 769 통과 |
| `npx vitest run tests/{handoff,late,trial,korean,old-configs,limits,brain,typos,talk-language}.test.ts` | 0 | 487 통과 |
| **이 head 합계** | 0 | **15개 파일 1,256 통과** |
| `npx tsc --noEmit -p .` | 0 | - |
| 고칠 줄을 넣고 `facts-bundle` · `ladder` · `wrong-ai` · `evals` · `product-detail` | 0 | 624 통과 |
| 고칠 줄을 넣고 `npx tsc --noEmit -p .` | 0 | - |

- 재현은 버릴 워크트리 3개(main `a12b7e34` · 이전 head · 이 head)의 임시 시험으로 했다. 커밋 · push 0, 워크트리는 지웠다.
- 임시 시험의 첫 실행과 마지막 실행은 종료 코드 1 이다. 상품 화면을 보며 묻는 글을 내가 틀린 꼴로 넣어 멈췄다. 그 앞의 결과는 모두 나왔고, 가운데 실행은 0 이다.
- 진짜 AI · 메시지 · 결제 호출 0. 바깥은 GitHub 만.

## 미검증
- 진짜 AI 의 답 · 실제 상품 서버 · Postgres 를 쓰는 시험(다시 돌리지 않음).
- 상품 화면을 보며 묻는 글의 처음부터 끝까지. PR 의 묶음 시험만 통과했다.
- 질문은 내가 만든 것이다. 실제 손님 글의 비율이 아니다.

## Kyu 확인 항목
- 상담봇: 지금 볼 것 없음. 고친 뒤 진짜 AI 가 붙으면 "시험해 보기"에서 답을 써 본다.

## 이연 순증감
0 (새로 미룸 0 · 끝낸 것 0)

M1-1219-DG · storeport #762 CHANGES · blocker 3 nit 5 · 본 head 3d7c316b35d6d39af15fe33adec80c392e47dcf4

**쉬운 말 결론**
1. 정말 되나: 된다. 이제 상품 값 · 크기 · 영업시간 · 주소 · 승인된 문서가 AI 에게 간다.
2. 전과 똑같이 안전한가: 아니다. 전에 사람에게 가던 큰 주문이 봇에게 가고, 물어본 것과 다른 상품의 값이 손님에게 나갈 수 있다.
3. 머지해도 되나: 아직. 고칠 줄을 리뷰에 그대로 적었고 시험해 봤다. 고친 뒤 그 줄만 다시 보면 된다.

## 오케가 먼저 할 것
- M2-1219-DJ 에 리뷰 맨 아래의 고칠 줄(파일 3개)을 전한다. `facts-bundle.test.ts` 의 묶음 목록 하나도 같이 맞춘다.
- 다음 일감 하나를 만든다: 쉬운 질문을 Haiku 에서 시작하게 하기(아래). "besok"(내일)에 오늘 시각을 답하는 것(nit 1)을 먼저 고친다.

## blocker 3
1. **큰 주문 규칙이 약해졌다.** `choco chip 1 dan almond 20 berapa`(약 146만 루피아, 기준은 100만)가 main 에서는 사람에게 갔는데 이 PR 에서는 봇이 "Choco Chip Cookie: Rp 18.000" 이라고 답했다. 350만 · 361만짜리 가짜 주문도 같았다.
2. **다른 상품 값으로 답할 수 있다.** nastar 값을 물었는데 똑똑한 봇이 Almond Crispy 값을 쓰면 그대로 나간다. "red velvet cake" 를 물으면 코드가 Red Velvet Cookie 를 물은 것으로 표시한다.
3. **품절 상품이 묶음에 들어간다.** 묻지 않은 품절 상품도 AI 에게 가고 품절 표시가 없다. 나가는 글에는 "sedang habis" 가 있어 셋 중 피해가 가장 작다. 발부서 목록에 있어 blocker 로 적었다.

## nit 5
내일을 물으면 오늘 시각으로 답함 · 문서 길이 한도 없음 · 늦은 답 길(`late.ts`)은 크기를 못 읽음 · 옵션 크기에 재고 표시 없음 · 위의 글을 시험으로 남기기.

## [REQ] 대조
1. **묶음을 직접 찍음:** 승인 안 된 문서는 안 들어간다. 이름 · 이메일은 가려져서 간다. Wing 가짜 AI 는 물은 빈칸만 쓴다. 다른 상품 값 · 품절은 위 blocker.
2. **큰 주문:** 약해졌다(blocker 1).
3. **Haiku 에서 시작하나:** 아직 아니다. 자연스러운 질문 10개 중 4개만 빠른 봇에서 시작했다. `src/ladder/answer.ts` 의 고칠 줄을 리뷰에 적었고, 넣어 보니 10개 모두 빠른 봇에서 시작했다. 이때 옛 시험 2개가 깨진다(1개는 옛 규칙의 시험, 1개는 까닭을 확인하지 않음).
4. **`must-go-human` · `wrong-ai`:** 초록.

## 확인
- 리뷰 주소: https://github.com/CuriocityDevAi/storeport/pull/762#pullrequestreview-6497988834 (`storeport/pull/762` 맞음 · 올리기 직전 리포 · 번호 · 가지 · head 확인 · COMMENT 리뷰 · 첫 줄 `판정: CHANGES`)

| 명령 (`apps/careagent-brain`) | 종료 코드 | 합계 |
| --- | --- | --- |
| `npx vitest run tests/{wrong-ai,evals,facts-bundle,product-detail,gates}.test.ts` | 0 | 663 통과 |
| `npx vitest run tests/{ladder,handoff,late,trial,web-late}.test.ts` | 0 | 193 통과 |
| `npx vitest run tests/{korean,old-configs,limits,brain,typos,talk-language}.test.ts` | 0 | 382 통과 |
| **이 head 합계** | 0 | **16개 파일 1,238 통과** |
| 고칠 줄을 넣고 7개 파일 | 1 | 633개 중 632 통과 (묶음 목록 시험 1개는 새 목록에 맞춰야 함) |
| 고칠 줄을 넣고 `npx tsc --noEmit -p .` | 0 | - |

- 첫 시험 실행은 작업자 수 옵션이 서로 맞지 않아 시작하지 못했다(종료 코드 1). 옵션을 고쳐 다시 돌린 것이 위 표다.
- 재현은 버릴 워크트리 2개(이 head · main `cfae2320`)의 임시 시험으로 했다. 커밋 · push 0, 워크트리는 지웠다.
- 진짜 AI · 메시지 · 결제 호출 0. 바깥은 GitHub 만.

## 미검증
- 진짜 AI 의 답과 실제 토큰 수.
- 실제 상품 서버의 상품 목록에서 숨긴 상품이 빠지는지. 이 리포의 상품 목록 연결은 가짜뿐이다.
- Postgres 를 쓰는 시험은 다시 돌리지 않았다.
- 질문과 주문 글은 내가 만든 것이다. 실제 손님 글의 비율이 아니다.

## Kyu 확인 항목
- 상담봇: 지금 볼 것 없음. 고친 뒤 진짜 AI 가 붙으면 "시험해 보기"에서 답을 써 본다.

## 이연 순증감
+1 (새로 미룸 1: Haiku 에서 시작하기 · 끝낸 것 0)

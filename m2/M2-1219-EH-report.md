M2-1219-EH · storeport #784 CHANGES · blocker 1 nit 2 · 본 head d88d83267bcffac1b3bb29c49630e59b1584feeb

## 쉬운 말 결론
1. **과자 가게로 바꿔 적으면 정말 된다.** 적고 승인하고 둘 다 껐다 켜도 Wing 에 그 답이 나왔다. 그런데 처음 열리는 자전거 가게에 그대로 적으면 20개를 다 승인해도 Wing 에는 0개가 나가고, 화면은 "지금 나가요"라고 한다.
2. **안전한가:** 가게를 바꿀 때 앞 가게 답이 섞이지 않고, 취소한 답은 빠진다. 돌려 본 기존 시험은 전과 같이 통과했다.
3. **아직 머지하면 안 된다.** 고침 두 줄과 CI 를 푸는 한 줄을 리뷰에 적었다. Kyu 는 그것이 머지된 뒤에 답을 적는다.

리뷰: https://github.com/CuriocityDevAi/storeport/pull/784#pullrequestreview-6503551849 (리포 `CuriocityDevAi/storeport`, PR 784 인 것을 올리기 전과 뒤에 확인)

Kyu 확인 항목: 상담봇 — 지금은 없음. 고친 #784 가 머지된 뒤, 지식 화면 맨 위가 "Toko Kue Zuvelo" 인지 보고 답을 적는다.

## [REQ]
| 번호 | 결과 |
| --- | --- |
| 1. 자전거 가게가 먼저 열림 | **blocker.** 390 에서 20개를 저장 · 승인하는 동안 한 번도 막히지 않았다. 390 · 1280 모두 셋째 질문에서 가게 안내가 화면 밖이고 "지금 Wing 상품 화면에 단추로 나가요"만 보인다 |
| 2. 두 설계심 끝까지 한 번 | 통과. 과자 가게 4개 승인 → 둘 다 끔 → 켬 → 승인 4 그대로, Wing 단추 3개 → 하나 취소하면 빠지고 넷째가 단추 → 누르면 적은 답 그대로 |
| 3. 질문 20개 표와 #772 | 맞다. main 과 합친 커밋에서 23/23 |
| 4. CI `check` 빨강 | `docs/careagent/` 의 새 파일 11개가 `docs/feature-map.yaml` 에 없다. `admin-screens` 에 `docs/careagent/**` 한 줄이면 같은 검사가 종료 코드 1 → 0. 나머지 CI 는 통과이거나 건너뜀 |

## 리뷰에 적은 고침
1. `serve-admin.ts` 의 `seed()`: `.sort()` → `.sort().reverse()`. 과자 가게가 먼저 열린다.
2. `text.ts` 의 `button.yes`: "Wing 이 이 가게를 열고 있으면 상품 화면에 단추로 나가요."
3. `feature-map.yaml` 한 줄(위 4번).
4. 따라서 Wing e2e spec 의 기대도 고쳐야 한다.

1 · 2 를 내 워크트리에 넣어 보니 첫 가게가 과자 가게였고, 아래 시험이 통과했다. PR 가지에는 push 하지 않았다.

## nit
1. 가게 안내가 스크롤하면 사라진다.
2. "지금 3개예요" 줄도 어느 가게인지 모르고 센 것이다.

## 돌린 것
| 명령 | 종료 코드 | 결과 |
| --- | --- | --- |
| `vitest run tests/knowledge-routes.test.ts` (main 과 합침) | 0 | 23 통과 |
| `vitest run tests/knowledge.test.tsx` (main 과 합침) | 0 | 9 통과 |
| `vitest run tests/serve-admin.test.ts` 고침 전 · 후 | 0 · 0 | 46 · 46 통과 |
| careagent-admin 전체 (고침 넣고) | 0 | 157 통과 |
| `feature-map-check.mjs --json --diff` 고침 전 · 후 | 1 · 0 | 한 줄로 풀림 |
| `sim/core/boot/run.mjs` 관리자(28374 · 28376) · Wing(29384~29388 · 29391) | READY | 지어낸 HOME · 커밋 632e906(= PR + main) |
| 브라우저 걷기 3개(자전거 20개 · 끝까지 한 번 · 답 글) | 0 | 위 표의 1 · 2 |

- 두 레시피는 `run.mjs` 로 바로 켰다. `ds` 명령으로 켜는 길은 이번에 보지 않았다.
- 설계심 상시 서버가 켜져 있으면 멈추는 검사는 내 시험에서만 껐다(메모리 여유 81%). 상시 서버와 Kyu 의 Wing 은 건드리지 않았고 끝난 뒤에도 떠 있다.
- 진짜 AI · WhatsApp · 결제 호출 0. 관리자 화면이 바깥으로 보낸 요청 0. Kyu 의 답 파일 자리는 만들지 않았다.
- 스샷: `/private/tmp/claude-501/s/580122157068/scratchpad/shots/` (임시 자리라 사라질 수 있다)

## 미검증
- 고친 Wing e2e spec(`knowledge-answer.spec.ts`)
- careagent-brain 전체 시험을 main 과 합친 채 돌리는 것(위 두 파일만 돌림)
- 진짜 AI 가 말로 물은 것을 어떻게 알아듣는지

## 알릴 것
- 이 맥의 디스크 여유가 3GB 남짓(99% 참)이다. 설계심을 새 커밋으로 구울 때 모자랄 수 있다.

이연 순증감: 새로 미룬 것 0 − 끝낸 것 0 = **0** (blocker 는 #784 안에서 고친다)

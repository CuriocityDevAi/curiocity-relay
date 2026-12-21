M3-1219-CA · #721 · head 8e257762605f578471dfa20840d3dbed229c5843 · 두 번 누름 1개 · CI 빨강(main 과 같은 실패 · heavy-mac-cd) · heavy-mac-pos 도는 중

## 쉬운 말 결론
1. 담기를 빠르게 두 번 눌러도 이제 **1개만** 담깁니다(8번 중 8번). 고치기 전에는 8번 모두 2개였습니다.
2. "담는 중" 표시는 누르자마자 붙고, 장바구니 숫자가 바뀌는 순간 풀립니다. 오래 남지 않습니다.
3. 아직 머지는 못 합니다. 상담봇 시험이 **main 에서도 똑같이** 떨어져 CI 가 빨강입니다. 이 PR 이 만든 것은 아닙니다.

**Kyu 확인 항목**: Wing 상품 화면에서 담기를 빠르게 두 번 눌러 장바구니가 1개인지.

## 막힌 것
- `heavy-mac-cd` 의 `careagent-brain` 시험 `tests/serve-admin.test.ts` ("AI 열쇠와 스위치를 다 켠 채로도 가짜다") 실패: `expected 'handed_off' to contain 'Jl. Pantai Khayalan No. 7'`.
- 같은 시험 · 같은 오류가 main `0c483e45`(#712) · main `d4f8574c`(#720) · 이 PR 의 앞 head `626e897c` 에도 있습니다(로그 4개 비교).
- 풀 사람: 상담봇(careagent-brain) 담당. main 이 초록이 된 뒤 이 PR 의 CI 를 다시 돌리면 됩니다.

## 한 일
- `apps/wing/src/modules/products/components/product-actions/index.tsx`: `const busy = isAdding || settling || held !== null`. 겹치게 된 `settling` 두 곳은 뺐습니다(리뷰 nit 3).
- `apps/wing/e2e/add-while-loading.spec.ts`: 두 번 누름 시험 2개 추가(리뷰 nit 2).
- PR 본문에 두 번 누름 전/후를 적었습니다. 새 PR 없음 · 머지 없음.

## 잰 것 (390px · Chromium · 로컬 시험 서버)
| 두 번 누름 | 전 626e897c | 후 8e257762 |
|---|---|---|
| 0.1초 사이 | 2개 4/4 | 1개 4/4 |
| 0.3초 사이 · 서버 +500ms | 2개 4/4 | 1개 4/4 |

## 내기 전에
- [x] 담는 중 표시가 너무 오래 남지 않는지: 20번 쟀습니다. 누른 뒤 17ms 에 붙고(가운데 값), 풀리는 때는 개수가 바뀌는 때와 차이 0ms(가장 긴 것도 0ms). 개수가 바뀌는 데 296ms, 서버 +500ms 이면 795ms.
- [x] 통신이 끊기거나 달력이 끝내 안 오는 때: 단추가 다시 열립니다(기존 e2e 2개 통과).

## 실제로 돌린 명령
- `pnpm test`(wing) → 134/134 통과. push 훅에서도 134/134. `--no-verify` 안 씀.
- `npx tsc --noEmit`(빌드 전) → 2. `logo.svg` 타입 1건, 이 PR 이 안 건드린 파일(R0 리뷰에도 같은 기록).
- `npx next build` → 전 0 · 후 0.
- `playwright … -g "다 열린 뒤" --repeat-each 4` → 전: 1(8 실패, 모두 1개여야 하는데 2개) · 후: 0(8 통과).
- `playwright … add-while-loading bag.spec lettering product-pickup stock-left walk.spec`(phone-390, 51개) → 1(31 통과 · 20 실패). 내가 시험용 공개 키를 빠뜨리고 돌린 탓이 컸습니다.
- 키를 넣고 실패한 20개만 다시(`--last-failed`) → 1(19 통과 · 1 실패). 합쳐서 **50 통과 · 1 실패**.
  - 남은 실패 `walk.spec.ts:18` 가로 넘침: PR 본문에 "수정 전 빌드도 같은 오류"로 이미 적혀 있던 것. 이번에 따로 다시 비교하지는 않았습니다.
  - `bag.spec.ts:85` 키보드: 첫 실행 실패, 다시 돌려 통과. 왜 흔들리는지는 미확인.
- `git ls-remote origin M3-1219-BZ` → `8e257762…` = 내 HEAD.

## 미검증
- 아이폰 Safari · 실제 손가락 누름 · 실서버.
- 1280 노트북 크기 e2e, 위에 적지 않은 나머지 e2e 파일.
- `heavy-mac-pos` 결과(리포트를 쓸 때 도는 중). 앞 head 에서는 통과였습니다.

## 다음 일감으로
- main 의 상담봇 시험 빨강(위 "막힌 것").
- `bag.spec.ts:85` 가 흔들리는 까닭.
- Air 디스크가 거의 찼습니다(빈 자리 약 1.1GB). 다른 작업 폴더는 건드리지 않았습니다.

진짜 AI · 결제 · 메시지 호출 0. 내가 만든 시험 서버(9471 · 8471) · DB · 작업 폴더는 지웠습니다.

이연 순증감: **-1** (새로 미룬 것 1: 키보드 시험 흔들림 − 끝낸 것 2: 리뷰 nit 2 · 3)

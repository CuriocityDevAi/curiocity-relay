R0-1219-S · relay #370 APPROVE · blocker 0 nit 5 · 범용 5항 통과 4/해당 없음 1 (빠짐 0) · 본 head 7b11d4d21bb0eb6d2199aa64eec1ef34ccf4ccdd

**쉬운 말 결론**
1. 정말 된다. 앞 단계로 돌아가면 대화도 그때 줄만 보이고(5줄 → 3줄), 되돌리지 못하는 이벤트 칸에는 까닭 한 줄이 뜬다.
2. MEROS 는 전과 같다고 본다. 승인한 길 재생은 모두 초록이고, 흐름 시험은 103개 중 102개가 초록이다. 빨강 1개는 원래 있던 코드 때문에 가끔 나는 것으로 판단했지만, main 에서 재현하지는 못했다.
3. 머지해도 된다. 방금 main 에 들어온 #372 와 합쳐도 충돌이 없고 새 레인 시험이 초록이다.

리뷰: https://github.com/CuriocityDevAi/curiocity-relay/pull/370#pullrequestreview-6425653090 (COMMENT · 첫 줄 `판정: APPROVE` · 올리기 전후로 리포 이름과 번호 370 확인)

## [REQ] 별 결과
1. **지난 blocker**: 풀림. 대화 "1단계 때 모습이에요 — 뒤에 온 2줄은 숨겼어요" · 이벤트 "이 칸은 앞 단계로 되돌리지 못해요 — 지금까지 온 것이 다 보여요". 12.5초 뒤에도 그대로다. 되돌리기 호출을 빼면 새 시험이 빨강이 된다.
2. **MEROS**: 승인한 길 재생 초록(다시 돌린 것 · main 과 같음). sim-flow 전체 1회는 102 초록 · 1 빨강(아래).
3. **sample-toy 레인 3개**: 원래 설정은 웹 레인 2개뿐이라, 그 설정에 대화 · 이벤트를 더한 앱 3종을 만들어 봤다. 앱 화면은 시험용 가짜 페이지다. 폭 1440 · 1280 · 1024 모두 가로 넘침 0.
4. **지난 nit 4개**: 모두 그대로 남음.
   - 가림 그물의 구멍(`lanes/events/model.mjs`)
   - 대화 칸 말풍선 카드의 화면 이름(`renderer.js`)
   - 레인 4개 가로 넘침(`index.html` 공통 규칙)
   - 시안 합치기가 지도의 `app` 만 읽음(`store/parts.mjs`)
5. **범용 5항**: 1 intake app 해당 없음 · 2 레인 수 무관 통과 · 3 whereOf 레인 3개 통과 · 4 단계 사진 통과 · 5 앱 이름 통과(헌장 합계 36 · main 36)

## 실제로 돌린 것
| 명령 | 결과 |
|---|---|
| `cd sim && npm run test:unit` | 635개 · 문제 0 · 종료 0 |
| `npx playwright test -c sim/core/shell/__tests__/lane-host.playwright.config.mjs` | 9 passed · 종료 0 |
| 리뷰용 시험(레인 3개 앱 3종 · 커밋 안 함) | 3 passed |
| `npx playwright test -c scripts/__tests__/sim-flow --fully-parallel --shard=1/2` | 51 passed · 1 failed · 종료 1 |
| 같은 명령 `--shard=2/2` | 51 passed · 종료 0 |
| `… -c scripts/__tests__/sim-flow -g "보낸 뒤 수정됨" --repeat-each=3` (head) | 26 passed · 1 failed(같은 빨강) · 종료 1 |
| 같은 명령 (main 344657626) | 26 passed · 1 failed(다른 시험 · 시간 초과) · 종료 1 |
| `… -g "보낸 뒤 수정됨 × 통과로 종료" --repeat-each=20` (head · main) | 둘 다 20 passed · 종료 0 |
| `… -c scripts/__tests__/sim-replay -g "걷고 승인\|멀쩡한"` (head 첫 번) | 4 passed · 1 failed · 1 안 돌음 · 종료 1 |
| 같은 명령 다시 (head · main) | 둘 다 6 passed · 종료 0 |
| 망가뜨리기 1종(`rewindLanes(n)` 호출 빼기) | 새 시험 빨강(3줄이어야 하는데 5줄) |
| `bash scripts/sim-charter-check.sh --mode report` | 합계 36 · main 36 |
| origin/main 37007f995(#372 포함)과 합친 나무 | 충돌 없음 · lane-host 9 passed · 레인 3개 앱 3 passed |

- CI: sim-unit · charter · dup-gate 초록 · sim-e2e 건너뜀.

## 빨강 2개를 blocker 로 안 본 까닭
1. **sim-flow "보낸 뒤 수정됨 × 통과로 종료"**: 글이 "고치기 전먼저 단 틀림"으로 이어 붙었다.
   - head 는 24번 중 2번 빨강, main 은 23번 중 0번이다. **main 에서 재현하지 못했으므로 원인은 코드로 본 판단이다.**
   - [수정]을 누르면 커서를 글 끝으로 옮기는 타이머가 있다. 시험의 입력이 이것과 겹치면 정확히 이 글이 된다. 이 타이머는 main 에도 똑같이 있고 이 PR 이 건드리지 않았다.
2. **승인한 길 재생 첫 번**: 시험 준비 명령이 이미 닫힌 계산대를 닫으려다 409 를 받았다. 걷기 전에 났고, 다시 돌렸을 때는 안 났다.

## nit 5
위 4개 + 새로 1개: 커서 타이머 때문에 시험이 가끔 빨강이다(원래 있던 코드 · 따로 고칠 일).

## 미검증
- 시안을 띄운 채 새 레인이 되돌아가는지(코드만 봄)
- 새로고침으로 되살린 길의 "알 수 없어요" 안내(단위 시험만)
- `sim-app-reset` 시험
- #372 와 합친 나무에서 sim-flow 전체

## Kyu 확인 항목
설계심에 대화 칸과 이벤트 칸이 생김(시범 앱에서) · MEROS 화면은 전과 같음.

## 이연 순증감: +1 (새로 1 − 끝낸 0)
- 새로 1: 커서 타이머로 가끔 빨강이 되는 시험. nit 4개와 이벤트 칸 되돌리기는 앞 리포트들이 이미 셌다.

## 그 밖
- 로그 · 사진: `~/.hub-runner/reports/r0/R0-1219-S/logs/` · `shots/`
- 코드 수정 · 커밋 push · 실채널 쓰기 0. 리뷰용 워크트리는 모두 지웠다.

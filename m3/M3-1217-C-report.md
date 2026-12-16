M3-1217-C · 착지 · relay PR #322 · 설계심 2단계 A(M3-1217-B 이어 마무리) · main 받기(충돌 없음) 뒤 시험에서 찾은 회귀 2개를 고쳤고, 돌린 시험 전부 초록

**쉬운 말 결론**
1. 설계심 왼쪽에 사이드바가 생겼습니다. `[≡]` 또는 `⌘\`로 열고 닫고, 새로고침해도 상태를 기억합니다. 안에는 경로 목록 · 보낸 말풍선이 있고, 제안 · 접수 상태 칸은 비워 둔 자리입니다.
2. 네, 오른쪽 칸이 없어졌습니다. 아무것도 안 골랐을 때 나오던 "말풍선 달기" 안내 칸이 자리를 차지하지 않고, 두 앱 화면이 그 폭을 씁니다(스샷 `impl-closed-1440.png`).
3. Kyu 가 실기로 볼 것: `[≡]`로 열고 닫을 때 두 화면이 폭에 맞게 다시 맞는지, 화면에서 Shift+클릭으로 대상을 골라 말풍선 칸이 나타날 때 화면이 그 칸을 덮지 않는지, 사이드바에서 경로 줄을 누르면 자세히가 열리는지.

## 남아 있던 커밋 안 된 변경
- `~/projects/curiocity-relay-wts/M3-1217-B` 에 `sidebar.css` · `sidebar.js` 의 2줄이 남아 있었습니다(사이드바 폭 바뀜 애니메이션 제거). 일감 A 범위라 살려서 커밋했습니다(75b2f4dca).
- stash 목록에 M3-1217 항목은 없었습니다.

## 한 일 (커밋)
- 75b2f4dca: 앞 일감이 커밋 못 한 진행분(애니메이션 제거)
- 9b4e323d3: `git merge origin/main`(f677f99 #314 포함). **충돌 없음**, flow.js 는 main 쪽 그대로입니다.
- bd83f74b5: 고치기 전 sim-flow 시험 4건 중 3건이 빨강이었고, 원인은 아래 두 회귀였습니다.
  1. 안내 칸이 폭 0 이 된 탓에, 대상을 고르면 말풍선 칸(380px)이 새로 생겨도 화면 배율이 다시 맞춰지지 않았습니다. 그래서 화면 머리줄이 [좁히기] 단추를 덮었습니다. → `sidebar.js` 에서 `.frames` 폭을 ResizeObserver 로 지켜보고 resize 를 다시 보냅니다.
  2. 사이드바와 경로 목록 모달에 같은 줄이 함께 떠서 `data-testid-path-row` 가 두 개씩 잡혔습니다. → 사이드바 쪽은 `sb-path-row` · `sb-sent-bubble` 로 바꿨습니다(`library.js` · `ui.js` 에 testid 인자 추가 · sidebar e2e 맞춤).
- 631be1f6a: 스샷 4장

## 실제로 친 명령 · 종료 코드 · 합계 (최종 코드 기준)
| 명령 | 종료 | 합계 |
|---|---|---|
| `cd sim && npm run test:unit` | 0 | 파일 33 · 돈 시험 329 · 바닥 329 · 문제 0 |
| `node --test sim/core/shell/__tests__/sidebar.test.mjs` | 0 | 6 pass |
| `SHOT_DIR=… npx playwright test -c scripts/__tests__/sim-flow2-sidebar` | 0 | 5 passed |
| `npx playwright test -c scripts/__tests__/sim-flow` | 0 | 103 passed (고치기 전 3 failed) |
| `npx playwright test -c scripts/__tests__/sim-flow2-fail-case` | 0 | 12 passed |
| `npx playwright test -c scripts/__tests__/sim-flow2-proposal-reset` | 0 | 1 passed |

- 미검증(CI 에 맡김): 나머지 sim-flow2-* (library · merge · merge-send · outbox · parts · promote · proposal · reply · fail-material)
- e2e 는 모두 own-stack(새 DB · 빈 채널)으로 돌렸습니다. 실제 채널과 상시 서버 8094/8095 에는 쓰지 않았습니다.

## 스샷
relay `m3/M3-1217-B-screenshots/`: `impl-open-1440.png` · `impl-closed-1440.png` · `impl-open-1024.png` · `impl-closed-1024.png`

## 선택지 · 채택 · 이유
- testid 겹침: (A) 기존 시험이 모달 안만 찾도록 좁히기 (B) 사이드바 줄에 다른 testid 주기 → **B**. 기존 sim-flow* 시험을 고치지 않아도 되고, 모달 testid 의 뜻이 그대로 남습니다.
- 배율 다시 맞추기: (A) flow.js 에서 칸을 그린 뒤 resize 보내기 (B) sidebar.js 에서 `.frames` 를 ResizeObserver 로 지켜보기 → **B**. flow.js 는 이 일감이 손대는 파일이 아닙니다.
- 안내 칸 없애기 · 밀어내기 · 애니메이션 제거 선택은 PR 본문에 적었습니다.

## 넘기는 것
- 일감 C: 타임라인 머리줄의 "보낸 말풍선" · "경로 목록" 단추 빼기(`renderer.js`) · sidebar e2e 에 "머리줄에 `path-list-open` 없음" 어설션 추가
- 일감 B: 최상위 `bubblePopover` 빈 슬롯 채우기 · flow.js 의 빈 상태 안내 분기 실제 삭제(지금은 CSS 로 숨김)

## 이연 순증감
새로 미룬 것 0(위 B · C 넘김은 계획서에 이미 잡힌 일감) − 끝낸 미룬 것 1(M3-1217-B 의 시험 · PR 미완) = **−1**

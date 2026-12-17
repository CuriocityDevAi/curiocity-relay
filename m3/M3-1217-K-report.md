M3-1217-K · 착지 · relay PR #326 · 경로 목록 따로 올라감 표시 빈틈 3 + 바닥값
- 친 값 안에 " · " 가 있어도 차이 글이 끝까지 나오고(`3단계에 친 값: x · y`), 빈 값은 "(빈 값)" 으로 보인다. 빈 값 하나뿐인 줄에도 따로 올라감 표시가 나온다.
- 원래 정답지를 지운 뒤에도 따로 올라간 줄이 오류 없이 보이는 것을 단위 시험과 화면 시험(e2e)으로 고정했다.
- 돈 시험 바닥값을 335에서 341로 올렸다. PR CI 3/3 초록이고 main 과 충돌이 없다. 머지는 하지 않았다.

## 바뀐 것
- `sim/core/store/library.mjs` 의 apartOf 만 고쳤다. 차이는 promote.mjs 가 쓰는 이름표(손님 · 지역 · 통화 · 계산대 · 로그인 · 데이터 · 시작 조건 · N단계에 친 값 · N단계에서 고른 손님)로만 시작한다. 이름표로 시작하지 않는 조각은 앞 차이의 값에 " · " 로 이어 붙는다. 빈 값은 `(빈 값)` 으로 바꾼다.
- `sim/core/store/__tests__/library-apart.test.mjs` 에 시험 4개를 더했다: nit 1, nit 2, 이름표가 promote.mjs 와 같은지, nit 3(원래 것을 지운 뒤).
- `scripts/__tests__/sim-flow2-library-apart/library-apart.e2e.spec.mjs` 에 시험 1개를 더했다. 값 속 " · " 와 빈 값이 보이는지, 화면에서 원래 정답지를 지우고 새로고침해도 두 줄이 남는지, 페이지 오류가 0인지 본다. 새 줄이 늘어서 기존 찾기 시험의 찾는 글을 `같은 순서 정답지 1개` 로 좁혔다.
- `.github/workflows/sim-unit-floor.txt`: 335 → 341
- `sim/core/shell/library.js` 는 고칠 필요가 없어 건드리지 않았다. #325 의 파일 · promote.mjs · 상시 설계심 8094/8095 도 건드리지 않았다.

## 선택지 · 채택 · 이유
- A) `<무엇>: ` 꼴 조각은 모두 새 차이로 본다. B) promote.mjs 의 이름표로 시작할 때만 새 차이로 본다.
- B 를 골랐다. A 는 값 안에 `y: z` 가 있으면 또 잘린다.
- B 는 promote.mjs 와 이름표가 어긋나면 표시가 빠진다. 그래서 promote.mjs 글에서 이름표를 뽑아 서로 같은지 보는 단위 시험을 넣었다.

## 실측 (워크트리 ~/projects/curiocity-relay-wts/M3-1217-K · 커밋 e4b5d8a53)
| 명령 | 종료 | 합계 | 로그 |
|---|---|---|---|
| node --test sim/core/store/__tests__/library-apart.test.mjs | 0 | 6 pass | u-apart.log |
| npx playwright test -c scripts/__tests__/sim-flow2-library-apart (1회차) | 0 | 5 passed | apart-1.log |
| 같은 명령 (2회차) | 0 | 5 passed | apart-2.log |
| npx playwright test -c scripts/__tests__/sim-flow2-library | 0 | 18 passed | sim-flow2-library.log |
| npx playwright test -c scripts/__tests__/sim-flow2-sidebar | 0 | 8 passed | sim-flow2-sidebar.log |
| node --test scripts/__tests__/sim-flow2-promote/promote.test.mjs | 0 | 25 pass | u-promote.log |
| cd sim && npm run test:unit (바닥값 올리기 전) | 0 | 돈 시험 341 · 바닥 335 (경고) | unit-1.log |
| cd sim && npm run test:unit (바닥값 올린 뒤) | 0 | 돈 시험 341 · 바닥 341 · 문제 0 | unit-2.log |
| bash scripts/sim-charter-check.sh --mode report | 0 | 36 (main 과 같음) | charter.log |
| 망가뜨리기: library.mjs 의 이어 붙이기 줄 삭제 (scratch · 커밋 안 함 · 되돌림 확인) | 단위 1 · e2e 1 | 단위 2 fail · e2e 1 failed (새 시험) | break-unit.log · break.log |
| gh pr checks 326 --watch | 0 | charter · dup-gate · sim-unit 3/3 pass | checks.log |
| git merge-tree --write-tree origin/main HEAD | 0 | 충돌 없음 | - |

- 로그 · 사진 폴더: /Users/kyu.lee/.hub-runner/reports/m3/M3-1217-K/ (apart-4-dot-empty.png · apart-5-base-deleted.png 등)
- 미검증: Kyu 실기. 설계심을 다시 띄운 뒤 경로 목록 → 정답지 탭에서 따로 올라간 줄의 차이 글을 보는 것이다. 실기 안내는 오케가 묶어서 한다.
- 참고: 워크트리에는 node_modules 가 없어서 M3-1212-J 의 node_modules 를 심볼릭 링크로 걸었다. 커밋에는 넣지 않았다.

## 이연 순증감
- 새로 미룸 0 − 끝낸 미룬 것 4 (M1-1217-Q nit 1 · 2 · 3, M0-1217-N 바닥값 올리기) = **−4**

M2-1219-R · relay #373 CHANGES · blocker 1 nit 2 · 범용 5항 통과 1/해당 없음 4 (빠짐 0) · 본 head 300d976bd245ae89892024e78bfd00d7b7037bda

**쉬운 말 결론**
1. 정말 되나: 된다. 화면마다 커밋을 정해 걸을 수 있고, 일부러 깨뜨린 커밋은 빨강, 정상 커밋은 초록이 나왔다. 견본 자동 실행도 실제로 길을 걸었다. 다른 리포에서 불러 보지는 않았다.
2. 전과 똑같은가: 지금 쓰는 POS · 손님 화면 재생은 그대로 초록이다. 다만 "연달아 구우면 빈 앱이 나오는지" 보는 기존 시험 하나가 이 PR 때문에 깨졌다.
3. 머지해도 되나: 아직 안 된다. 그 시험을 되살리는 작은 수정 뒤에 머지하면 된다.

- 리뷰 주소(확인함): https://github.com/CuriocityDevAi/curiocity-relay/pull/373#pullrequestreview-6427024813 (COMMENT · 첫 줄 `판정: CHANGES`)
- Kyu 확인 항목: 화면 변화 없음.
- U8(Todoboss 시범): blocker 1 을 고쳐 머지한 뒤 시작 가능. nit 은 막지 않는다.

## blocker 1 — 기존 시험이 깨짐
- `sim/core/replay/stack.mjs:47` 의 `pinShas` 가 `replay` 선언까지 요구하게 됐는데, `scripts/__tests__/sim-replay/build-twice.e2e.mjs:26` 은 그것 없이 부른다.
- 이 head: 통과 0 · 실패 2. PR 바탕 `7def1aacc`: pos · cd 둘 다 통과. CI 에서 안 도는 시험이라 초록에 안 보인다.
- 제안: `pinShas` 는 `build_sources` 만 보고 `replay` 확인은 `run.mjs` 의 `main` 으로 옮긴다.

## nit
1. 워크플로 `shas` 를 여러 줄로 적으면 첫 줄만 읽고 나머지 레인은 조용히 기본 가지로 걷는다(bash 로 확인).
2. 커밋을 못 받으면 `allow_not_run: true` 여도 잡이 빨강이고 출력이 빈다. README 설명과 다르다(코드로만 확인).

## 실측
| 명령 | 종료 | 결과 |
|---|---|---|
| `sim-replay.sh --app toy-replay` (`--sha` 없음) | 0 | 초록 1 |
| `… --sha ca=<정상>` | 0 | 초록 1 |
| `… --sha ca=<깨뜨린 커밋> --sha la=<정상>` | 1 | 1단계 · 기대 on · 본 값 off |
| `… --sha zz=…` · 없는 커밋 · `ca=main` · 같은 레인 두 번 · `--app sample-toy` | 모두 2 | 까닭을 한 줄로 말함 |
| `sim-replay.sh` (meros-pos-cd · `--sha` 없음 · 실채널 읽기만) | 0 | 초록 2 · 빨강 0 · 91초 |
| `node --test …/build-twice.e2e.mjs` 이 head / 바탕 | 실패 / 0 | 0/2 통과 · 2/2 통과 |
| `npm run test:unit` (sim) | — | 649개 · 문제 0 |
| scripts 의 sim 시험 | 1, 다시 0 | 533개 중 516 통과. 실패 17개는 내 워크트리에 Playwright 가 없어서였고(바탕도 같음), 연결 뒤 17/17 통과 |
| `sim-charter-check.sh --mode report` 이 head / 바탕 | 0 / — | 36 / 36 |
| `sim-e2e-guard-check.mjs` | — | 5/5 |
| `git merge-tree` (로컬 origin/main 과) | 0 | 충돌 없음 |

- 견본 CI 실행 50551390430: 길 1개를 7초 걸음 · 출력 `green` / `0` 이 부른 쪽까지 옴.
- 권한: `contents: read` 하나 · 비밀 값 0 · 토큰은 커밋 받는 단계에만 있다.
- 지금 재생 체크: storeport 에는 재생 워크플로가 없다(origin/main 의 `.github` · `scripts` 검색). 실제로 쓰는 곳은 fork 의 `sim-replay.yml` 이고, 거기서 쓰는 옵션과 종료 코드 뜻은 그대로다(코드로 확인).
- CI: sim-unit · charter · dup-gate · toy/replay · result 초록 · sim-e2e 건너뜀.

## 범용 5항
1 intake · 2 화면 레인 수 · 3 whereOf · 4 단계 사진 = 해당 없음(이 PR 이 그 코드를 안 건드림). 5 앱 이름 = 통과(합계 36, 바탕과 같음).

## 미검증
- 다른 리포 · 비공개 리포에서 부르기.
- fork 의 재생 워크플로를 이 PR 코드로 실제 실행.
- `paths` · `allow_not_run` · `relay_ref` 입력을 워크플로로 넣어 본 실행.

이연 순증감: 0 (새로 미룬 것 0 − 끝낸 미룬 것 0)

실채널 · 상시 서버 · Air 설치본에 쓰지 않음. 코드 수정 · 커밋 · push 없음. 리뷰용 워크트리는 지움.

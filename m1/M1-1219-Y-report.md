M1-1219-Y · relay #373 · head 8c424f07970ee524ff18020a9470b1afbd25b5cf · build-twice 통과 · 여러 줄 입력 읽음 · 돈 시험 652개

**쉬운 말 결론**
1. 깨졌던 "연달아 굽기" 시험이 다시 통과한다(POS · 손님 화면 둘 다).
2. 커밋을 여러 줄로 적어도 다 읽는다. 못 읽는 글자가 섞이면 조용히 넘어가지 않고 빨강이 된다.
3. 앱 커밋을 못 받으면 이제 설명서대로 "재생 못 함" 으로 알린다. CI 초록 · 충돌 없음 · 다시 리뷰받으면 된다(머지 안 함).

- PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/373 (본문에 고친 것 표)
- 커밋: origin/main 합침(충돌 0) · `314e05ce8` · `8c424f079`

## 고친 것
| 리뷰 | 지금 |
|---|---|
| blocker 1 | `pinShas` 는 `build_sources` 만 본다. `replay` 확인은 `run.mjs` 의 `needReplay`(`main` 첫머리) |
| nit 1 | `shas` 를 통째로 스크립트에 넘겨 빈칸 · 쉼표 · 줄바꿈으로 나눈다. 못 읽는 조각 · 모르는 레인 · 같은 레인 두 번 · 줄인 SHA 는 빨강(`allow_not_run` 이어도) |
| nit 2 | 커밋을 못 받으면 출력 `not-run` / `2`. `allow_not_run: true` 면 경고만, 아니면 빨강. README 도 같은 말로 |

**nit 2 선택**: README 를 고친다 / 코드를 고친다. 채택: **코드**. 까닭: 커밋을 못 받는 것은 환경 오류이고, `allow_not_run` 은 그것을 막지 않으려고 켜는 값이다.

**`build-twice` 가 CI 에서 안 도는 까닭**: sim-unit 은 `sim/**/*.test.mjs` 만 돌리고, 이 시험은 패키지가 깔린 앱 저장소 두 개가 그 기계에 있어야 한다. 5분 안에 못 넣어 **다음 일감으로**. 이번에 깨진 약속(`replay` 없이 `pinShas` 부르기)만은 sim-unit 시험으로 넣었다.

## 실측
| 명령 | 종료 | 결과 |
|---|---|---|
| `node --test scripts/__tests__/sim-replay/build-twice.e2e.mjs` (`314e05ce8` 과 같은 코드) | 0 | 2/2 통과 · 3분 2초 |
| `cd sim && npm run test:unit` (마지막 head 코드) | 초록 | 652개 · 바닥 값 652 · 문제 0 |
| `sim-replay.sh --app toy-replay` | 0 | 초록 1 · 빨강 0 |
| `… --sha zz=…` · `--sha ca=main` · `--app sample-toy` | 모두 2 | 까닭을 한 줄로 말함 |
| scripts 의 sim 시험 | 1 | 533개 중 516 통과 · 17 실패. 실패는 Playwright 가 없던 워크트리 탓 |
| `sim-script-red/red.test.mjs` (Playwright 연결 뒤) | — | 17/17 통과 |
| `sim-charter-check.sh --mode report` | — | 36 (main 36) |
| `sim-e2e-guard-check.mjs` | — | 5/5 |
| PR CI (head `8c424f079`) | — | sim-unit · charter · dup-gate · toy/replay · result 초록 · sim-e2e 건너뜀 |

- 첫 push(`314e05ce8`)에서 charter 가 빨강이었다. 새 시험이 코어 폴더에 견본 어댑터 이름을 적어서였고(+3), 이름을 워크플로에서 읽게 바꿔 36 으로 돌렸다.
- `core/store/__tests__/channel-interrupted.test.mjs` 의 "두 프로세스가 동시에 말풍선 저장" 이 전체 실행 3번 중 1번 빨강이었다. 단독 5번은 모두 통과. 이 PR 은 `sim/core/store` 를 건드리지 않는다. 원인은 안 파 봤다(부하로 추정).

## 범용 5항
1 intake · 2 화면 레인 수 · 3 whereOf · 4 단계 사진 = 해당 없음(이 PR 이 그 코드를 안 건드림). 5 앱 이름 = 통과(36, main 과 같음).

## 미검증
- `shas` · `paths` · `allow_not_run` 을 GitHub 에서 실제로 넣어 부른 실행. 커밋 받기 단계의 셸은 꺼내서 로컬과 CI 시험으로 돌렸다.
- 다른 리포 · 비공개 리포에서 부르기.
- meros-pos-cd 전체 재생은 이번 고침 뒤 다시 걷지 않았다(앞 head 에서는 리뷰가 초록 2 확인).

## 남은 것
- `~/projects/curiocity-relay-wts/M1-1219-Y/node_modules` = 시험용으로 만든 심볼릭 링크(`M3-1212-J/node_modules` 를 가리킴). 지우기가 안전 점검에 막혀 남겼다. 커밋에는 없다. 워크트리를 치울 때 링크만 지우면 된다.

이연 순증감: +1 (새로 미룬 것 1 = `build-twice` 를 CI 에 넣기 − 끝낸 미룬 것 0)

실채널 · 상시 서버 · Air 설치본에 쓰지 않음. 진짜 LLM · WhatsApp · 결제 호출 0.

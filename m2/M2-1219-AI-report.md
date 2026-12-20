M2-1219-AI · relay #377 APPROVE · blocker 0 nit 4 · 범용 5항 통과 3/해당 없음 2 (빠짐 0) · 본 head 5d80f1cd45f3373bc762b1a589d507fd0fbbeb26

## 쉬운 말 결론

1. **정말 범용이다.** 견본 앱(전구)에 설정만 더했더니 같은 앞단이 그대로 돌았다. Wing 폴더에는 설정 파일만 남았다.
2. **전과 같고 안전하다.** MEROS 폴더는 0줄 바뀌었고 MEROS 시험은 초록이다. 헌장 합계도 36 그대로다.
3. **머지해도 된다.** 다만 #378 이 뒤따라 들어가며 세 곳을 고쳐야 Wing 이 실제로 뜬다.

Kyu 확인 항목: 화면 변화 없음(아직 안 붙음).

## 판정 자리

https://github.com/CuriocityDevAi/curiocity-relay/pull/377#pullrequestreview-6429006049 — `curiocity-relay/pull/377` 맞음 · 같은 계정이라 COMMENT · 첫 줄 `판정: APPROVE`.

## #378(`df8a5b53b`)과의 약속

| 무엇 | #377 | #378 | 맞나 |
| --- | --- | --- | --- |
| 앞단 · commerce · Wing 포트 | 8385 · 8386 · 8387 | 같음 | 맞음 |
| 은행 · 임시 DB 포트 | 은행 8389 | DB 8388 | 안 겹침 |
| 준비 줄 | `READY ${port}` | `READY 8386 <sha7>` | 맞음 |
| 길 | `/id` · `/sim-pay` | `/id` 로 확인 | 맞음 |
| 환경 값 · 시작 기록 | `wing-p${port}.json` | `wing-p8386.json` · Wing 이 아는 바깥 주소는 8385 | 맞음 |
| commerce 시작 단계 | `boot.sh` 를 부름 | `boot.sh` 없음 · `recipe: boot.json` | **어긋남** |

**고칠 쪽 = 뒤에 머지되는 PR. #377 먼저, #378 을 뒤에 넣기를 권한다.** #378 에서 고칠 것:

1. `sim/apps/wing/manifest.json`: commerce 단계의 `cmd` → `"recipe": "boot.json"`
2. `sim/apps/wing/manifest.yaml`: 충돌하면 #378 것을 쓴다
3. `sim/core/front/__tests__/adapters.test.mjs`: `steps[0].cmd` → `steps[0].recipe ?? steps[0].cmd`
4. 바닥 값 파일(충돌): 692

임시 폴더에서 이렇게 합치니 단위 시험 692개 초록 · 헌장 36 · 스키마 초록이었다. #379(은행)는 본문만 읽었다. 세 PR 이 다 들어간 뒤 은행 단계를 앞단 단계 앞에 넣어야 하고, 없으면 은행 칸이 502 다.

## nit (머지를 막지 않음)

1. #377 만 들어간 동안에는 없는 `boot.sh` 를 가리켜 Wing 을 띄울 수 없다. 위 1번으로 풀린다.
2. 앞단은 WebSocket 을 넘기지 않는다. 3초 동안 답 없이 매달렸다. 실시간 화면을 가진 앱을 붙이기 전에 고쳐야 한다.
3. `adapters.test.mjs` 는 `x-robots-tag` 가 글자까지 `noindex, nofollow` 여야 통과한다. `noindex` 만 적은 앱은 빨강이 된다.
4. `upstream` · `routes[].to` 는 스키마에서 `http://` 아무 주소나 받는다. Wing 설정은 모두 이 컴퓨터 안이지만, 스키마에서 좁히면 설정 실수로도 바깥에 못 나간다.

## 친 명령

| 명령 | 결과 |
| --- | --- |
| `bash scripts/sim-charter-check.sh --mode report` | 종료 0 · 합계 36 (A4 0 · A5 36 · B2 0) · main `61785f90a` 도 36 |
| `bash scripts/sim-schema-check.sh --mode enforce` | B2 위반 0 |
| `cd sim && npm run test:unit` | 종료 0 · 682개 · 문제 0 |
| `node --test sim/core/front/__tests__/*.test.mjs` | 종료 0 · 22개 통과 (Wing 설정 + 가짜 서버로 네 가지 포함) |
| 견본 앱 시험(임시 스크립트 · 빈 포트) | 종료 0 · 스키마 오류 0 · 레인 2개의 다리와 머리줄 · JS 와 CSS 주소 바꾸기 · 길 넘기기 · POST · SSE 됨 · JSON 은 그대로 |
| MEROS 모델 시험 (`vitest` · 파일 5개) | 39개 통과 · 실패 0 |
| `node --test` 재생 · 굽기 · 동작표 시험 3개 파일 | 종료 0 · 24개 통과 |
| `node --test sim/core/replay/__tests__/boot-manifest.test.mjs` | 종료 0 · 8개 통과 |
| `node --test` `dup-gate` 시험 2개 파일 | 종료 0 · 51개 통과 |
| `node docs/plans/sim-contract-v3/check.mjs` | 종료 1 · 실패 줄 2 · main 도 똑같이 2 (이 PR 탓 아님) |
| 합친 폴더: `node sim/core/boot/run.mjs --recipe sim/apps/wing/boot.json --port 8386 --check-only` | 종료 0 · 띄울 수 있음 |
| CI | `charter` · `dup-gate` · `sim-unit` · `toy / replay` · `result` 초록 · `sim-e2e` 건너뜀 |

MEROS 모델 시험 중 `impact` · `proposal` 은 처음에 시간 제한에 걸렸고, 한 번은 내가 준 옵션이 틀려 돌지 않았다. 나눠서 다시 돌려 모두 통과했다. 리뷰 본문에는 이 둘이 "돌리는 중" 으로 적혀 있다.

상시 서버 · 실채널 · 러너 폴더 파일 · Air 설치본은 건드리지 않았다. 진짜 결제 · WhatsApp · LLM 호출 0. PR 가지에 push 하지 않았다.

## 미검증

- 진짜 Wing 으로 걷기: 이번에는 가짜 서버로만 봤다.
- 합친 뒤 Wing 을 처음부터 끝까지 띄우기: 띄울 수 있는지만 확인했다.
- MEROS 브라우저 e2e(CI 에서 건너뜀) · Safari · Tailscale https 주소.

## 범용 5항

1. intake `app`: 해당 없음(쓰는 코드 없음)
2. 레인 수: 통과(설정의 모든 레인을 돈다 · 레인 3개 견본)
3. `whereOf` 레인 3개: 통과(안 고침 · 단위 시험 초록)
4. 단계 사진: 해당 없음(새 함수 없음)
5. 앱 이름: 통과(A4 0 · 합계 안 늘었음)

이연 순증감: **+4** (새로 미룬 것 4 = nit 4개 · 끝낸 미룬 것 0)

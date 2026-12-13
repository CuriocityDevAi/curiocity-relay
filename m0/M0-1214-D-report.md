M0-1214-D · relay #298 · sim 단위 시험 193개가 CI 에서 돎 · 0.3분(약 20초)

## 쉬운 말 결론
1. 이제 PR 을 올리면 설계심 단위 시험 193개가 자동으로 돕니다. 일부러 하나를 깨뜨리니 빨강이 됐고, 되돌리니 초록입니다.
2. 시험 하나가 고장과 상관없이 가끔 빨강이 됩니다(100번 중 32번). 고치지 않고 "알려진 빨강" 목록에 적어, 이것만 나오면 통과하고 경고를 남깁니다.
3. 빨강이어도 머지 단추는 안 막힙니다. relay main 에 보호 규칙이 없어서, 머지하는 쪽이 `sim-unit` 초록을 보고 눌러야 합니다.

PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/298 (head `85a6f5505` · charter · dup-gate · sim-unit 모두 초록 · 머지 안 함)

## 지금까지 CI 가 돌리던 것 · 안 돌리던 것
| 체크 | 하는 일 | 자리 | `sim/` 단위 시험 |
|---|---|---|---|
| `charter` | 헌장 위반 수가 main 보다 늘면 실패 | `.github/workflows/sim-charter.yml:25-135` (실행 35 · 46줄) | 안 돌림 |
| `dup-gate` | 앱 등록 중복 차단 + 시험 파일 1개 | `.github/workflows/sim-charter.yml:138-154` (154줄 = `scripts/__tests__/test-sim-schema-dup.mjs`) | 안 돌림 |
| `build-index` | index.json 만들기 (main push · 예약) | `.github/workflows/build-index.yml:46-65` | 안 돌림 |
| **`sim-unit` (새것)** | `sim/**/*.test.mjs` 25파일 · 193개 | `.github/workflows/sim-unit.yml` · `sim/package.json` `test:unit` | **전부** |

`charter` · `dup-gate` 는 바탕이 main 인 PR 에서만 돈다(`sim-charter.yml:10`). `sim-unit` 은 바탕이 어디든 돈다.

## 이번에 뺀 것
| 무엇 | 수 | 까닭 |
|---|---|---|
| `sim/**/*.spec.mjs · .spec.ts` | 24파일 | 브라우저(Playwright) · 화면 시험 |
| `sim/apps/meros-pos-cd/m1-1130-y-bridge-test.mjs` | 1파일 | 브라우저 · 개인 맥 경로가 박혀 있음 |
| `sim/**/*.test.js` 중 vitest 용 | 10파일 | npm 설치(vitest)가 필요. 이번 대상(`*.test.mjs`)이 아님 |
| `sim/core/server/__tests__/core.test.js` | 1파일 (6개) | 설치 없이 돌고 로컬 초록. 이름이 `.test.js` 라 대상 밖 |
| `.../_archive/P-1130-1718/.../phone-timeouts.test.js` | 1파일 | 보관된 옛 제안. 가리키는 파일이 없어 로컬에서도 못 돈다 |
| `scripts/` 아래 시험 | 전부 | `sim/` 밖 (`dup-gate` 의 1개만 CI 에서 돈다) |

## 알려진 빨강 (고치지 않음 · 1개)
| 시험 | 까닭 |
|---|---|
| `sim/core/build/__tests__/serve-bad-url.test.mjs:83` "처리 중 못 잡은 오류 → 그 요청만 500" | 흔들림. ubuntu 100번 중 **32번** 빨강, 로컬 맥 2번은 초록. 빨강일 때 서버 로그가 빈 글이었다. 500 응답 직후 로그를 바로 읽어서, 로그가 늦게 오면 실패하는 것으로 본다(코드를 읽은 추정) |

목록 = `.github/workflows/sim-unit-known-red.txt`. 100번 동안 나머지 192개는 한 번도 빨강이 아니었다.
이 시험은 목록에 있는 동안 정말 고장 나도 체크가 막지 않고 노란 경고만 남긴다.

## CI 에서 실제로 돈 것
| 무엇 | 결과 | 시간 | 주소 |
|---|---|---|---|
| 최종 커밋 `85a6f5505` 1회차 | 초록 · 193/193 | 14초 | https://github.com/CuriocityDevAi/curiocity-relay/actions/runs/49151688774/attempts/1 |
| 같은 커밋 2회차 (알려진 빨강이 나온 판) | 초록 + 경고 · 192/193 | 20초 | https://github.com/CuriocityDevAi/curiocity-relay/actions/runs/49151688774/attempts/2 |
| 일부러 시험 1개 깨뜨림 (목록이 있는 최종 모양) | **빨강** · 목록 밖 1개 | 13초 | https://github.com/CuriocityDevAi/curiocity-relay/actions/runs/49151638510 |
| 일부러 깨뜨림 (목록 넣기 전) | **빨강** · 192/193 | 16초 | https://github.com/CuriocityDevAi/curiocity-relay/actions/runs/49151018902 |
| 흔들림이 처음 드러난 판 (설명 줄만 고친 커밋) | 빨강 · 192/193 | 20초 | https://github.com/CuriocityDevAi/curiocity-relay/actions/runs/49151211583 |
| 100번 돌려 세기 | 초록 68 · 빨강 32 | - | https://github.com/CuriocityDevAi/curiocity-relay/actions/runs/49151340444 |

깨뜨린 시험과 임시 줄은 모두 되돌렸다. main 과의 차이는 새 파일 3개뿐이다. 3분을 넘지 않아 나눠 돌리기 제안은 없다.

## 선택지
- 흔들리는 시험: A 목록에 적기 / B 빨강이면 다시 돌리기 / C 시험 고치기 → **A**. 지시서 4번 방식이고, B 는 다른 흔들림까지 가리며, C 는 범위 밖이다.
- main push 가 잦을 때: A 도는 것을 취소 / B 도는 것은 끝까지, 기다리는 것만 최신으로 → **B**. A 면 끝까지 도는 판이 없어질 수 있다. 대신 몰릴 때 중간 push 는 건너뛰고 최신 것이 돈다.
- Node: CI 의 20 · 22 / 로컬 맥의 26 → **26**. 손으로 돌린 결과와 맞추려고.

## 돌린 명령
| 명령 | 종료 코드 | 합계 |
|---|---|---|
| `cd sim && npm run test:unit` (로컬 맥 · Node 26) | 0 | 193 통과 · 0 실패 · 24초 |
| 목록 판정 6가지를 로그로 확인 (알려진 것만 · 다른 시험 · 합계 안 맞음 · 중단 · 로그 깨짐 · 초록) | 0 · 1 · 1 · 1 · 1 · 0 | 전부 예상대로 |

판정 6가지는 손으로 돌렸고 시험 파일로 남기지 않았다(건드릴 파일 범위 밖).

## 머지 뒤에 알 것
- #291 · #297 처럼 이미 열린 PR 에는 이 체크가 저절로 붙지 않는다. #298 이 머지된 뒤 그 PR 에 새 커밋이 올라가야 돈다.
- 흔들리는 시험을 고치는 사람은 같은 PR 에서 목록의 줄을 지운다.

## 미검증
- main push 에서 도는 것 (머지 뒤에야 볼 수 있음).
- #291 · #297 이 이 체크에서 초록인지.
- vitest 시험 10파일이 지금 초록인지 (설치하지 않아 안 돌렸다).

## 이연 순증감
+1 (새로 미룬 것 2: 흔들리는 시험 고치기 · `.test.js` 를 CI 에 넣기 − 끝낸 것 1: 설계심 단위 시험을 CI 에 넣기)

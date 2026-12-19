M1-1219-U · storeport #627 APPROVE · blocker 0 nit 4 · 범용 5항 통과 0/해당 없음 5 (빠짐 0) · 본 head c5bd14d63e22c4388af0b037556e2cfbfc978567

## 쉬운 말 결론
1. **정말 되나**: 된다. 고침이 올라와 있고, 지난번 구멍(문지기가 지키는 주소 범위를 좁혀도 초록)이 막혔다. 직접 좁혀 보니 시험이 빨강이 됐다.
2. **전과 똑같은가/안전한가**: 안전하다. 첫 판정 뒤 바뀐 것은 시험과 CI 설정 한 줄, main 합치기뿐이다. 가게는 그대로 닫혀 있다.
3. **머지해도 되나**: 코드는 된다. 하지만 **지금 바로는 못 한다.** main 과 세 파일이 충돌하고, 무거운 CI 두 개가 아직 대기 중이다.

Kyu 확인 항목: 화면 변화 없음.

## 머지 전에 할 것
1. **충돌 풀기(작업 허브)**: `apps/wing/README.md` · `messages/en.json` · `messages/id.json`. #634 와 같은 자리에 글을 더해서 생겼다. 양쪽을 다 남기면 된다. 버릴 사본에서 그렇게 합쳐 시험 24개 통과 · typecheck 0 을 확인했다. 이렇게만 풀면 재리뷰는 필요 없다.
2. **CI 확인(머지하는 쪽)**: 충돌을 푼 새 head 에서 `wing` · `heavy-mac-pos` · `heavy-mac-cd` 초록. `wing` 은 필수 체크가 아니라서 직접 봐야 한다.

리뷰 주소: https://github.com/CuriocityDevAi/storeport/pull/627#pullrequestreview-6426580702
(올리기 직전 리포 · 번호 · head 를 기계로 대조 · 올린 뒤 주소가 `storeport/pull/627` 인 것 확인 · COMMENT 리뷰 · 첫 줄 `판정: APPROVE`)

## [REQ] 항목별
| # | 결과 |
|---|---|
| 1 고침이 올라왔나 | 올라옴. `a2ebd84` 뒤 커밋 2개: `0816c03`(main 합치기) · `c5bd14d`(고침) |
| 2 blocker | 풀림 |
| 2 nit 1 없는 상품이 500 | 남음 |
| 2 nit 2 필터에 `ci.yml` 없음 | 고침 |
| 2 nit 3 `wing` 이 필수 체크 아님 | 남음(관리자 일 · 규칙 조회로 확인) |
| 2 nit 4 담기 실패 안내 없음 | 남음 |
| 3 CI 에서 실제로 돌았나 | 돌았다. 실행 50531636573 의 `wing` 잡 로그: 18 통과 · 실패 0 · typecheck 돎 |
| 진짜 결제 · 메시지 · LLM | 내 시험에서 0 |
| 비밀값 | 바뀐 줄을 패턴으로 검색 · 없음 |
| 기존 시험 | wing 은 초록. POS 등 다른 앱은 `heavy-mac-*` 가 대기 중이라 미검증 |

새 nit: 새 시험이 Next 의 `unstable_doesMiddlewareMatch` 를 써서 Next 를 올릴 때 깨질 수 있다(작업자도 적음).

## 일부러 바꿔 본 것 (CI 와 같은 시험 · push 안 함 · 모두 되돌림)
| 바꾼 것 | 종료 코드 |
|---|---|
| `matcher` 를 `["/"]` 로 | 1 |
| `/id/store` 만 뺌 | 1 |
| `/id/products` 만 뺌 | 1 |
| 점 있는 주소를 뺌 | 1 |
| 헤더 조건을 붙임 | 1 |
| `config` 를 지움 | 1 |
| 미들웨어가 문지기를 안 부름 | 1 |
| `isOpen` 이 늘 참 | 1 |
| 그대로 | 0 |

## 돌린 것
| 명령 | 종료 코드 | 결과 |
|---|---|---|
| `pnpm install --frozen-lockfile` | 0 | |
| `pnpm --filter wing test` | 0 | 18 통과 |
| `pnpm --filter wing typecheck` · `npx next lint` | 0 · 0 | |
| `npx next build` | 0 | |
| `npx playwright test`(새 DB · 서버 9369 · 화면 8349/8348) | 0 | 22 통과(390 · 1280) |
| 같은 걷기 시험 하나, `matcher` 를 `["/"]` 로 바꿔 빌드 | 1 | 2 실패(기대한 빨강) |
| main 과 합친 사본에서 `test` · `typecheck` | 0 · 0 | 24 통과 |

시험 포트는 8329/8328 을 다른 서버가 쓰고 있어, 버릴 사본의 포트 숫자만 바꿔 돌렸다.

## 미검증
`heavy-mac-pos` · `heavy-mac-cd` 결과(대기 중) · POS 등 다른 앱 시험 · 합친 상태의 걷기 시험 · Railway 배포.

## 정리
내 워크트리 · DB `storeport_m1_1219u` · 시험 서버는 지움. 코드 수정 · 커밋 · push 없음.

이연 순증감: **-1** (새로 미룬 것 0 − 끝낸 것 1 = 지난 nit 2)

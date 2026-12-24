M2-1219-DY · storeport #771 APPROVE · blocker 0 nit 1 · 본 head fd116a7384e0607804aa76f9972c2566fe5daf81

## 쉬운 말 결론
1. 정말 된다. 겹치는 번호를 일부러 넣으면 옛 시험은 빨강, 고친 시험은 초록이다.
2. 안전하다. 진짜로 새게 만들면 고친 시험 3곳이 모두 빨강이 된다. 바뀐 것은 시험 파일 4개뿐이고 제품 코드는 그대로다.
3. 머지해도 된다. 이 head 의 CI 도 초록이다.

- Kyu 확인 항목: 상담봇 — 화면이나 답이 바뀌는 것은 없어 따로 볼 것은 없다.

## 리뷰 주소
https://github.com/CuriocityDevAi/storeport/pull/771#pullrequestreview-6501575975
- `CuriocityDevAi/storeport` #771 인지 올리기 전과 뒤에 확인했다. 같은 계정이라 승인 단추가 막혀(rc=1) COMMENT 리뷰로 올렸고, 본문 첫 줄은 `판정: APPROVE` 다.
- 일감에는 가지가 `M1-1219-DP` 로 적혀 있지만 실제 가지는 `M1-1219-DL` 이다. head sha 는 일감과 같다.

## 확인한 것
| 확인 | 결과 |
| --- | --- |
| 고친 시험 파일 3개 그대로 (임시 Postgres 포함) | rc=0 · 184 통과 |
| 임시 DB 모든 표에서 id · 시각을 뺀 뒤 남은 네 자리 이상 숫자 | 연도와 금액 6개뿐 · 무작위 값 없음 |
| id 를 `07220812-3456-…` 로 고정 · 옛 시험(gates · real-ai) | rc=1 · 2 실패 / 160 통과 |
| 같은 id · 고친 시험 | rc=0 · 162 통과 |
| 그 id 바로 뒤에 `0812-3456` 을 붙여 샘 | rc=1 · 2 실패 / 160 통과 (`<id>0812-3456` 로 남아 잡힘) |
| `known-only.ts` 가 AI 가 지어낸 언어를 그대로 저장 | rc=1 · postgres-store 의 그 시험 빨강 |
| `in-gate.ts` 가 번호를 가린 뒤에도 숫자를 남김 | rc=1 · 20 실패 / 142 통과 (고친 gates 시험 포함) |

## nit (안 고쳐도 됨)
- 시각을 빼는 식이 소수 6자리까지 뺀다. 소수 3자리 시각 뒤에 숫자가 바로 붙으면 앞 3자리까지 같이 빠진다. 지금 코드에는 그렇게 붙여 쓰는 곳을 보지 못했다.

## 돌린 것
- 모두 `VITEST_MAX_FORKS=2 VITEST_MIN_FORKS=1`
- `npx vitest run tests/postgres-store.test.ts tests/gates.test.ts tests/real-ai/real-ai.test.ts`
- `npx vitest run tests/postgres-store.test.ts -t "지어낸"`
- `npx vitest run tests/gates.test.ts tests/real-ai/real-ai.test.ts`
- `gh pr checks 771`: 실패 0 (heavy-cloud 2개는 건너뜀, heavy-mac 3개는 통과)
- 로그: `/private/tmp/claude-501/s/256738307370/scratchpad/` 의 `base.log` · `probe.log` · `mut.log` · `collide_new.log` · `collide_old.log` · `glued.log` · `mask.log`

## 안전
- 진짜 AI · 결제 · 메시지 호출 0. 남의 Postgres 와 프로세스는 건드리지 않았다. 공유 메모리 자리는 시험 전과 뒤 모두 23개다.
- 새게 만든 코드는 되돌렸고 commit · push 는 없다. 따로 만든 워크트리는 지웠다.

## 미검증
- brain 전체 시험은 다시 돌리지 않았다(CI 초록으로 갈음).
- 겹치는 id 로 `postgres-store` 옛 시험이 빨개지는 것은 직접 돌리지 않았다(M1-1219-DL 리포트에 있음).

이연 순증감: 0 (새로 미룸 0 / 끝낸 미룬 것 0)

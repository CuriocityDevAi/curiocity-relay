M2-1219-CS · #739 · head d1e6eed1 · main 합침 · CI 대기 중(아직 초록 아님)

**쉬운 말 결론**
1. "옛 주문을 계정에 붙이기"(L5, #739)를 main 과 합쳤고, 이제 부딪히는 곳이 없다.
2. L5 코드는 한 줄도 바뀌지 않았고, 경우 표 시험과 관련 시험을 다시 돌려 모두 통과했다.
3. 남은 것은 GitHub CI 다. 03:52 JST 에 아직 줄을 서 있었다. 초록이 된 뒤 머지하면 된다.

## CI 상태 (2026-12-22 03:52 JST)
- 새 커밋 `d1e6eed1`: `ci` pending · `feature-map-check` queued. 통과한 것도 떨어진 것도 아직 없다.
- 같은 가지의 옛 커밋 `e4dab6d3` 의 `ci` 가 아직 queued 다. 새 `ci` 가 이것 때문에 기다리는 것으로 보이나 확인하지 않았다. 옛 실행은 취소하지 않았다.
- PR 상태: MERGEABLE · BLOCKED

## 한 일
- 가지 `M2-1219-CR` 에 origin/main(`10e1496d`) merge → `d1e6eed1`. force · `--no-verify` · 새 PR 없음.
- 일감의 고정 머리는 "새 가지 M2-1219-CS", [REQ] 는 "가지 M2-1219-CR 에 합치기 · 새 PR 금지"였다. [REQ] 를 따랐다.
- 부딪힌 파일 셋. 모두 main 의 L4 위에 L5 줄을 얹었다.
  - `apps/commerce-core/integration-tests/pos/m1-1219-cr-phone-link.spec.ts`
  - `apps/commerce-core/src/api/middlewares.ts`
  - `docs/feature-map.yaml`
- 확인: main 과 L4 마지막 커밋(`cf5abcf2`)의 차이 0. 합친 뒤 main 과의 차이 = 합치기 전 L5 차이(해시 같음). PR 파일 17개 → 10개.
- PR 본문: 첫 줄 "#738 머지 뒤 머지"와 낡은 "볼 곳" 안내를 지우고, 부딪힌 파일을 적었다.
- `git ls-remote origin M2-1219-CR` = `d1e6eed1193aaba0bef35a0de4d399421caf792a` = 내 HEAD. main 보다 뒤처진 커밋 0.

## 내기 전에
- [x] L5 경우 표 시험 다시: `bash scripts/it.sh m2-1219-cr` → 종료 0 · 8/8

## 시험 (합친 커밋 · 진짜 Postgres · 가짜 발송기)
| 명령 | 종료 | 합계 |
| --- | --- | --- |
| `it.sh m2-1219-cr` (L5) | 0 | 8/8 |
| `it.sh m1-1219-cr` (L4) | 0 | 11/11 |
| `it.sh m1-1219-o-wing` | 0 | 31/31 |
| `it.sh guest-no-earn` | 0 | 13/13 |
| `it.sh link-earn` | 0 | 7/7 |
| `it.sh phone-entry-and-earn-pool` | 0 | 14/14 |
| `it.sh m0-1212-i-refund-recover` | 0 | 30/30 |
| `pnpm run check:pr` | 요약 PASS=5 FAIL=0 | 단위 1231 통과 · 1 건너뜀 |

로그: `/private/tmp/claude-501/s/908758633105/scratchpad/` (`it-*.log` · `checkpr.log` · `push.log`)

## 미검증
- 새 커밋의 CI 결과
- 진짜 WhatsApp 발송 · 운영 서버 · 서버가 여러 대일 때 (원래 PR 과 같음)

## 다음 일감으로
- 없음

이연 순증감: 0 (새로 미룬 것 0 − 끝낸 것 0)

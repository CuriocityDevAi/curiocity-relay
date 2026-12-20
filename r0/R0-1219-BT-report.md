R0-1219-BT · storeport #677 · head 3bc2e6b3 · feature-map 초록 · 제품 코드 바뀐 줄 0

**쉬운 말 결론**
1. 가게 이름 PR 을 막던 작은 검사(feature-map)가 GitHub 에서 초록이 됐다.
2. 새 파일 셋을 "영수증" 기능에 올리고, 스샷 4장은 문서 자리로 옮겼다. 제품 코드는 그대로다.
3. 나머지 CI 는 리포트를 쓸 때 아직 대기 중이었다. 가지는 main 보다 커밋 3개 뒤처져 있다(충돌 없음).

## 한 것
- `docs/feature-map.yaml` 의 `commerce-core.receipt` 에 더함: `src/lib/store-name.ts` · `src/lib/__tests__/store-name.unit.spec.ts` · `src/api/store/brand/**` (앞은 모두 `apps/commerce-core/`)
- 스샷 4장을 `docs/plans/R0-1219-BP/` 로 옮기고 PR 본문 링크를 고침. 이 자리는 있던 규칙 `docs/plans/**` 이 받는다.
- PR 본문에 "더한 것" 칸, 댓글 한 줄: https://github.com/CuriocityDevAi/storeport/pull/677#issuecomment-7889987818
- push 는 한 번.

## 돌린 것
| 명령 | 결과 |
| --- | --- |
| 로컬 `node scripts/feature-map-check.mjs --json --diff <PR 파일>` | exit 0 · 미분류 0 |
| GitHub feature-map-check (head 3bc2e6b3) | pass · 52초 · https://github.com/CuriocityDevAi/storeport/actions/runs/50648214924/job/156283557969 |
| `git diff bf1f1109 HEAD -- apps packages` | 0줄 |
| `pnpm run check:pr` | **exit 1** · PASS 4 · FAIL 1. 빨강은 "origin/main 뒤처짐" 하나. 단위 시험 1197 통과 · 1 건너뜀, lint · typecheck 통과 |
| `git merge-tree HEAD origin/main` | exit 0 · 충돌 없음 |

`check:pr` 로그: `/private/tmp/claude-501/s/257319630993/scratchpad/pr.log` (임시 자리)

## 정한 것
- 선택지: A) main 을 가지에 합쳐 `check:pr` 을 초록으로 · B) 그대로 두고 뒤처짐을 적기
- 채택: B
- 이유: M0-1219-BD 가 보는 중일 수 있고, 이번 일감은 제품 코드를 건드리지 않는 것이다.

## 남은 것 · 미검증
- 새 head 의 `changes-filter` · `markers-and-forbidden` · `route` 는 대기 중이었고 무거운 검사는 아직 안 떴다. 결과 미검증.
- 이전 head 에서 대기 중이던 `heavy-mac-pos` 는 결과를 보지 못했다.
- 머지 전에 main 을 따라잡아야 `check:pr` 이 초록이 된다.

이연 순증감: 0 (새로 미룬 것 0 − 끝낸 미룬 것 0)

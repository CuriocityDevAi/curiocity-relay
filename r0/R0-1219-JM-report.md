R0-1219-JM · storeport #924 · head a2d6dc4f · S6 · 픽업 목록 그대로 · 남은 것 1

**쉬운 말 결론**
1. 직원 주문 목록과 Store check 에서 배달 주문이 `Delivery` 로 보인다. 날이 지났는데 안 보낸 배달은 빨간 표시가 붙고 목록 맨 위에도 모인다.
2. Pickup 화면에 매장마다 배달을 켜고 끄는 칸이 생겼다. 모두 꺼진 채이고 어느 매장도 켜지 않았다.
3. 픽업 주문의 표시와 차례는 전과 같다. 색과 간격은 실제 관리 화면에서 아직 못 봤다.

- PR: https://github.com/CuriocityDevAi/storeport/pull/924 (base `OKE-1226-G-next` · 머지 안 함)
- 원격 확인: `git ls-remote origin R0-1219-JM` = `a2d6dc4f35591503eb02fc97e363d0b0eb51b5e1` = 내 HEAD
- CI: 리포트를 쓸 때 PR 에 걸린 검사가 없었다. **CI 결과는 미검증.**

## 내기 전에
- 픽업 목록의 표시나 차례가 바뀜 → **안 바뀜.** 픽업 줄은 `Pickup` 하나, 답의 칸도 전과 같은 넷(단위 · 화면 시험). 정렬 코드는 건드리지 않았다.
- 스위치가 켜진 채로 나감 → **꺼져 있음.** 설정한 적 없는 매장은 `enabled: false`(진짜 Postgres 시험). 기본값과 마이그레이션은 건드리지 않았다.

## 실측
| 명령 | 결과 |
| --- | --- |
| `pnpm typecheck` | 종료 0 |
| `pnpm lint` | 종료 0 · 오류 0 · 경고 29(다른 파일에 전부터) |
| 관련 단위 시험 | 62 통과 |
| `scripts/it.sh orders-list` · `m1-1219-gd` · `m0-1219-l` | 13 · 5 · 9 통과 (종료 0) |
| 관리 화면 smoke (`Screen 1` · `Store check`) | 12 통과 |
| pre-push 훅 | commerce-core 1443 통과 · 1 skip / admin 166 / contracts 419 / wing 221 |

- 스샷(Air 로컬 · 커밋 안 함): `~/projects/storeport-wts/R0-1219-JM/apps/commerce-core/e2e/screenshots/admin-smoke/r0-1219-jm-*.png`
- `check:pr` 는 일감 지시대로 돌리지 않았다.
- 첫 push 는 05:08 무렵(시작 04:29 · 약 39분)이라 **30분 상한을 넘겼다.** 04:49 의 첫 시도가 내가 안 건드린 `careagent-admin` 시험의 시간 초과로 막혔다. 훅은 건너뛰지 않았다. 내 worktree 의 Vite 캐시를 채운 뒤 훅을 통과해 올렸다.

## 선택지 · 채택 · 이유
1. 늦은 배달: 줄에 표시만 / 차례 바꾸기 / 맨 위에 모으기 → 줄 표시 + 맨 위 모음. 차례를 바꾸면 픽업 목록이 달라진다.
2. 늦음의 뜻: 자카르타 날짜로 배달 날이 지남 · 안 보냄 · 취소와 전액 환불은 뺌. 같은 날 시간대만 지난 것은 세지 않는다.
3. 계획서 목록 밖 파일 하나: `api/admin/pickup/[stock_location_id]/route.ts`. 배달 값을 돌려주지 않아 화면이 스위치를 보일 수 없었다. 읽는 칸만 더했다.

## 남은 것 (미검증)
- 색과 간격: 시험용 화면에 CSS 가 없어 글자와 동작만 봤다.

## 다음 일감으로
- `apps/careagent-admin/tests/server.test.ts` 가 새 worktree 에서 push 를 막을 수 있다. `node_modules/.vite/deps` 캐시가 비면 8 ~ 20초로 5초 제한을 넘는다. 캐시가 있으면 3초 안(4/4 통과).
- vitest 5.1 은 `VITEST_MAX_FORKS` 를 읽지 않는다. 일감의 부하 규칙은 `VITEST_MAX_WORKERS=1` 로 적어야 먹는다.
- 전부터 그대로인 것: POS 에서 만든 배달 주문은 배달 날짜가 없어 이 표시와 늦음 판정을 받지 않는다.

이연 순증감: **+2** (새로 2: 색 · 간격 확인, careagent-admin 시험 − 끝낸 것 0)

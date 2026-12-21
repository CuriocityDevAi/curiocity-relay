M2-1219-CV · #741 · head e6bd1120 · main 합침 · CI 진행 중(`heavy-mac-pos` 하나 남음 · 나머지 초록)

**쉬운 말 결론**
1. 옛 주문의 포인트와 빚을 계정으로 옮기는 #741 을 최신 main 과 합쳤고, 이제 부딪히지 않는다.
2. 리뷰받은 내용은 한 줄도 바뀌지 않았고, 포인트 · 환불 · 번호 로그인 시험을 다시 돌려 모두 통과했다.
3. CI 의 큰 시험 하나가 03:57 WIB 까지 끝나지 않았다. 그것이 초록이 된 뒤에 머지하면 된다.

## 못 끝낸 것
- CI `heavy-mac-pos`: 03:19 WIB 에 시작해 03:57 에도 도는 중이었다. 60분 상한 때문에 결과를 못 보고 끝낸다. 오케가 머지 전에 확인해야 한다. https://github.com/CuriocityDevAi/storeport/actions/runs/50888700505
- R0 승인은 합치기 전 커밋 `6b4b42f1` 에 대한 것이다.

## 한 일
- 가지 `M2-1219-CT` 에 origin/main `4601a7a1`(L5 #739 · L11 #740 포함)을 merge 했다. force 없이 push 했고, 원격 커밋이 내 HEAD 와 같다(`git ls-remote`).
- 부딪힌 파일 셋: `m2-1219-cr-phone-orders.spec.ts` · `lib/phone-orders/phone-orders.ts` · `docs/feature-map.yaml`. L5 가 squash 로 들어가 같은 줄이 양쪽에 있어서 부딪혔다.
- 푼 방법: L5 끝 커밋 `d1e6eed1` 을 기준으로 3-way 병합했다. PR 파일 중 이 커밋과 main 의 차이는 feature-map 의 L11 항목 11줄뿐이었고, 그 줄은 살렸다.
- 증거: main 과의 차이가 리뷰받은 L6 변경(`d1e6eed1..6b4b42f1`)과 줄 단위로 같다(`diff` 결과 SAME · 9파일 +726 −73).
- PR 본문: 첫 줄 "#739 머지 뒤 머지"를 지우고 부딪힌 파일을 적었다.
- 합친 뒤 main 에 #742 · #743 이 더 들어왔다. `git merge-tree` 로 보니 충돌이 없고 commerce-core 파일도 없다. 다시 합치지 않았다. GitHub 판정은 MERGEABLE · BLOCKED 다.
- 새 가지 `M2-1219-CV` 와 새 PR 은 만들지 않았다. 고정 머리와 [REQ] 가 달라서 [REQ] 1 · 2 를 따랐다.

## 내기 전에
- L6 경우 표 시험 다시: 했다. `m2-1219-ct-claim-points` 14/14 통과.

## 시험 (로컬 · 진짜 Postgres · 커밋 `e6bd1120` · 모두 종료 코드 0)
`bash apps/commerce-core/scripts/it.sh <이름>`

| 이름 | 통과 |
| --- | --- |
| m2-1219-c (L5 · L6) | 8/8 · 14/14 |
| m0-1219-cu (L11) | 18/18 |
| m1-1219-c (L3 · L4) | 17/17 · 11/11 |
| refund-recover | 30/30 · 6/6 |
| guest-no-earn | 13/13 |
| link-under-lock | 11/11 |
| link-earn | 7/7 |
| m1-1217-k | 4/4 |
| m0-1217-l | 2/2 |
| m1-1213-q | 28/28 |
| phone-entry-and-earn-pool | 14/14 |
| m1-1219-o-wing | 31/31 |

- `pnpm run check:pr` → 종료 코드 0 · PASS=5 FAIL=0 · 단위 시험 1231 통과 · 1 건너뜀
- 로그: `/private/tmp/claude-501/s/172683374920/scratchpad/` 의 `results.txt` · `it-*.log` · `check.log` (임시 폴더라 지워질 수 있다)
- 미검증: 운영 서버 · 서버 여러 대 · 옮긴 주문의 취소(void) · 반품 · QRIS 환불 (PR 본문에 있던 것 그대로)

## 다음 일감으로
- 번호 로그인(L11)으로 새 계정이 생기면 매장 주문과 포인트가 그 자리에서 붙지 않는다. 옛 주문 목록을 처음 부를 때 붙는다. 자동으로 붙이는 곳이 `/auth/verification/confirm` 에만 걸려 있어서다(`middlewares.ts:252`). 코드를 읽고 안 것이고 시험해 보지는 않았다.

## 이연 순증감
+1 (새로 미룬 것 1 = 위 일감 · 끝낸 미룬 것 0)

M0-1219-CX · #744 · head d95ac0e592bdc32fa6d7ca98c7dda822a4f7a170 · blocker 2 고침 · CI 일부 대기 중(실패 0)

**쉬운 말 결론**
1. 리뷰가 되돌린 두 곳을 고쳤다. 자세한 내용은 PR 참조.
2. 이제 WhatsApp 링크로 들어온 주문은 링크를 받은 번호를 주문 화면에도 똑같이 적었을 때만 그 번호의 계정에 쌓인다. 다른 번호를 적으면 링크 없는 주문과 같다.
3. 아직 머지하면 안 된다. 무거운 CI 2개(`heavy-mac-pos` · `heavy-mac-cd`)가 대기 중이고 R0 재리뷰가 필요하다.

## Kyu 확인 항목
- blocker 2 는 정하는 일이었다. 리뷰의 권장안 **B**(번호가 같을 때만 잇기)로 했다. "번호는 확인된 것만 계정에 잇기"에 맞춘 것이고, 계획서 3-3 · 4-2 의 문구도 바꿨다. 링크를 받은 본인이 다른 연락처를 적으면 계정에 바로 안 붙는다. A(계획서의 옛 문구)를 원하면 되돌릴 수 있다.

## 한 일
- 기존 가지 `M0-1219-CV`(PR #744)에 커밋했다. 새 PR 없음. 지시서 머리의 "새 가지"와 아래의 "기존 가지에 커밋 · 새 PR 금지"가 달라서 뒤의 것을 따랐다.
- 고침 `facc8314`. origin/main 을 두 번 merge 했다. 둘째 merge(#741 · #745)의 충돌 2곳은 주석과 `feature-map.yaml` 문구라 양쪽을 다 살렸다. force · `--no-verify` 없음.
- PR 본문에 blocker 마다 고친 곳 · 선택지 · 남는 점을 적었다.
- 범위: #744 가 건드린 파일 밖은 `docs/plans/wing-login-20261221.md` 하나다(리뷰가 고치라고 한 문서).

## 내기 전에
- 리뷰 재현 그대로: 시험으로 넣었다. 새 시험 3개는 옛 코드(`e519e1cd`)에서 3개 모두 실패하고, 고친 코드에서 통과한다.

## 증거 (head d95ac0e5)
| 명령 | 결과 |
| --- | --- |
| `scripts/it.sh m1-1219-o-wing` (세 묶음으로 나눠 동시에) | 39/39 (8 + 9 + 22) |
| `scripts/it.sh m2-1219-cr-phone` | 종료 0 · 9/9 |
| `scripts/it.sh m2-1219-ct-claim` (새로 들어온 L6) | 종료 0 · 14/14 |
| `apps/wing/e2e/run.sh talk-link cart-link bag` (진짜 브라우저) | 종료 0 · 52/52 |
| `pnpm run check:pr` | PASS 5 · FAIL 0 |
| `git ls-remote origin M0-1219-CV` | 내 HEAD 와 같음 |

- CI: `check` · `route` · `changes-filter` · `markers-and-forbidden` 통과, `heavy-mac-pos` · `heavy-mac-cd` 대기, `heavy-cloud` 2개 건너뜀.
- 진짜 LLM · WhatsApp · 결제 호출 0. 시험용 DB 와 서버는 지웠다.
- **미검증**: 대기 중인 CI 2개의 결과, 운영 서버, 진짜 WhatsApp 링크.

## 배포할 때
- Wing 과 주문 서버를 같이 올린다. 한쪽만 새 버전이면 링크 주문이 손으로 번호를 친 주문으로 처리된다.

## 다음 일감으로
- 리뷰 nit 2개는 고치지 않았다(PR 리뷰 참조).

이연 순증감: **+2** (새로 미룬 것 2 = 리뷰 nit 2개 − 끝낸 것 0)

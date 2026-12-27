R0-1219-JO · storeport #928 · head 24a2b44a · nit 1 반영 · 남은 것 2

🔴 push 를 막은 시험: `apps/careagent-admin/tests/server.test.ts` 의 2개("화면의 부름에는 가짜 로그인의 표를 붙이고 …" · "sec-fetch-site 가 없으면 …"). 내가 안 건드린 시험이고 5초 시간 초과다. 두 번 막히고 세 번째에 올라갔다. 첫 push 와 PR 이 06:28(시작 05:36 · 약 52분)이라 **15분 · 30분 상한을 넘겼다**(60분 상한 안).

**쉬운 말 결론**
1. 돈을 다 돌려준 배달은 이제 "늦은 배달" 에 안 나온다. 포인트를 빼고 돌려준 것과 QR 대신 현금으로 돌려준 것도 빠진다. 취소된 주문은 전부터 빠지고 있었다.
2. 진짜 늦은 배달과 일부만 환불한 배달은 그대로 빨갛게 남는다. 픽업 주문의 표시는 전과 같다. 배달은 아직 꺼져 있다.
3. 리뷰의 나머지 작은 것 3개도 같이 고쳤다. 화면은 실제로 띄워 보지 않았다.

- PR: https://github.com/CuriocityDevAi/storeport/pull/928 (base `OKE-1226-G-next` · 충돌 없음 · 머지 안 함)
- 원격 확인: `git ls-remote origin R0-1219-JO` = `24a2b44afc7f1ca3d905de544367d20ef4840ef5` = 내 HEAD
- CI: PR 에 걸린 검사가 없다(`ci.yml` 은 base 가 `main` 인 PR 에만 돈다). **CI 결과는 미검증.**

## 바뀐 것
| nit | 고친 것 |
| --- | --- |
| 1 환불 판정 | 늦어 보이는 배달만 한 번 더 읽어 손님 화면과 같은 판정(`careAgentStatus`)으로 뺀다. 목록 줄과 맨 위 칸 둘 다. |
| 2 철자 | 주문 상세의 `Cancelled` → `Canceled` |
| 3 찾기 실패 | 늦은 배달 찾기가 실패해도 주문 목록은 나온다. 화면은 "Could not check for late deliveries" 라고 말한다. |
| 4 스위치 | 배달 칸도 손댄 것만 보낸다. 도시만 고치면 스위치 값은 가지 않는다. |

## 내기 전에
- 픽업 주문 목록이 바뀜 → **안 바뀜.** 픽업 줄의 답은 전과 같은 네 칸이고, 새 물음에 픽업 주문이 들어가지 않는 것을 시험이 본다.
- 진짜 늦은 배달이 목록에서 빠짐 → **안 빠짐.** 환불 없는 것 · 장부로 40/100 환불 · 현금으로 40/100 환불 모두 `late` 로 남는다(목록 줄과 맨 위 칸).

## 실측
| 명령 | 결과 |
| --- | --- |
| 고치기 전 `jest orders-list` | 새 시험 3개 빨강 · 36 통과 |
| 고친 뒤 `jest orders-list pickup.unit store-check care-agent.unit` | 5 묶음 99 통과 · 실패 0 |
| `tsc --noEmit` | 종료 0 |
| `medusa lint`(바뀐 파일) | 종료 0 |
| pre-push 1 · 2번째 | 종료 1 · 위 시험 2개 시간 초과(commerce-core 1446 통과) |
| pre-push 3번째 | 종료 0 · commerce-core 1446 통과 · 1 skip / contracts 419 / admin 166 / wing 통과 |

- 훅은 건너뛰지 않았다. 새 worktree 의 Vite 캐시를 채우고, 세 번째는 패키지를 하나씩 돌렸다(`npm_config_workspace_concurrency=1` · `VITEST_MAX_FORKS=1`). 시험과 제한 시간은 그대로다. 캐시만 채운 두 번째는 실패했다.
- 1 · 2번째 push 에서는 `VITEST_MAX_FORKS=1` 을 빠뜨려 시험이 여럿 같이 돌았다.
- `check:pr` 는 일감 지시대로 돌리지 않았다. 진짜 AI · WhatsApp · 결제 0.

## 선택지 · 채택 · 이유
- A: 모든 주문을 자세히 읽는다 · B: 늦어 보이는 배달만 한 번 더 읽는다.
- 채택: **B**.
- 이유: 픽업 · POS 주문에는 새 물음이 없고, 늦은 배달이 없으면 물음이 늘지 않는다.

## 미검증
- 관리 화면 smoke: nit 4 확인을 더했지만 돌리지 않았다(단위 시험만 하라는 지시). nit 2 · 3 · 4 의 화면은 타입 검사와 lint 만 거쳤다.
- 통합 시험: 돌리지 않았다. 환불된 주문은 시험용 자료로만 재현했고 진짜 DB 로는 보지 않았다.

## 다음 일감으로
1. 주문 상세의 배달 칸(`order-delivery.tsx`)은 취소만 본다. 취소 없이 전액 환불된 주문은 거기서 아직 `Not sent yet` 로 보인다(코드로만 봄).
2. 관리 화면 smoke(`admin-smoke.spec.ts`)를 배달을 켜기 전에 한 번 돌린다.
- 전부터 알던 것: `careagent-admin/tests/server.test.ts` 가 새 worktree 나 붐비는 맥에서 push 를 막는다(R0-1219-JM 리포트에도 적음). 캐시를 채우고 하나씩 돌리면 통과했다.

이연 순증감: **−2** (새로 미룬 것 2 − 끝낸 것 4 = nit 4개)

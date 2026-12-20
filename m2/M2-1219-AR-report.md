M2-1219-AR · storeport #665 · head 176cfc85bf9b22e69b9f75c3f05a03301168d5ef · 묶은 PR 2개(#656 #657) · 뺀 것 0 · 닫은 PR 3(#647 #648 #643) · 충돌 파일 5 · 충돌 풀기 밖의 변경 0 · 로컬 시험 초록(CI 는 18:05 WIB 에 대기 중)

## 쉬운 말 결론
1. 주문 완료 화면과 손님 취소 화면을 Wing 두 번째 묶음(#665)으로 합쳤다. CI 가 초록이면 squash 로 머지하면 된다.
2. 첫 묶음에 들어간 낱개 PR 셋(#647 · #648 · #643)은 한 줄 코멘트를 달고 닫았다. 가지는 그대로 있다.
3. 머지해도 **완료 화면에서 취소 화면으로 가는 링크는 아직 없다.** Kyu 가 취소까지 걸어 보려면 `/id/order/cancel` 을 직접 열어야 하고, 취소 코드도 완료 화면에 안 나온다.

**Kyu 가 볼 화면**: Wing 완료 화면(`/checkout/done`) · 손님 취소 화면(`/id/order/cancel`)

막힌 것: 없음.

## 오케가 할 일
- #665 CI 초록 확인 뒤 squash 머지. 머지 뒤 #656 · #657 을 손으로 닫는다.
- 머지되면 relay `sim/apps/wing/e2e/walks.json` 의 걷기 1 · 2번이 빨강이 된다. 주문 번호 칸에 "확인 중"이 있기를 기대하기 때문이다(M2-1219-AM nit 1). 이 일감에서는 고치지 않았다.

## 충돌 표 (#656 은 0 · #657 에서 5)
까닭: #657 은 #648 의 커밋 위에 쌓였는데, main 에는 #648 이 squash 커밋으로 들어 있다.

| 파일 | 푼 방법 |
| --- | --- |
| `apps/commerce-core/integration-tests/pos/m3-1219-x-pickup-cancel.spec.ts` | main 이 #648 head 와 같음 → #657 이 이어 고친 것 |
| `apps/commerce-core/src/api/store/pickup/cancel/route.ts` | 위와 같음 |
| `apps/commerce-core/src/workflows/pickup/cancel-order.ts` | 위와 같음 |
| `docs/feature-map.yaml` | #648 head 를 공통 조상으로 다시 합침 · 양쪽 살림 |
| `apps/wing/README.md` | 양쪽 살림: 완료 화면 줄과 "아직 없는 것" 줄은 #656, 취소 화면 줄은 #657 |

합친 뒤 #657 이 더한 양(파일별 줄 수)은 원래 가지와 같다(19파일 · +1262 −60). 잠금 파일 · 워크플로 · 마이그레이션 변경 0.

## 선택 3줄
- 선택지: (A) 발부문 글자대로 겹친 충돌은 main 쪽만 고르기 · (B) #648 head 를 공통 조상으로 놓고 다시 합치기
- 채택: B
- 이유: A 로 하면 #657 의 미리 보기 API 와 고침이 사라진다. B 는 main 내용을 그대로 두고 #657 이 더한 것만 얹는다.

## 친 명령
| 명령 | 결과 |
| --- | --- |
| `pnpm install --frozen-lockfile` | exit 0 |
| `pnpm check:pr` | exit 0 · PASS 5 · FAIL 0 |
| Wing `pnpm typecheck` | exit 0 |
| Wing `pnpm test` | exit 0 · 46 통과 · 실패 0 |
| `it.sh` 픽업 · Wing 통합 시험 7파일 (임시 Postgres 16 · 문 55471) | 모두 exit 0 · 101 통과 · 실패 0 |
| `git push -u origin M2-1219-AR` | exit 0 · 한 번 |

- 통합 시험 파일별: pickup-cancel 15 · cart-payment 11 · wing-order 20 · setup-wing 10 · pickup-hold 32 · pickup-admin 5 · pickup-slot 8.
- 진짜 결제 · 메시지 · LLM 호출 0. 임시 Postgres 는 끄고 지웠다.
- 로그: `/private/tmp/claude-501/s/475958589034/scratchpad/` (`pr.log` · `wt.log` · `it-*.log`)

## 미검증
- 두 화면을 합친 뒤의 브라우저 걷기(Playwright). 낱개 리뷰 때는 각각 통과했다.
- POS 통합 시험 전체: #665 의 `heavy-mac-pos` 가 본다.

## 이연 순증감: 0 (새로 미룸 0 − 끝냄 0)
취소 링크와 걷기 시나리오는 앞 리포트(M1-1219-AN · M2-1219-AM)에 이미 적힌 것이라 다시 세지 않았다.

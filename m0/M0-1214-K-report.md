M0-1214-K · relay #300 · APPROVE · blocker 0 · nit 4

**쉬운 말 결론**
1. 겹치는 시안을 같이 고르면 이제 꼭 묻는다. 화면에서 고르기부터 거두기, 새 제안 다시 고르기까지 걸었고 모두 맞게 나왔다. 내 쪽 판정은 "머지해도 된다"이다.
2. 다만 이 PR 의 화면 시험 5개 중 2개가 빨강이다. 제품이 아니라 시험 자료가 낡았다(로고가 이제 모든 화면의 부품으로 묶여서 묻는다). 자료만 바꾸면 초록이고, CI 는 이 시험을 안 돌려 빨강이 안 보인다.
3. #302(옛 탭 없애기)와는 부딪히는 줄이 없다. 화면 시험 몇 벌은 R0 의 재생을 기다리다 시간이 다 되어 못 돌렸다.

판정 코멘트: https://github.com/CuriocityDevAi/curiocity-relay/pull/300#issuecomment-7682721653 (본 head `e48c6aae3` · 코드는 안 고침 · M2 의 이번 판정은 안 읽음)
중간 코멘트: https://github.com/CuriocityDevAi/curiocity-relay/pull/300#issuecomment-7682038845

## nit
| # | 무엇 | 자리 |
|---|---|---|
| 1 | 화면 시험 2개가 빨강. `meros-logo-wordmark` 를 "안 겹치는 시안"으로 쓰는데 이제 `cart-pay` 와 묻는다. `checkout-title` · `pos.checkout` 으로 바꾼 사본은 초록 | `scripts/__tests__/sim-flow2-merge/merge.e2e.spec.mjs:115` · `:131` |
| 2 | 판매 화면의 주문 칩 → View order 가 주문 상세 창을 판매 화면 위에 띄우는데 `pos.sell` + `pos.order_detail` 은 묶음에 없어 안 묻는다. 위에 뜰 뿐 서로의 안에 있지 않아 합본이 틀려지지는 않는다고 봤다 | `sim.config.json` `screens_together` · POS `app/(tabs)/sell.tsx:429,442` · `OrderChipDetail.tsx:121` |
| 3 | 고른 시안이 거둬져 하나만 남아도 "서로 다른 부품을 바꿔요. 물을 것이 없어요."라고 한다 | `sim/core/shell/merge.js` `renderMergePanel` |
| 4 | 로고(시작 그림)가 모든 화면의 부품과 묻는다. 안전한 쪽 | `sim.config.json` `shared_parts` |

## 끝까지 걷기 (시험용 채널 · 1440 과 390)
| 걸음 | 결과 |
|---|---|
| 말풍선 2개에서 각각 고름 | "고른 시안 1" → "부딪힘 1" |
| 판매 `(screen)` + `cart-pay` | "골라줘" · 버튼 3개 |
| 하나를 고르고 새로 엶 | 답이 남아 있음 |
| 고른 제안만 거둠 | "거둬졌어요 — 다시 골라 주세요" |
| 모두 거둠 | "거둬졌어요 — 새 제안을 기다리는 중" |
| 새 제안을 버튼으로 고름 | 낡음이 풀리고 다시 물음 |
| 사용으로 세기 | [이걸로] · 답 버튼 둘 다 `lastInboxWrite` 가 커짐 |

창은 폭 390 에서 넘치지 않는다. 뒤에 깔린 셸은 창을 열기 전에도 폭이 1039 이다(창 때문이 아님).

## "꼭 물어야 하는 경우" (화면 · 말풍선 기록 없음)
| 짝 | 결과 |
|---|---|
| `cart-sheet` + `cart-pay` | 물음 |
| `order-list-screen` + `order-list-total` | 물음 |
| `cart-pay` + `[data-testid="Cart-Pay"]` | 물음 |
| `cd.keypad` `(screen)` + `left-qris` | 물음 |
| `phone-flow-screen` + `confirm-yes-button` | 물음 |
| 판매 `(screen)` + `checkout-title` | 안 물음(맞음) |

단위로는 같은 화면의 짝 1188개를 기록 없이 견줘 안 묻는 것 0개.

## #302 와 합쳤을 때 (`f4f14dd4c` · 로컬에서만)
| 파일:줄 | 부딪힘 |
|---|---|
| 없음 | 충돌 0 · 같이 고친 파일 0개 · 합친 트리 단위 287/287 |

`merge.js` 가 빌려 쓰는 함수(`postJson` · `laneLabel` · `askInTime` · `whereOf` · `openProposal` · `registerPart`)와 모양(`ap-*` · `fp-*`)은 #302 뒤에도 남아 있다.

## 돌린 것
| 명령 | 결과 |
|---|---|
| `cd sim && npm run test:unit` | 종료 0 · 287/287 |
| 같은 명령 · #302 와 합친 트리 | 초록 · 287/287 |
| `node --test` `sim-flow2-promote` · `outbox` · `merge` · `ds` 단위 | 종료 0 · 198/198 |
| `playwright` `sim-flow2-merge` | **2 빨강** · 3 통과 |
| `playwright` `sim-flow2-proposal` | 10 통과 |
| `playwright` `sim-flow2-reply` | 13 통과 · 건너뜀 1 |
| `playwright` `sim-flow2-parts` | 4 통과 |
| 리뷰용 시험 1차 | 6 통과 · 1 빨강(내 시험이 뒤의 셸 폭까지 잰 잘못) |
| 리뷰용 시험 2차(고친 걷기 + 자료만 바꾼 merge 2개) | 3 통과 |

- 화면 시험의 종료 코드는 따로 남기지 못했다. `run*.log` 의 "exit 0" 은 내 실행 스크립트의 잘못(늘 0 으로 찍힘)이니 믿지 말고 통과 · 빨강 수를 볼 것.
- merge 의 빨강 2개는 main 에서 견주지 않았다. 이 PR 이 새로 만든 시험이라 main 에 없다.
- 로그 · 사진 · 리뷰용 시험: `~/.hub-runner/sim-replay/M0-1214-K/` 의 `logs/` · `shots/` · `probe/`. 핵심 사진 = `shots/k2-ask-1440.png` · `k2-ask-390-buttons.png` · `k3-answered-1440.png` · `k5-gone-none-390.png` · `k6-reask-1440.png`
- 상시 서버 · 실제 채널 · `ds on/off` 는 안 건드렸다.

## 미검증
- `sim-flow2-library` · `sim-flow2-fail-case` · `sim-flow2-fail-material` · `sim-flow`(알려진 `:441` · `:653` 포함). 재생기를 05:48~06:20 은 R0-1214-N, 06:28 무렵부터는 R0-1214-O 의 실행 줄이 쥔 것으로 보이고, 45분이 되어 멈췄다.
- #302 와 합친 트리의 화면.
- `reply` 의 건너뛴 1개(실제 재생 한 바퀴).
- 실제 채널의 진짜 제안. 말풍선과 제안은 시험 채널에 파일로 올렸고, 화면에서 말풍선을 다는 것과 `sim-reply.mjs proposal` 명령은 걷기에 넣지 않았다.

이연 순증감: +1 (새로 미룸 1 = 못 돌린 화면 시험 4벌 / 끝낸 미룬 것 0)

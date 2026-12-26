R0-1219-HZ · storeport #856 APPROVE · blocker 0 nit 2 · 본 head 3067652cce009faf6cbfce2ac6506a0c36b183a1
R0-1219-HZ · storeport #853 APPROVE · blocker 0 nit 0 · 본 head dfc2c7837525e8424d0e903c3965bea937284c7c

## 쉬운 말 결론
1. **정말 된다.** 매장이 확인한 뒤 케이크 사진을 바꾸면 옛 값으로 결제되지 않는다. "초 2개랑 큰 거요" 는 케이크 1개로, "큰 거 2개" 는 2개로 듣는다.
2. **전과 똑같고 안전하다.** 사진 없는 주문은 그대로 결제되고, 이미 떠 있던 QR 로 낸 손님도 주문이 된다.
3. **둘 다 내가 보기 전에 이미 머지돼 있었다(13:00 WIB).** 되돌릴 까닭은 없다. 작은 것 2개만 다음 일감으로 남긴다.

**Kyu 확인 항목: 돈** — 직원은 주문 전 사진을 열어 볼 수 없고 장수만 본다. 진짜 직원 WhatsApp 을 잇기 전에 풀어야 한다(PR 도 스스로 적어 둔 것).

## 남긴 것 (#856 nit)
1. 배포 전에 확인받고 이미 낸 사진 주문이 직원에게 "확인해 주세요" 로 한 번 더 갈 수 있다(최근 48시간 것만). 돈은 안전하다. 끝난 주문이 "기다림" 으로 읽히는 것까지 시험으로 봤고, 카드가 나가는 것은 코드로만 읽었다. 고칠 줄은 리뷰에 적었다(돌려 보지 않음).
2. 손님이 막 낸 순간에 사진을 바꾸면 돈은 왔는데 주문이 없을 수 있다. 글씨를 바꿀 때 전부터 있던 것과 같은 길이다. 관리 화면 알림이 코드에 있으나 뜨는 것은 확인하지 못했다.

## 리뷰 주소 (올린 뒤 다시 확인함)
- https://github.com/CuriocityDevAi/storeport/pull/856#pullrequestreview-6512751071
- https://github.com/CuriocityDevAi/storeport/pull/853#pullrequestreview-6512751192
- 같은 계정이라 COMMENT 리뷰이고, 본문 첫 줄이 `판정: APPROVE` 다.

## 돌린 것 (머지된 8dc37fb0 · 두 PR 의 코드가 그대로 든 것을 견줘 확인)
| 명령 | 종료 코드 | 결과 |
| --- | --- | --- |
| `bash scripts/it.sh r0-1219-hc` (진짜 Postgres) | 0 | 23 통과 |
| `bash scripts/it.sh m2-1219-fi` | 0 | 5 통과 |
| 리뷰용 새 통합 시험 (동시 요청 20번 · 옛 확인 · 보통 주문) | 0 | 5 통과 |
| 리뷰용 새 대화 시험 (#847 표 · 글씨 9개 · 새 말 20개) | 0 | 42 통과 |
| commerce-core 유닛 `store-check photos` | 0 | 34 통과 |
| careagent-brain 관련 15개 파일 `vitest run` (fork 1개) | 0 | 962 통과 |
| `tsc --noEmit` commerce-core · careagent-brain | 0 · 0 | 오류 0 |
| `medusa lint` | 1 | **미검증**: `jiti` 판이 낮다며 시작하지 못함 |

- 합계: 1071 통과 · 실패 0.
- 미검증: lint · 브라우저 걷기(Wing e2e) · 전체 시험 · 진짜 AI 로 한 대화.
- 진짜 AI · WhatsApp · 결제 호출 0. 코드 수정 · 커밋 · push 0. 상시 설계심은 건드리지 않았다.

이연 순증감: **+2** (새로 미룸 2: 위의 nit 둘 / 끝냄 0)

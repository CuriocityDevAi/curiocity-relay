M0-1219-M · storeport #625 · head 579c568ef82edb3fadd20a0cce95a3062ec125d9 · CI 아직 안 끝남(초록도 빨강도 아님 · iMac 차례 기다리는 중 · 앞에 3건)

## 쉬운 말 결론
1. main 을 합쳐 올렸고 충돌은 없었다. 내 컴퓨터에서 돌린 시험은 모두 통과했다.
2. CI 는 아직 초록이 아니다. 오늘 클라우드 몫(8번)이 다 차서 iMac 순서를 기다린다. 새벽 6시(WIB)쯤 끝날 것으로 어림한다.
3. 지난번 실패한 시험은 상품 번역 탓이 아니라, 시험이 자정 직후에 돌아서 난 것으로 보인다. CI 가 초록이 되면 머지해도 된다.

Kyu 확인 항목: 없음(화면 변화 없음).

## 오케가 할 일
- CI 실행 50535115679 의 `heavy-mac-pos` 와 `heavy-mac-cd` 가 초록인지 본다: https://github.com/CuriocityDevAi/storeport/actions/runs/50535115679
- 초록이면 R0-1219-Q 의 blocker 가 풀린다. 머지는 하지 않았다.
- 다시 돌려야 하면 00:00~00:15 WIB 에 `m0-1213-ah-reopened-pin` 이 돌지 않게 한다(아래 까닭).

## CI 상태 (03:27 WIB)
| 검사 | 결과 | 시간 |
| --- | --- | --- |
| changes-filter | 통과 | 19초 |
| markers-and-forbidden | 통과 | 23초 |
| route | 통과 | 49초 |
| feature-map check | 통과 | 26초 |
| docker-build-commerce-core | 통과 | 13초 |
| heavy-cloud · heavy-cloud-shard | 건너뜀 | 0 |
| heavy-mac-pos · heavy-mac-cd | 대기 | — |

- 셋으로 나눈 클라우드 조각은 이번에 돌지 않아 조각별 시간은 없다. route 기록: `queue=3 limit=2`, `cloud_today=8 quota=8 (extra=0)`, `iMac 대기 (quota exceeded · used=8/8)`.
- 앞선 실행: M1-1219-M(도는 중) · M3-1219-J · M0-1219-L. 최근 iMac `heavy-mac-pos` 전체 실행 2건이 각각 약 43분 걸렸다. 새벽 6시는 여기서 낸 어림값이다.
- 클라우드 한도를 늘리는 것은 돈이 드는 일이라 하지 않았다.

## `m0-1213-ah-reopened-pin` 이 실패한 까닭
- 지난 CI(실행 50510182831)에서 112개 중 2개가 실패했다: "11분 지난 예약 주문도 화면에서 내려가 있으면 PIN 필요", "처음부터 다 낸 예약 주문은 10분 규칙 그대로". 둘 다 403 을 기대했는데 400 이 왔다.
- 이 파일의 실패가 기록된 시각은 17:09 UTC = **00:09 WIB** 다. 시험이 주문 시각을 "11분 전"으로 바꾸면 어제 날짜가 된다.
- 제품은 어제 주문이면 PIN 을 묻기 전에 `different_day_order`(400)로 막는다(`apps/commerce-core/src/lib/link-customer-order.ts` 681~692줄). 제품은 설계대로 움직였고, 시험이 자정 직후를 생각하지 않았다.
- 이 PR 은 이 시험도 그 코드도 건드리지 않는다. 합친 head 로컬에서 112/112 통과했다.
- 근거는 로그 시각과 코드다. 시계를 자정으로 맞춘 재현과 번역을 끈 main 에서의 재실행은 하지 않았다(미검증). 로컬에서 실패하지 않아 견줄 실패가 없었다.

## 돌린 명령
| 명령 | 종료 | 합계 |
| --- | --- | --- |
| `bash scripts/it.sh m0-1213-ah-reopened-pin` | 0 | 112/112 (248초) |
| `bash scripts/it.sh m0-1219-f` | 0 | 3/3 (17초) |
| `npx jest translation-switch` | 0 | 2/2 |
| `pnpm --filter wing test` | 0 | 18/18 |
| `pnpm run check:pr` | 0 | PASS 5 · FAIL 0 |
| `git push origin M0-1219-F` (두 번째) | 0 | e3b38f8 → 579c568 |

첫 push 는 올리기 전 검사의 wing 시험에서 막혔다. main 을 합친 뒤 설치를 아직 안 한 상태였고, `pnpm install` 뒤에는 통과했다. 검사를 건너뛰지 않았다.

## 리뷰 nit 3개 (코드 고침 0)
1. Wing 첫 방문 손님의 상품 이름 언어: `apps/wing` 은 이번 파일 범위 밖이라 다음 일감으로.
2. `/store/locales` 빈 목록: Admin 에서 언어를 추가하면 채워진다. PR 본문의 운영 순서 4번에 있다.
3. `?locale=` 두 번: 켜기 전에도 있던 Medusa 문제라 이 PR 과 무관하다.

## 다음 일감으로
- CI 실행 50535115679 결과 확인.
- `m0-1213-ah-reopened-pin` 을 자정 직후에도 통과하게 고치기. "11분 전" 주문을 쓰는 다른 시험도 같이 본다.
- Wing 첫 방문 손님의 상품 이름 언어 맞추기(R0-1219-Q 에서 이미 미룬 것).

## 미검증
- POS 통합 시험 전체(CI 대기 중. 로컬은 위 2개 파일만).
- 운영 서버.

이연 순증감: **+2** (새로 미룬 것 2 = CI 결과 확인 · 자정 시험 고침 − 끝낸 것 0)

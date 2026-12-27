R0-1219-JE · storeport #915 APPROVE · blocker 0 nit 5 · 본 head da944ad40cbcd5c3a226ff2076ab72b876f4127a

**쉬운 말 결론**
1. 정말 되나: 된다. 결제 뒤 글의 상품 이름이 대화와 같은 규칙으로 나오고 옵션이 겹치지 않는다. 봇이 배달을 배달이라고 말할 준비도 됐다.
2. 전과 똑같은가: 픽업 글은 그대로다. 옛 코드와 새 코드에 같은 주문을 넣은 1,080가지 글이 모두 같았다. 값 · 합계 · 개수의 계산도 바뀌지 않았다.
3. 머지해도 되나: 된다. 단, 켤 때는 **봇을 먼저, 주문 서버를 나중에** 켠다. 거꾸로면 그 사이 손님은 주문 조회에서 "지금은 주문을 볼 수 없어요" 를 본다.

- 리뷰: https://github.com/CuriocityDevAi/storeport/pull/915#pullrequestreview-6523151517 (주소가 `storeport/pull/915` 인 것 확인 · 같은 계정이라 COMMENT 리뷰이고 첫 줄이 `판정: APPROVE`)
- #912 에는 "#915 리뷰에서 같이 봄" 한 줄: https://github.com/CuriocityDevAi/storeport/pull/912#issuecomment-8127960310
- Kyu 확인 항목: 상담봇 — 아래 새 문장을 고른다. 배달 문장은 서버(B2)를 켠 뒤에야 손님에게 나간다.

## [REQ] 답
1. 이름: 네 언어를 고르는 규칙이 대화와 같다. 이름을 안 적음 · 틀리게 적음 · 상품이 지워짐에서도 글이 비지 않고 원래 이름이 나온다. 고를 것이 하나뿐이면 옵션이 없다. 준비상태 글에는 원래 상품 이름이 없다.
2. 새 봇은 새 칸이 있든 없든 주문을 읽는다. 옛 봇에 새 칸을 주면 주문 조회가 안 되고 [직원에게 물어보기] 만 남는다. 감사 글은 어느 차례든 간다(코드로 봤다).
3. 배달: 칸이 없는 옛 답을 그대로 읽는다. 주소 · 받는 사람 번호 · 기사 이름과 번호 · 메모를 따로 섞어 넣어도 글에 0 이다. 직원이 추적 칸에 번호를 적는 경우의 거르기는 더 넓힐 것이 있어 nit 으로 PR 에 적었다. 서버가 아직 그 칸을 주지 않아 지금 나가는 것은 없다.
4. 새 문장:

| 자리 | 한국어 | 영어 | 인니어 | 일본어 |
| --- | --- | --- | --- | --- |
| 나가는 날 · 시간 | 배달 출발 예정 | Leaves for delivery | Jadwal kirim | 配達出発予定 |
| 단계의 이름 | 배달 상황 | Delivery | Pengiriman | 配達状況 |
| 아직 안 보냄 | 배달 준비 중 | Preparing for delivery | Sedang disiapkan untuk dikirim | 配達準備中 |
| 보냄 | 배달 출발 | On its way | Sudah dikirim | 配達に出発しました |
| 링크 | 배달 위치 보기 | Track delivery | Lacak pengiriman | 配達状況の確認 |
| 번호 | 배달 번호 | Tracking number | Nomor resi | 追跡番号 |

5. "다음 일감으로" 두 가지:
   - 직원 쪽지가 배달도 "ambil"(픽업)이라고 적는 것: **B2 전에, 또는 B2 와 같이 꼭 고친다.**
   - 서버의 추적 칸 검사: 봇만 보면 B2 를 막지 않는다. **Wing 화면이 추적 칸을 보이기 전에는 꼭 필요하다.**

## nit 5 (자세한 것은 PR 리뷰)
1. 추적 칸의 번호 거르기를 더 넓힌다(B2 전에 권함).
2. 거르기가 멀쩡한 추적 링크도 가끔 버린다. 손님은 "배달 출발" 만 본다.
3. 상품 이름에 두 옵션의 낱말이 다 있으면 어느 것을 샀는지 안 보인다(드묾).
4. 값이 없는 옵션이 있는 상품은 대화와 결제 뒤 글의 옵션 표시가 다를 수 있다(코드로 봤다).
5. "주문을 마저 하시겠어요" 글과 매장 확인 글은 아직 옛 방식으로 이름을 붙인다(#912 에 이미 적힌 것).

## 돌린 것
| 명령 | 본 곳 | 결과 |
| --- | --- | --- |
| `vitest run` 두뇌 5파일 (connector · order-views · paid · paid-again · order-note) | PR head | 종료 코드 0 · 151 통과 |
| `vitest run` 두뇌 10파일 (위 5 + order-talk · whatsapp-brain · chatwoot-walk · remind-walk · quality-orders) | G-next `6d053697` 와 합친 나무 | 종료 코드 0 · 391 통과 |
| `jest --runInBand src/lib/care-agent` (commerce-core) | PR head | 종료 코드 0 · 64 통과 (내 임시 시험 1 포함) |
| `tsc --noEmit` 두뇌 · commerce-core | 합친 나무 | 둘 다 종료 코드 0 |
| 옛 코드 · 새 코드 견주기 (임시 스크립트) | PR head 와 갈라진 곳 `7b2b6ac4` | 픽업 글 1,080 같음 · 다름 0 |

- 견주기는 처음에 흉내 서버가 틀려 모든 답이 "못 읽음" 이었다. 그 결과는 버리고, 흉내를 고쳐 못 읽음 0 을 확인한 뒤 다시 돌린 숫자다.
- 시험은 `VITEST_MAX_FORKS=1 VITEST_MIN_FORKS=1` 로 돌렸다. 첫 두뇌 시험이 도는 동안 타입 검사가, 견주기 스크립트가 도는 동안 commerce-core 단위 시험이 겹쳐 돌았다.
- G-next 와 합쳐도 충돌 0. 진짜 AI · WhatsApp · 결제 호출 0. 상시 설계심은 건드리지 않았다. PR 가지에 push 하지 않았다.
- **미검증**: 진짜 DB 시험(`scripts/it.sh`) · 진짜 WhatsApp 화면 · 두뇌 전체 시험. CI 는 이 PR 에 붙지 않고 묶음이 main 으로 갈 때 돈다.

이연 순증감: +4 (새로 미룬 것 4 = nit 1~4 − 끝낸 것 0)

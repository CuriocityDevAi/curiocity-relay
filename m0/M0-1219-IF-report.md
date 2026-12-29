M0-1219-IF · storeport #1004 · 지운 글 열쇠 12 · 지운 파일 0 · 디자인 문서 고침 · nit 3/3 · 한 바퀴 걷기 8

## 쉬운 말 결론
1. 픽업을 상품마다 고르던 때의 글 12개와 안 쓰는 코드를 치우고, 디자인 문서를 지금 화면으로 고쳤습니다.
2. 장바구니의 어색한 말 셋을 고쳤습니다. 재고가 없으면 "빼 주세요", 일찍 주문해야 하는 상품 때문에 날이 막히면 "10일 전까지 주문해야 하는 상품이 담겨 있어"라고 말합니다.
3. 상품 둘을 담아 가짜 결제를 하고 내 주문에서 보기까지, 네 언어로 폰 크기에서 걸었고 모두 됩니다. 봇 링크 장바구니도 네 언어로 완료 화면까지 됩니다.

## 상태
- PR: https://github.com/CuriocityDevAi/storeport/pull/1004 (base `OKE-1226-G-next` · 머지하지 않음)
- head = `87c4cba656e96e762869ca076cec7100e8cdec91` · `git ls-remote` 로 원격이 같은 것을 확인
- 바탕 `f572040a` 의 Wing 단위 시험은 시작 전에 434 통과 · 실패 0
- 첫 push 는 시작 8분 뒤. push 를 막은 시험 없음

## 한 일
- **글 열쇠**: 12개를 지우고 2개(`pickupTidy`)를 더함. 네 언어 모두 722개
  - 지운 것: `products.leftOn` · `pickup` 의 여섯 · `lettering.guide` · `deliveryKept` 의 넷. 지우기 전에 쓰는 곳을 찾아본 표는 PR 에 있음
- **코드**: `keptWords` 와 그 시험을 지움. 통째로 안 쓰는 픽업 파일은 없었음
- **문서**: `docs/design/wing-20261220/README.md` 와 `apps/wing/README.md`. `STORE-ROUTES.md` 는 부르는 주소가 그대로라 안 고침
- **nit 1** 같은 상품 두 줄이 끝을 넘겨 왔을 때, 줄이라고 말하고 수량 칸에서 작은 수를 고를 수 있음
- **nit 2** 재고 0 이면 "지금은 재고가 없어요. 장바구니에서 빼 주세요."
- **nit 3** 막힌 날의 까닭에 며칠 전인지 말함. 장바구니와 주문 정보 두 곳. 상품이 한 줄뿐이면 전의 말 그대로

## 기술 선택 (nit 3)
- A 상품마다 달력을 더 물어 이름까지 말하기 / B 이미 받은 답으로 며칠 전인지 세기 / C 말만 두루뭉술하게
- 채택: B
- 이유: 서버를 더 부르지 않고 숫자가 서버의 것이다. 대신 어느 상품인지는 말하지 않는다

## 내기 전에 확인한 것
| 되돌리는 까닭 | 해 본 것과 결과 |
| --- | --- |
| 쓰는 글 · 코드를 지움 | 지운 이름을 `apps/wing` · `care-agent` · `packages` 에서 다시 찾아 0. 걷기 모두 통과 |
| #993 의 로그인 줄을 지움 | 그 줄이 든 바뀐 줄 0 |
| 글 열쇠가 네 언어에서 달라짐 | 722개, 차례까지 같음 |
| 결제 · 주문 서버를 건드림 | `commerce-core` · `care-agent` · `packages` 바뀐 줄 0 |

## 돌린 것
| 명령 | 종료 코드 | 결과 |
| --- | --- | --- |
| `pnpm test` (Wing) | 0 | 436 통과 · 실패 0 |
| `tsc --noEmit` · `next lint` | 0 · 0 | 오류 0 |
| `playwright pickup-once` | 0 | 27 통과 (새 걷기 8 포함) |
| `playwright bag-quantity bag.spec product-pickup stock-left cart-link` | 0 | 45 통과 (재고 0 의 글을 다듬기 전 빌드) |
| `playwright full-walk checkout.spec lettering fast-tap add-while-loading same-price store-check` | 0 | 71 통과 |
| `ci-walks.sh` (회원 · 배달) | 0 | 8 통과 |

- 새 봇 링크 걷기는 도중에 여러 번 떨어졌습니다. 모두 시험 준비의 잘못이었고, 고친 뒤 파일 전체를 한 번에 돌려 통과했습니다.
- 폰 390 × 844 · 새 DB · 가짜 결제사. 진짜 AI · WhatsApp · 결제 0.
- 시험 서버가 Medusa 사용 통계 주소로 나가려 한 연결 16번은 막이가 막았습니다. 다른 바깥 주소는 없었습니다.
- 스샷 여섯 장은 PR 에 있습니다(`apps/wing/e2e/screenshots/m0-1219-if-*`).
- 내가 켠 서버와 만든 DB 는 치웠습니다. worktree `storeport-wts/M0-1219-IF` 는 리뷰가 끝날 때까지 남겨 둡니다.

## 미검증
- 노트북 폭 · Safari · `chat-to-order`(상담봇까지 켜는 걷기) · CI

## 다음 일감으로
1. 봇 링크를 열 때 뜨는 "주문이 바뀌었어요" 창은 같은 경우에도 아직 "주문이 마감되었습니다"라고 합니다(`cart-link/popup.tsx`).
2. 상품 화면이 묻기 칸에 늘 빈 매장 · 날을 넘기는 인자가 남았습니다(`ask.tsx` 의 `useAskChoice`). 파일 범위 밖이라 두었습니다.

## Kyu 확인 항목
- 시험 Wing 장바구니: 일찍 주문해야 하는 상품을 섞었을 때 막힌 날의 까닭이 알아듣기 쉬운지.

이연 순증감: −1 (새로 미룬 것 2 − 끝낸 미룬 것 3)

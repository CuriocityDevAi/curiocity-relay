M0-1219-Z · storeport #650 APPROVE · blocker 0 nit 6 · 범용 5항 통과 0/해당 없음 5 (빠짐 0) · 본 head 1e87ed62aa2e7836c14ade9ff7495646495c59de

## 쉬운 말 결론
1. **정말 된다.** 장바구니부터 완료까지 인니어와 영어로 한 번씩 걸었고, 화면에 박힌 영어나 열쇠 이름은 없었다.
2. **동작은 전과 같다.** 글자 말고 바뀐 것은 하나다. 이메일 없는 주문에서 "확인 메일을 보냈다" 줄을 숨긴다. 다만 main 에 원래 있던 문제를 찾았다. 언어를 바꾸면 약 20번에 1번 화면이 멈추고, 새로 고치면 풀린다.
3. **머지해도 되지만 바로는 안 된다.** #627 을 먼저 머지해야 하고, 그러면 #650 에 충돌 3개가 생겨 풀어야 한다.

**Kyu 가 볼 화면**: Wing 전체가 인니어/영어로.

## #627 머지: 하지 않음
- 10:41 WIB 에도 `heavy-mac-pos` 가 pending 이었다(GitHub 상태 BLOCKED). 나머지 검사는 통과이거나 건너뜀이다. head 는 지시와 같은 `bed3da6`.
- 남은 일(오케): 초록이 되면 `gh pr merge 627 --squash --match-head-commit bed3da6b06f19c0329839cc1e110b9a7bddb3d71`.
- 그다음 `M2-1219-Z` 가지에 main 을 합친다. `git merge-tree` 로 흉내 내니 `apps/wing/UPSTREAM.md` · `en.json` · `id.json` 이 충돌했다. head 가 바뀌므로 CI 와 바뀐 부분 확인이 다시 필요하다.

## 리뷰 주소
- https://github.com/CuriocityDevAi/storeport/pull/650#pullrequestreview-6428062007
- 올리기 전후로 `CuriocityDevAi/storeport` · `pull/650` 을 확인했다. 작성 계정이 같아 COMMENT 리뷰이고 본문 첫 줄이 `판정: APPROVE` 다.

## 1. 두 언어로 걷기 (폰 폭 390 · 가짜 결제)
- 걸은 길: 첫 화면 · 메뉴 · 목록 · 상품 · 빈 장바구니 · 장바구니 · 결제 칸 · QR · 완료 · 주문 화면 · 큰 주문 안내 · 404 · 잘못된 링크.
- 영어 원문이나 열쇠 이름이 보인 곳은 0 이라 그 사진은 없다. `Iced Tea` · `Flavor` · `Pants` 같은 이름은 관리 화면에 적힌 자료다.
- 걸으며 찍은 사진: `/Users/kyu.lee/curiocity-live/storeport-wts/M0-1219-Z/apps/wing/e2e/.out/m0-shots/`

## 2. 인니어 30개
뜻이 틀린 글은 없다. 제안은 모두 nit 이고, **원어민 확인은 하지 않았다**.

| # | 열쇠 | 지금 | 판정 · 제안 |
| --- | --- | --- | --- |
| 1 | cart.goToCheckout | Lanjut ke pembayaran | 좋음 |
| 2 | cart.youDontHaveAnythingInYour | Keranjang Anda masih kosong. Klik tautan di bawah… | Keranjang Anda masih kosong. Yuk, lihat produk kami. |
| 3 | products.addToCart | + Keranjang | 좋음 |
| 4 | products.outOfStock | Stok habis | 좋음 |
| 5 | products.relatedProducts | Produk terkait | Produk lainnya |
| 6 | products.dimensionsValue | P 10 x L 8 x T 12 | 꼴은 맞음 · 단위(cm) 없음 |
| 7 | common.standardVariant | Standar | 좋음 |
| 8 | common.subtotalExclShippingAndTaxes | Subtotal (belum termasuk ongkir dan pajak) | 좋음 |
| 9 | checkout.addPromotionCodes | Tambah kode promo | Pakai kode promo |
| 10 | order.pickup | Ambil di toko | 좋음 |
| 11 | order.shippingAddress | Alamat pengiriman | 픽업 주문에는 안 맞음 · 칸을 숨기는 편이 낫다 |
| 12 | order.orderDate | Tanggal pesanan: | 좋음 |
| 13 | pickup.title | Data pengambilan | 좋음 |
| 14 | pickup.phoneHint | Kami menghubungi Anda lewat nomor ini. | Kami akan menghubungi Anda lewat nomor ini. |
| 15 | pickup.missing | Belum diisi: {list} | 좋음 |
| 16 | pickup.cutoffPassed | Batas pesan sudah lewat | Batas waktu pesan sudah lewat |
| 17 | pickup.soldOut | Kuota tanggal ini tidak cukup | Sisa kuota tanggal ini tidak cukup |
| 18 | pickup.storeClosed | Toko tutup | 좋음 |
| 19 | pickup.chooseAgain (새 글) | Pilih lagi toko, tanggal, dan jam pengambilan. | 좋음 |
| 20 | pickup.storeCheckTitle | Pesanan ini perlu dicek toko dulu | 좋음 |
| 21 | pickup.storeCheckBody | …toko memeriksa dulu lalu menghubungi Anda… | …toko akan cek dulu, lalu menghubungi Anda… |
| 22 | pickup.unavailable | Coba lagi beberapa saat lagi. | Coba lagi sebentar lagi. |
| 23 | pickup.cancelTooLate (새 글) | Batas waktu pembatalan sudah lewat. | 좋음 |
| 24 | pickup.cancelPickedUp (새 글) | Pesanan sudah diambil, jadi tidak bisa dibatalkan. | 좋음 |
| 25 | pickup.cancelAskStore (새 글) | …Hubungi toko lewat WhatsApp. | 좋음 |
| 26 | qris.scan | Pindai untuk membayar dengan QRIS | Scan untuk bayar dengan QRIS |
| 27 | qris.checkNow | Sudah bayar, periksa | Saya sudah bayar |
| 28 | qris.howTo | …ambil tangkapan layar… | …screenshot layar ini… |
| 29 | qris.doneSoon | Menunggu konfirmasi | 결제 뒤 주문 번호 자리에 나와 헷갈린다 · 값이 들어오면 없어질 글 |
| 30 | cartLink.expiredTitle | Tautan sudah kedaluwarsa | Link sudah tidak berlaku |

## 3. 금액 · 날짜 · 시간 · 서버 오류
- 금액은 두 언어 모두 `Rp 18.000`, 시간 구간은 `13:00 – 15:00`.
- 주문 날짜는 `20 Desember 2026` / `December 20, 2026`, 달력은 `Kam, 24 Des` / `Thu, Dec 24`.
- 실제로 일으킨 오류 6가지가 모두 두 언어로 나왔다: 빈 장바구니 · 마감 지남 · 매장 휴무 · 큰 주문 · 틀린 번호 · 틀린 프로모션 코드. 틀린 번호는 화면에서 걸러지는 것이다.
- `?notice=` 로 띄운 까닭 9개도 두 언어로 나왔다. 이쪽은 글이 풀리는지만 본 것이고 서버 거절을 일으킨 것은 아니다.
- 취소 글 4개는 쓰는 화면이 아직 없어 글만 읽었다.

## 4. 동작 변경
- 이번 커밋에서 글자 밖의 변경은 이메일 줄 숨기기 하나다. PR 본문에 적혀 있다.
- 바뀐 파일은 모두 `apps/wing/` 안이다. 비밀값 커밋 없음.
- 진짜 결제 · 메시지 · LLM 호출 0. 바깥 요청은 메뉴의 국기 그림(`cdn.jsdelivr.net`)뿐이고 main 에도 있다.

## nit 6
1. **언어를 바꾸면 가끔 멈춘다(main 에도 있음).** 메뉴가 `Bahasa: ...` 로 남는다. 원인은 확정하지 못했고 `language-select` 의 `router.refresh()` 쪽이 의심된다. 가게를 열기 전에 고칠 일감으로 권한다.
2. 픽업 주문 화면의 "Alamat pengiriman" 칸이 `, / ID` 로 나온다.
3. 메뉴의 국기 그림을 바깥 서버에서 받는다.
4. 언어 이름이 `Indonesia (Indonesia)` · `American English` 로 나온다.
5. 치수에 단위가 없다.
6. 인니어가 조금 딱딱하다(위 표).

## 실측
| 명령 | 결과 |
| --- | --- |
| `pnpm --filter wing test` | 37 통과 · 실패 0 · 종료 코드 0 |
| `pnpm --filter wing typecheck` | 종료 코드 0 |
| `bash scripts/naming-check.sh` | 종료 코드 0 |
| `npx next build` | 종료 코드 0 |
| `npx playwright test` 전체 (새 DB · 390/1280) | **65 통과 · 1 실패 · 종료 코드 1** |
| 언어 바꾸기 시험 2개를 12번씩 두 폭으로 | **46 통과 · 2 실패** |
| 언어 바꾸기 150번씩 (같은 포트 8331) | main 6 실패 · PR 8 실패 |
| 언어 바꾸기 150번씩 (같은 포트 8332) | main 2 실패 · PR 5 실패 |

- 전체 시험의 1 실패는 `안내 화면은 영어로도 나온다`(390)로, 위 nit 1 의 멈춤이다.
- 8332 는 상품 옵션 요청이 CORS 로 막힌 조건이라 8331 결과를 기준으로 삼았다.
- 10:41 WIB 의 #650 CI: `heavy-mac-pos` 만 pending, 나머지는 통과이거나 건너뜀.
- 미검증: 두 PR 의 CI 최종 결과 · POS 시험(직접 돌리지 않음) · 원어민의 인니어 확인.
- 코드 수정과 PR 가지 push 는 없다. 시험 서버 · 시험 DB · 비교용 워크트리는 정리했고, 리뷰 워크트리 `M0-1219-Z` 는 사진 때문에 남겼다.

범용 5항은 설계심 화면용 목록이라 이 PR 에는 해당 없다.

## 이연 순증감: +2 (새로 2 − 끝낸 것 0)
1. #627 머지(검사 대기 중).
2. 메뉴의 국기 그림을 바깥 서버에서 받지 않게 하기.

언어 바꾸기 멈춤은 M2-1219-Z 가 이미 이연으로 세어 다시 세지 않았다.

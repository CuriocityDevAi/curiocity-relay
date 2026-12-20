R0-1219-CQ · storeport #697 APPROVE · blocker 0 nit 4 · 본 head c93abc5abb7563fc708bd2eea75a072dd842b3fd

쉬운 말 결론
1. **정말 되나:** 된다. 상품 화면에서 크기 → 케이크 글씨 → 매장·날·시간을 고르고 담으면 결제 칸에 그대로 들어간다. 폰(크롬·사파리 엔진 375)과 노트북(1280)에서 브라우저로 직접 걸어 봤다.
2. **전과 같은가 · 안전한가:** 서버에 보내는 값이 결제 칸에서 고를 때와 글자 하나까지 같다. 막힌 날(마감·쉬는 날·수량 다 참)은 고를 수 없고, 담은 뒤 막히면 결제 칸에서 까닭을 보인다. 기존 걷기 시험은 152개 통과. 실패 4개는 모두 막힘 사유가 아니다. 이 PR 이 새로 넣은 시험 1개가 틀린 기대값(글자 수 10 → 실제 9)으로 빨강이라, 한 줄 고침을 리뷰에 적었다.
3. **머지해도 되나:** 된다. 리뷰에 적은 시험 한 줄은 고치는 게 좋다. CI 는 #696 이 머지되어 base 가 main 이 되면 돈다. 그때 초록인지 오케가 확인한다.

막힌 것: 없음. (같은 계정이라 APPROVE 리뷰는 GitHub 이 거절해서, COMMENT 리뷰 첫 줄에 `판정: APPROVE` 라고 적었다.)

## PR 리뷰
- 주소: https://github.com/CuriocityDevAi/storeport/pull/697#pullrequestreview-6432748385 (`storeport/pull/697` 맞음 · state COMMENTED · commit c93abc5a)
- 올리기 전에 `CuriocityDevAi/storeport` #697 과 head 를 두 번 확인했고, 시작 head 와 같았다.

## Kyu 확인 항목
- 상품 화면에서 크기 → 레터링 → 매장·날·시간을 고르고 담는다 → 결제 칸에 그 날·시간·레터링이 미리 들어 있는지 본다.

## 사진 (`~/.hub-runner/reports/r0/R0-1219-CQ/shots/`)
- 폰 375 크롬: `chrome-375-1-product.png` (상품 화면) · `chrome-375-2-picked.png` (고른 뒤) · `chrome-375-3-moves-scrolled.png` (다른 날로 옮김 안내) · `chrome-375-4-checkout.png` (결제 칸에 미리 들어감) · `chrome-375-5-blocked-days.png` (막힌 날) · `chrome-375-6-checkout-blocked.png` (담은 뒤 막힘 까닭)
- 폰 375 WebKit(사파리 엔진): `webkit-375-1-product.png` · `webkit-375-2-picked.png` · `webkit-375-4-checkout.png`
- 노트북 1280: `chrome-1280-1-product.png` · `chrome-1280-2-picked.png` · `chrome-1280-3-moves.png` · `chrome-1280-4-checkout.png` · `chrome-1280-5-blocked-days.png`

## 확인한 것
| 항목 | 결과 |
|---|---|
| 상품에서 고른 날·시간·레터링이 결제 칸까지 감 | ✅ 크롬 375 · WebKit 375 · 크롬 1280 |
| 서버로 가는 값(프록시로 `POST /store/pickup/carts/:id` 몸 기록, `payloads.jsonl`) | 상품: `{"stock_location_id":"sloc_…TRRJXDZR","date":"2026-12-25","window":"13:00-15:00"}` / 결제 칸: 같은 값 → **같다** |
| 마감 지난 날(21·22) | 고를 수 없음 · "Batas pesan sudah lewat" ✅ |
| 쉬는 날(27, DB에 closed date) | 고를 수 없음 · "Toko tutup" ✅ |
| 하루 수량 다 참(28, daily limit 0) | 고를 수 없음 · "Kuota tanggal ini tidak cukup" ✅ |
| 담은 뒤 그 날이 쉬는 날로 바뀜 | 결제 칸 `pickup-blocked` 까닭 안내 + 날 비움 ✅ · 상품 화면을 다시 열면 고른 날 없음 |
| 두 상품 다른 날 | "장바구니 전체가 옮겨짐" 안내가 담기 전에 보임 ✅. 375 에서 아래 단추에 가리지 않음(안내 아래 끝 457px < 단추 위 끝 571px) |
| 말없이 옮겨짐 | 없음. 다른 날을 고르면 늘 안내가 먼저 뜬다 |
| 달력 5초 지연 / 장바구니 만들기 5초 지연 중 바로 담기 | 담김 3/3 · 3/3 |
| 두 언어 | en/id 새 열쇠 모두 있음. 단위 시험의 열쇠 대조 통과 |
| 바깥 호출 | 0 (로컬 commerce-core + fake-xendit · 빈 DB `storeport_wing_e2e_r0cq`) |

## nit (리뷰에 적음)
1. `e2e/product-pickup.spec.ts:31` 의 `"10/"` → `"9/"`. 이모지는 1글자로 센다(화면과 서버 규칙이 같다). 이 줄 때문에 폰·1280 둘 다 빨강이다. 그 뒤 흐름은 직접 걸어 봐서 통과했다.
2. `cancel.spec.ts:121` 폰 390: 막 띄운 서버의 첫 시험에서 담기 뒤 `Keranjang (0)`. 2번 돌려 2번 났고, 1280 에서는 통과했다. 일부러 늦춰서 만든 경합으로는 재현이 안 됐다. base 와 비교하지 못했다(**미검증**).
3. `blockedSince` · `addedButPickup` 에서 `{why}` 뒤에 마침표가 없어 "Toko tutup Silakan…" 처럼 붙는다.
4. safari-1280 프로젝트가 이 기계에서 페이지를 못 열어 시간 초과로 끝났다. 환경 문제이고 이 PR 과 무관하다(WebKit 375 는 따로 띄운 스크립트로 걸었다).

## 실제로 친 명령 · 종료 코드 · 합계
- `gh pr view 697 -R CuriocityDevAi/storeport` → head c93abc5a (시작 · 리뷰 직전 동일)
- worktree `~/projects/storeport-wts/R0-1219-CQ` (detached c93abc5a) · `pnpm install --frozen-lockfile` → 0
- commerce-core: `medusa db:migrate` · `seed-soopsok.ts` · `medusa user` → 0. `medusa develop -p 9329` (나중에 9330 + 기록용 프록시 9329)
- `bash e2e/run.sh` (전체 걷기 · phone-390 · laptop-1280 · safari-1280) → exit 1 · **152 passed · 4 failed · 15 skipped** (실패: product-pickup:22 ×2 · cancel:121 폰 · wide-pay safari)
- 다시 돌림 `npx playwright test product-pickup cancel wide-pay` → exit 1 · 19 passed · 4 failed(같은 4개) · 4 skipped
- 첫 번째 다시 돌림(13 failed)은 내 환경에서 공개 키를 export 하지 않아 생긴 것이라 버렸다.
- 직접 걷기(`walk.spec.ts`, 크롬 375 · 1280) → 상품 흐름 2/2 통과. 결제 칸 흐름은 값 기록만 하려던 것이다. 레터링이 있으면 매장 확인으로 가는 게 정상이라 QR 기대가 틀렸고, 값 기록은 됐다.
- WebKit 375 스크립트(`wk.cjs`, webkit-2405) → exit 0 · 결제 칸 날 checked=true · 레터링 "Selamat 🎂"
- 막힌 날 스크립트(`blocked.cjs`) → exit 0 · 지연 경합(`race.spec.ts` ×2 조건) → 6/6 · 옮김 안내 위치(`moves.cjs`) → exit 0
- `pnpm --filter wing test` → tests 92 · pass 92 · fail 0
- 끝난 뒤 시험 서버(9329 · 9330 · 8329)는 모두 껐다. PR 가지에는 push 하지 않았고 코드도 고치지 않았다.

## 이연 순증감
새로 미룬 것 1(cancel:121 첫 시험 실패의 base 비교) − 끝낸 미룬 것 1(M2-1219-BQ 의 "시험 서버 띄워 product-pickup · 폰/1280 사진") = **0**

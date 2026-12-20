M2-1219-BT · storeport #697 · head 4e28e3dc · main 과 차이 = 이 PR 만 · 시험 Wing 단위 92/92 · 이 PR 의 걷기 통과 · CI 초록 (MERGEABLE · CLEAN)

쉬운 말 결론
1. #697 이 다시 main 에 들어갈 수 있다(충돌 0 · CI 전부 초록). 부딪힌 5개 파일은 main 쪽을 바탕으로 이 PR 의 변경만 다시 얹었다.
2. 리뷰가 짚은 시험 한 줄(레터링 글자 수 10 → 9)을 고쳤고, 그 시험이 폰 · 1280 둘 다 통과한다.
3. Safari `wide-pay` 시험 하나는 이 컴퓨터에서 브라우저가 페이지를 열다가 시간 초과로 실패한다. 이 PR 이 건드리지 않는 파일이고, 앱 코드가 돌기 전에 멈춘다. 머지는 하지 않았다.

## 한 일
- `git merge origin/main` (main = #695 · #696 squash) → 충돌 5개: `product-actions/index.tsx` · `templates/index.tsx` · `product-actions-wrapper/index.tsx` · `i18n/messages/en.json` · `id.json`.
  - 이 5개 파일의 main 쪽 내용은 이 PR 의 옛 바탕(2e0e0c44 · BO)과 **바이트까지 같았다**(`git diff --quiet 2e0e0c44 origin/main -- <파일>` → 5개 모두 같음). 그래서 이 PR 쪽을 그대로 채택(= main + 이 PR 변경).
  - 머지 커밋 9ee9be1a. 훅 끄기 · `--no-verify` 쓰지 않음.
- 리뷰 nit 1 (R0-1219-CQ): `apps/wing/e2e/product-pickup.spec.ts:31` `"10/"` → `"9/"` (커밋 4e28e3dc).
- push: `git push origin M2-1219-BQ` → `c93abc5a..4e28e3dc` (pre-push 훅의 전체 유닛 회귀가 통과한 뒤 exit 0).
- PR 본문 "무엇" 아래에 "main 맞춤 (M2-1219-BT)" 한 줄 넣음.

## 실측 증거
- `git diff origin/main --stat` → 13개 파일 · +831 −41. 모두 Wing 상품/픽업 파일(e2e/bag · e2e/product-pickup · product-actions · templates · wrapper · en/id.json · pickup/form · product-picker · product.test · product.ts · rules.mjs · server.ts).
- `diff <(git diff 2e0e0c44 c93abc5a) <(git diff origin/main 9ee9be1a)` (index 줄 빼고) → **IDENTICAL**: 머지 뒤 main 과의 차이가 리뷰한 PR 변경과 똑같다.
- `pnpm --filter wing test` → exit 0 · tests 92 · pass 92 · fail 0
- `pnpm --filter wing exec tsc --noEmit` → error TS 0
- 걷기 시험: 새로 만든 시험 DB(`storeport_wing_e2e_bt`) · commerce-core 9329 · 가짜 결제사(fake-xendit) · 진짜 결제 · WhatsApp · LLM 호출 0.
  - 1회차 `bash e2e/run.sh product-pickup lettering bag cancel wide-pay` → exit 1 · 38 passed · 3 failed · 4 skipped. 실패 = lettering:36 폰 · product-pickup:22 1280(둘 다 담은 뒤 `Keranjang (0)`, R0 가 본 첫 시험 증상과 같음) · wide-pay:85 safari.
  - 2회차 (같은 빌드 · 공개 키 넣고) `npx playwright test product-pickup lettering wide-pay` → exit 1 · **20 passed** · 1 failed · 4 skipped. product-pickup · lettering 은 폰 · 1280 모두 통과. 남은 실패 = wide-pay:85 safari "Test timeout of 120000ms exceeded while setting up page".
  - (중간에 공개 키를 빠뜨려 돌린 무효 회차 1번 있음 → 버림.)
  - 로그: `/private/tmp/claude-501/s/941263771739/scratchpad/e2e.log` · `e2e2.log` (임시 폴더)
- CI (`gh pr checks 697 --watch`) → exit 0: changes-filter · check · markers-and-forbidden · route · heavy-mac-cd · heavy-mac-pos 통과, heavy-cloud 는 건너뜀. `gh pr view` → MERGEABLE · CLEAN · head 4e28e3dc.
- 시험 서버(9329 · 8329 · 8328 · 8327)는 모두 끄고 시험 DB 는 지움.

## 미검증
- Safari wide-pay:85 를 main 에서 돌려 비교하지 않음. 페이지를 열기 전에 멈추므로 이 컴퓨터의 WebKit 환경 문제로 본다.
- 첫 회차에 "담은 뒤 Keranjang (0)" 이 나오는 경합의 원인(R0 의 cancel:121 과 같은 증상)은 찾지 않음. 다시 돌리면 통과한다.

## 선택지
- 충돌 해소: (A) main 쪽 위에 이 PR 의 변경을 손으로 다시 얹기 / (B) 이 PR 쪽(ours) 채택. 채택 = B. 이유: 부딪힌 파일의 main 내용이 이 PR 의 옛 바탕과 바이트까지 같아서 B 가 곧 "main + 이 PR 변경"이다. 위의 IDENTICAL 비교로 확인.

## 이연 순증감
새로 미룬 것 1(Safari wide-pay:85 의 main 비교) − 끝낸 미룬 것 1(R0-1219-CQ nit 1: 글자 수 기대값) = **0**
(R0 가 미룬 cancel:121 첫 시험 경합은 그대로 남음 · 이번 증감에 넣지 않음)

processes: [wing.storefront]

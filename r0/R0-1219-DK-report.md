R0-1219-DK · storeport #717 APPROVE · blocker 0 nit 4 · 본 head e109c9c0c5a2e1c68d98d12b316da9247fba68c7

## 쉬운 말 결론
1. **정말 되나**: 된다. 새 DB 에 시험 상품을 넣고 Wing 을 켜 보니 상품 6개에 모두 그림이 나왔다. 사진을 지운 상품은 흰 칸 대신 이름 첫 글자가 나온다.
2. **안전한가**: 그렇다. 상품 그림은 모두 직접 그린 것이고 작다(목록 화면 전체 35KB). 깨진 그림 · 화면 오류 · 바깥 호출은 0 이었다.
3. **머지해도 되나**: 된다. 단, 리뷰 시점에 CI `heavy-mac-pos` 가 아직 돌고 있었으니 초록을 보고 머지한다.

## Kyu 확인 항목
- [ ] Wing 상품: 머지 뒤 `ds wing on` 을 새로 켜고 폰에서 상품 목록과 상품 화면에 그림이 보이는지.

## 요구가 다 들어갔나 (만든 허브가 리포트 없이 멈춘 건)
빠진 것 없음.

| 요구 | 결과 |
| --- | --- |
| 상품마다 그림 1~2장 | 6종 · 11장. 글자 · 로고 · 바깥 주소 없음 |
| 사진 없는 상품 모양 | 목록 · 상품 · 장바구니에 첫 글자 |
| 새로 켤 때 들어가는지 | 새 DB 에 6종 모두 들어가고 손님용 API 로도 나옴 |
| 폰 스샷 | PR 에 5장 |

## nit (머지를 막지 않음)
1. PR 스샷 한 장(`m3-1219-bv-no-photo-menu-390.jpg`)의 Custom Cake 칸은 **가게가 준 실제 사진**이다. 시드에는 없다. 원본은 비공개 리포 main 에 이미 있고(`docs/design/wing-20261220/photos/cake.jpg`), 그 README 가 설계심 · 시안 사용을 허용해서 blocker 로 보지 않았다.
2. 상품이 모두 사진이 없으면 첫 화면의 큰 아치는 여전히 빈 칸이다.
3. 주문 내역 등 옛 `Thumbnail` 부품은 첫 글자가 아니라 예전 대체 그림을 쓴다(코드로 확인).
4. 시험 상품의 링크 미리보기 그림 주소(`og:image`)가 5KB `data:` 주소라 미리보기에 안 나올 수 있다. 매니저가 올린 사진에는 영향 없다.

## 리뷰 주소
- https://github.com/CuriocityDevAi/storeport/pull/717#pullrequestreview-6436580192
- 올리기 전 리포 이름과 PR 번호, 올린 뒤 주소가 `storeport/pull/717` 인 것을 확인. COMMENT 리뷰이고 첫 줄이 `판정: APPROVE`.

## 실제로 친 명령 (따로 띄운 Postgres 18788 · commerce 18786 · Wing 18787)
| 명령 | 종료 코드 · 결과 |
| --- | --- |
| `pnpm install --frozen-lockfile --prefer-offline --filter "wing..." --filter "commerce-core..."` | 0 |
| `pnpm run build` (commerce-core) | 0 |
| `medusa db:migrate` | 0 |
| `medusa exec ./src/scripts/seed-soopsok.ts` | 0 · 상품 6종 |
| `node apps/wing/e2e/setup-backend.mjs` | 0 |
| `next build` (Wing) | 0 |
| `jest seed-photos` | 0 · 8/8 |
| `pnpm test` (Wing) | 0 · 121/121 |
| Playwright 390 · 1280 × 화면 4개 | 깨진 그림 0 · 콘솔 오류 0 · 바깥 호출 0 |
| 사진을 모두 지운 뒤 390 화면 3개 | 목록 6개 모두 첫 글자 |

- 시험 합계: 129 통과 · 실패 0.
- 진짜 AI · 결제 · 메시지 호출 0. 결제는 가짜 결제사 파일로 띄웠고 상담봇은 띄우지 않았다.
- 시험 서버 · DB 는 끄고 리뷰용 워크트리는 지웠다. 코드 수정 · push 0.

## 미검증
- `ds wing on` 자체. 같은 단계를 손으로 돌려 확인했다.
- commerce-core 전체 단위 시험은 다시 돌리지 않았다(이번 PR 의 시험만 돌림).
- 매니저가 올린 사진이 그대로 보이는지는 PR 스샷과 코드로만 확인했다.
- CI `heavy-mac-pos` 의 최종 결과.

## 참고
- POS · Wing 한 DB 설계심(`one-shop`)은 이 시드 상품을 지우고 제 상품을 쓴다. 거기서 케이크 2종은 사진이 없으므로 이 PR 뒤에는 첫 글자로 보인다(설정 파일로 확인, 켜 보지는 않음).

## 이연 순증감
0 (새로 미룬 것 0 − 끝낸 것 0). nit 4개는 일감으로 만들지 않았다.

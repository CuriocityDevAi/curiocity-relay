M1-1219-EO · storeport #794 APPROVE · blocker 0 nit 5 · 본 head 09252e7ac158d147b6b06004b883715764d91a6b

**쉬운 말 결론**
1. 된다. Wing 에서 보고 있는 상품을 "이거 얼마예요?"라고 물으면 화면과 같은 값 · 같은 품절로 답한다(가짜 AI 로 확인 · 진짜 AI 는 미검증).
2. 안전하다. 손님이 상품 이름표를 고쳐 보내도 그 값은 답에 나오지 않고, 상품 서버가 멈추면 지어내지 않고 사람에게 넘긴다.
3. 머지해도 된다. relay 는 고칠 것이 없고, 머지된 뒤 `ds wing on` 으로 켜면 이 연결로 뜬다.

- **리뷰**: https://github.com/CuriocityDevAi/storeport/pull/794#pullrequestreview-6506780772 (주소가 `storeport/pull/794` 인 것을 확인). 같은 계정이라 승인이 막혀 COMMENT 로 올렸고 첫 줄이 `판정: APPROVE` 다. 올린 뒤 nit 1 의 수량을 잘못 적은 것을 찾아 본문을 고쳤다.
- **Kyu 확인 항목(상담봇)**: 머지된 뒤 `ds wing on` 으로 켜고 아래 다섯을 물어본다. `ds on`(전부)에는 상담봇이 없다.

## Kyu 가 물어볼 글 다섯
화면의 상품 이름과 모두 맞다(영어 화면 기준).

| # | 화면 | 글 | 나와야 할 답 | 가짜 AI 로 해 본 결과 |
| --- | --- | --- | --- | --- |
| 1 | Chocolate Cake (Whole) | 이거 얼마예요? | Rp 350.000 | 같음 |
| 2 | Coffee Latte 에서 Iced 고름 | How much is this? | Iced, Rp 32.000 | 같음 |
| 3 | 아무 상품 | Is the Cheese Bread available? | 있다 · Rp 25.000 | 같음. 품절로 바꾸면 없다고 함 |
| 4 | Custom Cake | Berapa harga yang Medium? | Rp 750.000 | **사람에게 넘김**. 진짜 AI 가 답해야 하는 글이라 미검증 |
| 5 | 아무 화면 | 토요일 몇 시에 열어요? | 직원에게 넘김 | 같음 |

4번이 직원에게 넘어가면, Medium 을 고른 뒤 "이거 얼마예요?"로 물으면 Rp 750.000 이 나온다.

## [REQ] 답
1. **여섯 상품**: 390 · 1280 에서 물음 둘씩, 답 24개가 모두 화면과 같다.
2. **이름표 고치기**: 없는 상품, `Rp 1.000`, 다른 상품의 옵션, `../regions` 를 넣어도 보낸 값은 나오지 않는다. 모르는 상품이면 메뉴 전체를 말한다. 값 칸을 더하거나 다른 가게로 보내면 거절(400).
3. **옵션 · 품절 · 바뀐 값**: Iced 만 품절이면 Iced 는 없고 Hot 은 있다고 한다. 350.000 → 399.000 으로 바꾸면 화면과 봇이 같이 바뀐다.
4. **상품 서버가 멈춤**: 프로세스를 얼리고 다섯 번 물었고 모두 사람에게 갔다. 11–20초 걸렸다. 조금 느린 경우는 따로 재지 않았다.
5. **`ds wing on`**: `ds.sh` → `sim-up.mjs`(사람이 켬) → `stack.mjs` → `boot/run.mjs` → `boot.json` 의 ask 단계 → `serve-admin.ts` → `shopFromEnv` 까지 읽었다. 상품 서버 주소와 공개 열쇠가 넘어간다. 이 맥에는 AI 열쇠 파일이 있고 권한도 600 이라 사람이 켜면 진짜 AI 로 뜬다. `ds wing on` 자체는 실행하지 않았고, 같은 `boot.json` 을 임시 포트로 띄웠다.
6. **글 다섯**: 위 표.

## Nit
1. 고른 픽업 날의 수량이 다 차면 화면은 품절인데 봇은 있다고 할 수 있다. 설계심에서는 치즈빵만 하루 2개라 같은 날 2개를 주문하면 볼 수 있다(코드로 읽음). 날짜를 고르기 전의 재고는 맞아서 blocker 로 보지 않았다. 실제 가게에 켜기 전에는 고쳐야 한다.
2. `Custom Cake (Medium 20 cm)` 처럼 옵션 이름을 다 적으면 20 을 20개로 세어 사람에게 보낸다.
3. 상품 서버가 멈췄을 때 넘기기까지 오래 걸린다(4번).
4. 영어 화면에서 크기를 물으면 상품 이름이 인니어로 나온다(전부터 그랬다).
5. PR 본문의 `check:pr` 결과가 "다시 돌리는 중"으로 남아 있다.

## 돌린 것
| 명령 | 종료 코드 | 결과 |
| --- | --- | --- |
| `node sim/core/boot/run.mjs --recipe sim/apps/wing/boot.json --ref 09252e7a…` (임시 HOME · 포트 8684–8691) | 0 | 뜸. 끝나고 다 내렸고 포트가 빈 것을 확인 |
| `node ui.mjs base` (Playwright) | 0 | 답 24개가 화면과 같음 |
| `node ui.mjs changed` · `t1` · `t2` · `t3` · `t4.mjs` | 따로 적지 않음 | 끝까지 돌았고 위 결과대로 |
| `npx vitest run` (shop-products · product-detail · web-chat · web-chat-postgres · facts-bundle · 한 번에 하나) | 0 | 5개 파일 · 183개 통과 · 실패 0 |
| `node --test` (Wing `ask.test.mjs` · `answer-window.test.mjs`) | 따로 적지 않음 | 72개 통과 · 실패 0 |
| `gh pr checks 794` | 따로 적지 않음 | 실패 0 · heavy-cloud 2개 건너뜀 · main 과 충돌 없음 |

- 봇 단 설정을 진짜 AI 때와 같게 하려고 내 임시 사본의 `serve-admin.ts` 한 줄을 바꿔 띄웠다. 시험은 원래 코드로 되돌리고 돌렸다.
- 진짜 AI · WhatsApp · 결제 호출 0. 코드 수정 · push 없음. 상시 설계심과 남의 프로세스는 건드리지 않았다.
- 스샷 · 로그(이 맥의 임시 폴더라 지워질 수 있다): `/private/tmp/claude-501/s/766185325778/scratchpad/shots` · `/private/tmp/claude-501/s/766185325778/scratchpad/boot.log` · `/private/tmp/claude-501/s/766185325778/scratchpad/vitest.log`

## 미검증
- 진짜 AI 의 답(4번 글 포함).
- 두뇌 전체 시험은 다시 돌리지 않았다(PR 에 적힌 2,919개 통과와 CI 초록으로 갈음).
- 픽업 날 수량이 다 찬 경우(nit 1)는 직접 해 보지 않았다.

## 이연 순증감: 0
- 새로 미룬 것 1: 고른 픽업 날의 수량을 봇이 알게 하기(nit 1).
- 끝낸 것 1: M1-1219-EJ 가 미룬 "Wing 설계심의 봇 상품과 화면 상품 맞추기"(이 PR 이 머지되면).

R0-1219-HL · storeport #827 APPROVE · blocker 0 nit 4 · 본 head 51384cbdc02a51e760359ca2d36852543d3819f8

🔴 묶음 `OKE-1226-E-bundle`(head `ca1a34f7cb5a893fd216eda651c1298e485ae704`)은 CHANGES · blocker 1. 고칠 줄은 한 곳이고 #827 리뷰에 적었다.

## 쉬운 말 결론

1. **정말 되나**: 이미 낸 상품은 새 주문에 다시 들지 않았고, 직원 단추도 답 하나만 적는다. 다만 묶음의 결제 화면에, 매장이 올린 값을 손님에게 말해 주지 않는 길이 하나 남아 있다.
2. **안전한가**: 두 번 내게 되는 새 길이나 직원 아닌 사람의 답이 적히는 길은 찾지 못했다. 돌린 기존 시험은 모두 초록이다.
3. **머지해도 되나**: #826 · #827 · #825 는 된다. 묶음은 그 한 곳을 고친 뒤에 된다. 고침은 돌려서 확인했다.

## 항목마다 판정

| 항목 | 본 head | 판정 | blocker | nit |
| --- | --- | --- | --- | --- |
| #826 결제된 주문서 닫기 | `166a2a7ed787bb5473af35d4f9d680a0f600062d` | APPROVE | 0 | 2 |
| #827 직원 단추 | `51384cbdc02a51e760359ca2d36852543d3819f8` | APPROVE | 0 | 4 |
| #825 의 #823 위 차이 (거절 화면) | `cd90986412be2dac567ddce521353707b6d63366` | APPROVE | 0 | 0 |
| 오케가 고친 줄 | `ca1a34f7cb5a893fd216eda651c1298e485ae704` | CHANGES | 1 | 2 |

- 지시서에 #827 의 가지와 head 로 적힌 `M2-1219-FN` · `ca1a34f7` 은 실제와 다르다. #827 의 가지는 `M1-1219-FN`(`51384cbd`)이고, `ca1a34f7` 은 묶음의 head 다. PR 은 각자의 head 로, 고친 줄은 묶음 head 로 봤다.
- 먼저 읽을 것으로 적힌 `queue/ok/OKE-1226-E-bundle.md` 와 그 리포트는 이 컴퓨터의 relay 에 없어 못 읽었다. PR 본문과 커밋으로 봤다.

## 오케가 할 일

1. 묶음의 `apps/wing/src/wing/pickup/checkout.tsx` 를 #827 리뷰의 줄로 고친다. 고친 뒤 그 줄만 좁게 보면 된다.
2. #827 을 상담봇에 잇기 전에(M0) 리뷰의 nit 1 · 2 를 고친다: 서버 답이 늦으면 손님이 답을 못 듣는 것 · 직원이 잘못 친 값을 알 길이 없는 것.
3. 묶음에 전체 CI 를 돌린다. 리뷰할 때 묶음 가지에 돈 CI 가 없었다.

## 리뷰 주소 (올린 뒤 다시 확인함)

- https://github.com/CuriocityDevAi/storeport/pull/827#pullrequestreview-6510664790
- https://github.com/CuriocityDevAi/storeport/pull/826#pullrequestreview-6510633177

같은 계정이라 COMMENT 리뷰이고, 본문 첫 줄이 `판정: APPROVE` 다.

## 돌린 것 (묶음 head · 시험은 한 번에 하나씩)

| 명령 | 종료 코드 | 결과 |
| --- | --- | --- |
| 두뇌 `vitest run` order-talk · paid · order-book · verdict · staff-phone · customer-phone | 0 | 161 통과 |
| Wing `npm test` | 0 | 205 통과 |
| `bash scripts/it.sh r0-1219-ha-paid-notices` | 0 | 7 통과 |
| `bash scripts/it.sh r0-1219-hc` | 0 | 12 통과 |
| `playwright test store-check.spec` 390 | 적어 두지 않음 | 9 통과 · 실패 0 |
| 같은 것, 고침을 넣고 다시 빌드한 뒤 | 적어 두지 않음 | 9 통과 · 실패 0 |
| `node --test scripts/changed-packages.test.mjs` | 적어 두지 않음 | 9 통과 · 실패 0 |
| 타입 검사 두뇌 · Wing | 두뇌 0 · Wing 은 오류 줄 0 | 오류 0 |

- Wing 타입 검사는 빌드 전에는 `logo.svg` 형식 파일이 없어 오류 1 이었고, 빌드 뒤 0 이 됐다.
- 확인용 시험(두뇌 13개 · Wing 걷기 2개)을 따로 만들어 돌렸고 커밋하지 않았다. blocker 는 Wing 걷기로, nit 가운데 셋은 두뇌 시험으로 재현했다.
- 진짜 AI · 결제 · WhatsApp 호출 0. 시험 서버는 9391 · 8471 에 새 DB 로 띄웠다가 껐고, DB 도 지웠다. 상시 설계심과 실채널은 건드리지 않았다.
- PR 가지에 push 0 · 코드 수정 0. 시험 삼아 넣은 고침은 되돌렸다. 워크트리 `storeport-wts/R0-1219-HL` 은 깨끗한 채로 남아 있다.

## 미검증

- 1280 폭 걷기 · `chat-to-order.sh` 재실행 · lint
- 직원 단추를 진짜 주문 서버와 이어서 걷기
- 전체 CI

## 이연 순증감

+8 (새로 미룬 nit 8 − 끝낸 미룬 것 0)

Kyu 확인 항목: 상담봇

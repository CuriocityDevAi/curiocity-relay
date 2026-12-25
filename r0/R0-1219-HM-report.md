R0-1219-HM · storeport #829 APPROVE · blocker 0 nit 1 · 본 head acc1d269f3bd40e1b90e3eb4b0321db25801412f

## 쉬운 말 결론

1. **정말 되나**: 된다. 매장이 값을 올린 것을 못 본 손님이 장바구니에서 수량을 바꾸고 결제로 가면, 이제 새 합계를 알려 준다.
2. **안전한가**: 고친 것은 그 줄과 시험 하나뿐이고, main 을 합치며 지워진 것도 없다. 매장 확인 걷기 시험은 새 것까지 10개 모두 통과했다.
3. **머지해도 되나**: 된다. 볼 때 무거운 CI 가 아직 도는 중이었으니 다 초록이 된 뒤에 한다.

## 물어본 것

| 항목 | 결과 |
| --- | --- |
| `checkout.tsx` 의 고친 줄이 적어 준 것과 같은가 | 같다. 바뀐 파일은 이것과 `store-check.spec.ts` 둘 |
| main 을 합친 커밋이 지운 것이 있나 | 없다. 합치기 전후의 내용이 같고, #812 의 끝 커밋은 이미 묶음에 들어 있다 |
| CI | 볼 때 `check` · `route` · `markers-and-forbidden` 초록 · `heavy-mac-*` 도는 중 |

- 지시서에는 가지가 `M2-1219-FO` 로도 적혀 있는데, #829 의 실제 가지는 `OKE-1226-E-bundle` 이다. head 는 지시서와 같다.
- 먼저 읽을 것으로 적힌 `queue/ok/OKE-1226-E-bundle.md` 와 그 리포트는 relay main 에 없어 못 읽었다. PR 본문과 커밋으로 봤다.

## 오케가 할 일

1. CI 가 다 초록이 되면 머지한다.
2. 직원 단추를 상담봇에 잇기 전에(M0) 리뷰의 nit 1 을 고친다. 내가 적어 준 줄에 남은 드문 빈틈이고, 한 단어만 바꾸면 된다. 지금은 그 길로 가는 화면이 없어 blocker 로 보지 않았다.

## 리뷰 주소 (올린 뒤 다시 확인함)

- https://github.com/CuriocityDevAi/storeport/pull/829#pullrequestreview-6510759312

같은 계정이라 COMMENT 리뷰이고, 본문 첫 줄이 `판정: APPROVE` 다.

## 돌린 것 (시험은 한 번에 하나씩)

| 명령 | 종료 코드 | 결과 |
| --- | --- | --- |
| `npx playwright test --config e2e/zz-hm.config.ts zz-hm.spec store-check.spec` (390) | 0 | 14 통과 (원래 시험 10 · 확인용 4) |
| 같은 것 `-g "HM\|바꾸"`, nit 의 고침을 넣고 다시 빌드한 뒤 | 0 | 10 통과 (원래 시험 6 · 확인용 4) |
| Wing `npx tsc --noEmit` | 0 | 오류 0 |
| `npx prettier --check` 바뀐 두 파일 | 0 | 통과 |
| `npx eslint src/wing/pickup/checkout.tsx` | 2 | 설정 파일을 못 찾아 검사가 돌지 않음 |

- 확인용 시험은 값만 찍어 본 것이라, 통과 수가 아니라 찍힌 글로 판정했다.
- 진짜 AI · 결제 · WhatsApp 호출 0 · 바깥 호출 기록 0.
- 시험 서버는 9391 · 8471 에 새 DB 로 띄웠다가 껐고 DB 도 지웠다. 상시 설계심과 실채널은 건드리지 않았다.
- PR 가지에 push 0 · 커밋 0. 시험 삼아 넣은 고침은 되돌렸다. 앞 리뷰에서 만든 워크트리 `storeport-wts/R0-1219-HL` 을 다시 썼고, 깨끗한 채로 남아 있다.

## 미검증

- 1280 폭 걷기 · lint · 전체 CI
- nit 의 고침을 넣은 뒤의 `store-check.spec` 나머지 4개

## 이연 순증감

+1 (새로 미룬 nit 1 − 끝낸 미룬 것 0)

Kyu 확인 항목: Wing

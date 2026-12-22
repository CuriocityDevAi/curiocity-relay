R0-1219-EN · relay #409 APPROVE · blocker 0 nit 1 · 범용 5항 통과 1/해당 없음 4 (빠짐 0) · 본 head 3789ae5e4d03dc5a48b9105ecb1a9ae3b30d36cf

**쉬운 말 결론**
1. 정말 되나: 설정은 맞다. 상담봇이 상품 서버 주소와 공개 열쇠를 제대로 받아 상품을 읽는다. 🔴 다만 이것만 머지해서는 폰에서 크기 답이 아직 안 나온다. storeport #752 머지와 시험 상품에 크기 값 넣기가 더 필요하다.
2. 안전한가: 열쇠가 비어도 상담봇은 죽지 않고 상품 읽기만 꺼진다. 새로 적힌 비밀값 · 가게 이름은 없고, 기존 시험은 모두 초록이다.
3. 머지해도 되나: 된다. #752 보다 먼저 머지해도 된다(#752 없는 봇이 두 값을 무시하는 것은 M2 리포트의 확인이고, 여기서 다시 돌리지는 않았다).

## 리뷰 주소
- https://github.com/CuriocityDevAi/curiocity-relay/pull/409#pullrequestreview-6458012577
- 올리기 전 리포 이름 · PR 번호 · head 를 다시 확인했고, 올린 뒤 주소가 `curiocity-relay/pull/409` 임을 확인했다.
- 같은 계정이라 승인이 막혀 COMMENT 리뷰로 올렸다. 본문 첫 줄 `판정: APPROVE`.

## [REQ] 결과
1. **pk 순서 — 맞음.** `pk` 는 `vars` 의 고정값이라 모든 단계보다 먼저 정해진다. 단계는 `commerce > stores > same-key > names > … > ask > wing` 순서이고, `names` 가 같은 `pk` 로 상품 서버 답을 확인한 뒤 상담봇이 뜬다.
2. **방어 줄 — 맞음.** 셸 문법 검사 통과(sh · dash). 실제로 돌린 결과:

| 경우 | 결과 |
|---|---|
| 그대로 | 뜬다 · 상품을 읽는다 · 서버가 받은 열쇠 = `pk` |
| 열쇠 빔 | 뜬다 · 상품 읽기만 꺼진다 |
| 열쇠 빔 + 방어 줄 제거 | 봇이 죽고 빈 자리(404)가 답한다 → 방어가 필요하다 |

   봇 자리에는 #752(`e929c6f3`)의 실제 `product-server.ts` 를 부르는 작은 대역을, 상품 서버 자리에는 가짜를 썼다.
3. **비밀값 · 가게 이름 — 새로 적힌 것 없음.** 열쇠는 main 에 이미 있던 지어낸 공개 키를 가리킨다.

## nit
1. 두 값이 `ask` 에 있는지 · `same-key` 가 `ask` 보다 앞인지 · 빈 열쇠에도 뜨는지 보는 시험이 `sim/verify/wing-ask.test.mjs` 에 있으면 좋겠다.

## 친 명령 · 종료 코드
| 명령 | 결과 |
|---|---|
| `node --test sim/verify/wing-ask.test.mjs` | 종료 0 · 6/6 |
| `cd sim && npm run test:unit` | 종료 0 · 파일 65개 · 849개 · 문제 0건 |
| `ask` 단계 재현 스크립트(임시 포트 · 3경우) | 종료 0 · `checkRecipe` 문제 0 |
| `sh -n` · `dash -n` (시작 줄) | 종료 0 · 0 |
| `bash scripts/sim-charter-check.sh --mode report` | 합계 36 (main 36 은 PR 이 적은 값 · 여기서 main 은 안 돌림) |
| `git merge-tree --write-tree HEAD origin/main` | 종료 0 · 충돌 없음 |

- PR CI: charter · dup-gate · sim-unit 초록 · sim-e2e 건너뜀.
- 진짜 AI · 결제 · 메시지 호출 0. 코드 수정 · push 0.

## 범용 5항
1~4 해당 없음(intake · 화면 · whereOf · 단계 사진을 건드리지 않음) · 5 통과(`sim/core` 와 `scripts` 변경 0 · 합계 36).

## 미검증
- 설계심 전체를 켠 화면 · 폰 · 진짜 상담봇 전체 · 진짜 Medusa.

## Kyu 확인
- 설계심: #752 와 #409 머지, 시험 상품에 크기 값 넣기가 끝난 뒤 설계심을 다시 켜고 폰에서 "how big is the size?" 를 물어 크기가 나오는지 본다.

## 이연 순증감
- 새로 미룬 것 0 − 끝낸 미룬 것 0 = **0** (nit 1 은 M2-1219-DB 리포트가 이미 미룬 것으로 센 항목)

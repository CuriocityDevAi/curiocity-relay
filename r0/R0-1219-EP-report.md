R0-1219-EP · relay #410 CHANGES · blocker 1 nit 1 · 범용 5항 통과 1/해당 없음 4 (빠짐 0) · 본 head 82c06025719cf85b7e2579a1cf9671b9d564ab23

**쉬운 말 결론**
1. 정말 되나: 된다. 시험 케이크에 지어낸 크기가 제대로 들어가고, 조각 케이크는 뜻한 대로 비어 있다.
2. 안전한가: 🔴 아직 아니다. 크기 넣기가 한 번이라도 실패하면(예: storeport 가 상품 이름을 바꿈) 설계심이 통째로 안 뜬다.
3. 머지해도 되나: 아직 안 된다. 한 줄만 고치면 된다. 고칠 줄은 리뷰에 적었고, 그 줄로 바꾸면 실패해도 부트가 계속되는 것을 확인했다.

**Kyu 확인 항목(설계심)**: 고침이 머지되고 설계심을 다시 켠 뒤, 폰에서 Chocolate Cake (Whole) 를 열고 "how big is the size?" 를 물으면 22 cm 라고 답하는지.

- 리뷰 주소(리포 · 번호 확인함): https://github.com/CuriocityDevAi/curiocity-relay/pull/410#pullrequestreview-6458688377
- 같은 계정이라 COMMENT 리뷰로 올리고 본문 첫 줄에 `판정: CHANGES` 를 적었다.

## blocker 1
`sim/apps/wing/boot.json` 의 `sizes` 단계. 부트 러너는 `run` 단계가 실패하면 전부 치우고 멈춘다. `"$@" || echo …` 로 감싸면 실패해도 크기 없이 뜬다.

## nit 1
PR 본문의 머지 순서가 옛것이다. storeport #752 는 이미 머지됐다.

## [REQ] 답
| 항목 | 결과 |
|---|---|
| 1. 실패 · 재실행 때 Wing 이 뜨나 | 🔴 안 뜬다(blocker 1). 문법 · 순서는 맞다. 두 번 돌려도 값은 안 겹친다 |
| 2. 지어낸 값인가 | 그렇다. 실제 값으로 보이는 것 없음. `SOOPSOK-` sku 는 storeport 시드의 것이고 soopsok 이름은 main 의 sim 파일에 이미 있다 |
| 3. 시험 | wing-ask 7/7 직접 · sim-unit 850/850 은 CI 기록으로 확인 |

## 실제로 돌린 것
부트 시험은 진짜 `sim/core/boot/run.mjs` + 이미 구운 Medusa(777bdbd) + 임시 DB, 포트 18385~18391. `products` · `sizes` 까지 진짜이고 Wing 자리는 작은 대역 서버다. 시드 파일은 777bdbd 와 storeport origin/main 이 같다.

| 명령 · 경우 | 종료 코드 | 결과 |
|---|---|---|
| `run.mjs --recipe …/ep-ok/boot.json` 정상 | 0 | READY · 값 5줄 맞음 |
| `…/ep-twice` 같은 단계 두 번 | 1 | `sizes.json options: 0 changed` · 안 뜸 |
| `…/ep-bad` sku 하나 틀림 | 1 | `sizes.json options: 2 changed` · 안 뜸 |
| `…/ep-fix-twice` 고침 + 두 번 | 0 | READY · 값 그대로 |
| `…/ep-fix-bad` 고침 + sku 틀림 | 0 | READY · 다섯 줄 모두 원래 값 |
| `node --test sim/verify/wing-ask.test.mjs` | 0 | 7/7 |
| 고친 복사본에서 wing-ask + 부트 러너 시험 | 0 | 19/19 |
| `bash scripts/sim-charter-check.sh --mode report` | 따로 안 적음 | 합계 36 (작성자 리포트의 main 값과 같음) |
| CI (이 head) | - | charter · dup-gate · sim-unit 초록 · sim-e2e 건너뜀 |

- 처음 두 부트는 내 시험 레시피의 값 순서가 틀려 종료 2 로 끝났고, 고쳐서 다시 돌렸다(PR 과 무관).
- 로그: `/private/tmp/claude-501/s/539064523547/scratchpad/ep-ok.log` 와 같은 폴더의 `ep-twice.log` · `ep-bad.log` · `ep-fix-twice.log` · `ep-fix-bad.log` (임시 폴더라 지워질 수 있음)
- 진짜 AI · WhatsApp · 결제 호출 0. 실채널 · 상시 서버 · Air 설치본에 쓰지 않음. 시험 포트에 남은 것 0. PR 가지에 push 하지 않음.

## 범용 5항
1~4 해당 없음(intake · 화면 · whereOf · 단계 사진을 건드리지 않음). 5 통과(`sim/core` · `scripts` 변경 0).

## 미검증
- 화면에서 장바구니 → 주문 끝까지. 작성자 리포트의 실측에 기댄다. 걷기 4번이 이름의 일부로 버튼을 찾는 것은 코드로 확인했다.
- Wing 까지 포함한 전체 부트 · 상담봇 답 · POS 화면 · Kyu 폰.

## 이연 순증감
새로 미룬 것 0 − 끝낸 미룬 것 0 = **0**

M2-1219-BG · relay #391 APPROVE · blocker 0 nit 3 · 범용 5항 통과 2/해당 없음 3 (빠짐 0) · 본 head bc8fa2286cdcff9760f53edb7efe495fa911f0c4

## 쉬운 말 결론
1. **정말 된다.** 번호와 금액이 똑같은 청구서 세 곳을 놓고 눌러도 누른 쪽에만 돈이 들어가고, 빠르게 두 번 눌러도 알림은 한 번이다.
2. **Wing 은 전과 똑같다.** 옛 코드와 같은 요청 140번을 견주니 다른 것이 0 이고, 진짜 Wing 으로 QR → 돈 냈어요 → 완료까지 인니어 · 영어 모두 됐다.
3. **머지해도 된다.** 다만 Wing 걷기 시험은 이 PR 과 상관없이 4개가 빨강이다. 화면 글이 바뀌었는데 시험 글이 옛것이라서다(아래에 고칠 줄).

**Kyu 확인 항목**: 없음(POS + Wing 한 화면에서 보임).

리뷰 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/391#pullrequestreview-6431536697
(리포와 번호를 올리기 전후로 확인. 같은 계정이라 GitHub 이 승인을 막아 COMMENT 로 올렸고 첫 줄이 `판정: APPROVE` 다)

## 덤: Wing 걷기 시험이 빨강인 까닭과 고칠 줄
카드에는 2개(1 · 2)로 적혔지만 **실제는 4개(1 · 2 · 3 · 5)** 다. storeport main `25a4e7a` 기준. 고칠 파일은 `sim/apps/wing/e2e/walks.json` 하나.

| 줄 | 지금 | 이렇게 | 까닭 |
| --- | --- | --- | --- |
| `vars.see_products` (7째 줄) | `Lihat produk` | `Pesan kue` | #679 가 첫 화면 단추 글을 바꿈. 1 · 3 · 5 가 여기서 멈춤 |
| `2-english` 의 `see_products` (75째 줄) | `See products` | `Reserve a cake` | 같음. 2 가 멈춤 |
| `pay-by-bank` 의 `done-order-number` (62째 줄) | `{ "see": "done-order-number", "has": "${soon}" }` | `{ "none": { "in": "qris-done", "text": "${soon}" } }`, `{ "see": "done-pickup-store", "has": "PIM 3" }`, `{ "see": "done-cancel-link" }` | #668 부터 완료 화면에 "확인 중" 대신 진짜 주문 번호(`PIM-26C1002` 꼴)가 나옴. 1 · 2 가 멈춤 |

임시 사본에서 이렇게 고치니 1 · 2 · 3 · 5 가 초록이다. 첫 화면 글만 고치면 1 은 완료 화면에서 다시 멈추므로 둘 다 고쳐야 한다. 리포의 파일은 고치지 않았다.

## nit (안 고쳐도 됨)
1. 한 곳이 멈춰 있으면 다른 곳을 누른 결과도 3초 늦게 보인다. 알림은 먼저 간다.
2. 두 출처를 거의 같이 누르면 먼저 누른 쪽의 결과 글이 약 6~8초 늦게 보일 수 있다. 알림 수는 맞다(늦는 시간은 코드로 읽음).
3. 주소와 열쇠를 읽는 `values` 파일은 하나다. 일감 4b 는 POS 와 Wing 의 값을 시작 기록 하나에 모아야 한다.

## 돌린 것
| 명령 | 결과 | 종료 |
| --- | --- | --- |
| `cd sim && npm run test:unit` | 789/789 · 문제 0 · 바닥 값 789 | 0 |
| `bash scripts/sim-charter-check.sh --mode report` | 합계 36(main 의 36 은 PR 본문 값이고 따로 재지 않음) | - |
| 견본 세 곳 + 크로뮴(`demo.mjs`) | 12개 다 맞음 · 폭 1000 / 390 / 240 넘침 0 · 화면 오류 0 | 0 |
| 하나짜리 Wing 설정 옛/새 대조(`same.mjs`) | 요청 140 · 다름 0 (누름 사이 5초) | 0 |
| 코드 네 군데 망가뜨리기(사본) | 네 번 다 빨강 | 1 ×4 |
| `SIM_UP_PORT=18796 SIM_CHANNEL=off node scripts/sim-up.mjs wing on` | 1분에 떴음 · 은행 프로세스가 이 가지의 코드인 것 확인 | 0 |
| `node sim/core/walk/run.mjs sim/apps/wing` (고치지 않은 시나리오) | 초록 2(4 · 6) · 빨강 4(1 · 2 · 3 · 5) | 1 |
| 같은 명령, 글을 고친 임시 사본 | 1: 41/41 · 2: 42/42 · 3: 33/33 · 5: 50/50 단계 초록 | 0 |
| DB 확인(두 바퀴 뒤) | 주문 2 · 결제 2 · 받은 돈 2건, 합계 Rp 39.600 | - |
| `git merge-tree HEAD origin/main` | 충돌 없음 | 0 |
| CI #391 | sim-unit · charter · dup-gate · toy/replay 초록 · sim-e2e 건너뜀 | - |
| `sim-up.mjs wing off` | 남은 프로세스 0 · 포트 0 | 0 |

로그 · 사진(이 맥의 임시 폴더): `/private/tmp/claude-501/s/749308217739/scratchpad/` 의 `unit.log` · `wing-on.log` · `walk-*.log` · `walk-f1/` · `walk-f2/` · `o2/three.png`

**미검증**: 진짜 POS 의 QR(일감 4b) · Safari · `sim-flow` 화면 시험 103개.

## 범용 5항
1. intake `app`: 해당 없음(채널에 쓰는 코드 없음).
2. 레인 수 무관: 통과. 출처 세 곳으로도 되고 가로 넘침 0.
3. `whereOf` 레인 3개: 해당 없음(안 건드림).
4. 단계 사진: 해당 없음(안 건드림).
5. 앱 이름 · 경로 금지: 통과. 코어 변경에 앱 이름 0 · charter 36.

## 알아 둘 것
- 첫 걷기는 리뷰용 워크트리에서 Playwright 를 못 찾아 종료 2 로 끝났다. 워크트리에 임시 링크를 걸어 다시 돌렸고 링크는 지웠다.
- 코드 수정 · 커밋 0. 실채널 · 8094/8095 에 쓴 것 0. 진짜 결제 · WhatsApp · LLM 호출 0. 러너 폴더는 읽기와 git fetch · 워크트리 만들기에만 썼다.
- 워크트리 `~/projects/curiocity-relay-wts/M2-1219-BG` 는 지워도 된다.

이연 순증감: +1 (새로 미룸 1: Wing 걷기 시험 글 고치기 − 끝낸 것 0)

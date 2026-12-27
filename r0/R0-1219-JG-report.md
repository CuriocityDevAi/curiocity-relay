R0-1219-JG · relay #437 APPROVE · blocker 0 nit 2 · 범용 5항 통과 1/해당 없음 4 (빠짐 0) · 본 head 05efb889483f1ff9cfe91291f9e554ac163f30c6

**쉬운 말 결론**
1. 정말 되나: 켜는 설정과 시험은 맞습니다. 다만 제가 `ds wing on` 으로 직접 켜서 폰으로 열어 보지는 않았습니다(만든 쪽은 복사본을 띄워 가입 · 번호 확인 · 로그인까지 걸었다고 적었습니다).
2. 안전한가: 회원 스위치는 시험 Wing 에만 들어갑니다. 가짜 확인 코드는 사내망 안에서만 보이고, 진짜 WhatsApp · 메일을 보내는 길은 찾지 못했습니다.
3. 머지해도 됩니다. 작은 지적 2개는 막는 것이 아닙니다.

**Kyu 확인 항목**: 설계심 — 머지 뒤 몇 분 지나 `ds wing on` 을 치고, 켜기 글의 "회원 로그인 켜짐(시험)" 주소를 엽니다. 번호는 0812-0000-0001 을 씁니다.

- 리뷰 주소(리포 · 번호 확인함): https://github.com/CuriocityDevAi/curiocity-relay/pull/437#pullrequestreview-6523248111 (같은 계정이라 COMMENT · 첫 줄 `판정: APPROVE`)
- 이연 순증감 **0** (새로 미룬 것 0 − 끝낸 것 0)

## 물음별 답
1. **다른 앱**: 스위치는 Wing 화면 서버의 환경에만 들어간다. 다른 앱의 레시피는 diff 에 없다. 앞단 길은 one-shop · talk-to-order 에도 하나 는다(nit 1).
2. **가짜 코드 주소**
   - 누가 여나: 사내망 기기만. 지금 Air 의 문은 443 하나(tailnet only)이고 8443 은 안 열려 있다. `sim-up.mjs` 는 인터넷에 열린 문이면 켜기를 거부한다.
   - 진짜 번호: 넣으면 그 번호의 가짜 코드도 보인다. 발송은 없다(nit 2).
   - 운영 Wing: 길과 발송기가 설계심 설정에만 있어 생기지 않는다.
3. **진짜 발송**: 코드로 읽어 확인. 코드 요청마다 발송기가 가짜로 갈아 끼워지고, 상품 서버 설정에 메일 · WhatsApp 을 보내는 부품이 없다. 바깥 통신을 재지는 않았다.
4. **머지 뒤**: Air 의 상시 relay 사본이 스스로 최신 main 을 받는다(`scripts/sim-always-on.sh` 의 `self_update_exec`). 지금도 02:09 커밋으로 따라오고 있다. 칠 것은 `ds wing on` 하나.

## nit
1. PR 설명과 `manifest.json` 은 `/__e2e` 가 다른 구성에서 "없는 주소" 라고 하는데 일부만 맞다. 확인 코드 주소는 404 지만, 가짜 결제 파일이 원래 가진 시험용 길은 200 으로 답한다. 시험 자료 · 사내망이라 안 막는다. 접두어를 `/__e2e/phone-code` 로 좁히면(두 곳) 설명대로 된다.
2. `docs/cmds.md` 에 "진짜 번호는 넣지 마세요" 한 줄.

## 실측 (Air · 시험은 한 번에 하나씩)
| 명령 | 종료 코드 | 결과 |
|---|---|---|
| `node --test --test-concurrency=1 sim/verify/wing-ask.test.mjs` | 0 | 20/20 |
| 〃 `sim/verify/answers-file.test.mjs` | 0 | 3/3 |
| 〃 `sim/core/front/__tests__/front.test.mjs` | 0 | 25/25 |
| 〃 `sim/tests/talk-to-order.test.mjs` | 0 | 5/5 |
| 〃 `sim/core/boot/__tests__/app-key.test.mjs` | 0 | 6/6 |
| 앞단 + storeport 가짜 파일 + 빈 서버(포트 18601~18604) | 0 | Wing 구성: 코드 주소 200 · 가짜 결제만 끼운 구성: 코드 주소 404, 시험용 길 200 |
| `bash scripts/sim-charter-check.sh --mode report` | 안 적음 | 합계 36 (PR 이 적은 main 값과 같음 · main 은 다시 안 잼) |

시험 합계 59/59. CI: charter · sim-unit · dup-gate 초록, sim-e2e 건너뜀. 진짜 AI · 결제 · 메시지 0.

**미검증**: 진짜 `ds wing on` 과 폰 열기 · one-shop / talk-to-order 통째로 띄우기 · 로그인한 채 담기(storeport #909 몫).

## 범용 5항
1 ~ 4 해당 없음(intake · 레인 · whereOf · 단계 사진을 안 건드림). 5 통과(`sim/core/**` · `scripts/sim-*` 변경 0 · 위반 합계 36).

상시 설계심과 켜져 있던 8392 · 8394 는 건드리지 않았다. 코드 수정 · push 0.

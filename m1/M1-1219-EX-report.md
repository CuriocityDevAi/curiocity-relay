M1-1219-EX · relay #428 APPROVE · blocker 0 nit 1 · 범용 5항 통과 2/해당 없음 3 (빠짐 0) · 본 head 687bc61ce24c8561af0a21a91fb3ed192aadf011

**쉬운 말 결론**
1. 정말 됩니다. 설계심 안에서 받기 단추를 한 번 누르면 파일이 하나 떨어집니다(크롬 계열 · 사파리 계열 모두. 고치기 전에는 0개).
2. 안전합니다. 내려받기 허락 하나만 늘었고 다른 허락은 그대로이며, 다시 돌린 기존 칸 시험 24개도 초록입니다.
3. 머지해도 됩니다. 머지 뒤 설계심을 새로 조립 · 새로 고침해야 Kyu 화면에 들어갑니다.

**Kyu 확인 항목** — 설계심: 머지 · 새로 조립 뒤 상담봇 관리자의 [결과 파일 받기]를 한 번 눌러 파일이 받아지는지.

## 리뷰
- 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/428#pullrequestreview-6508296059 (리포 · 번호 · head 를 올리기 전과 뒤에 확인)
- 같은 계정이라 승인이 막혀 COMMENT 리뷰로 올림. 본문 첫 줄 `판정: APPROVE`.

## REQ
1. 새 시험 전 · 후: 전 빨강(네 경우 모두 파일 0개) → 후 초록.
2. `lane-wrap` 타임라인: main 에서도 빨강이 나옴. 다만 늘이 아니라 가끔이고, 이번에 본 빨강은 모두 WebKit 의 30초 시간 초과. Chromium 은 main 에서도 초록. 이 PR 과 무관.
3. 실제 `saveFile`(storeport main, `apps/careagent-admin/src/pages/trial/batch/index.tsx` 323줄)과 시험 화면은 같은 꼴: 기다림 → blob → 문서에 안 붙인 `a[download]` → 누르기 → 바로 주소 거둠. 코드로만 대조.

## nit
1. PR 본문은 위 타임라인 시험이 고치기 전에도 빨강이라고만 적었는데, 실제로는 가끔 빨강. 고치지 않아도 됨.

## 실측
`C` = `sim/core/shell/__tests__/lane-host.playwright.config.mjs`. 고치기 전 = head 에서 `app.js` · `dev-host.html` 만 `59d9b406` 으로 되돌림.

| 명령 | 종료 | 결과 |
|---|---|---|
| `node --test …/frame-sandbox.test.mjs` · 전 | 1 | 4 초록 · 2 빨강 |
| 같은 시험 · 후 | 0 | 6 초록 |
| `npx playwright test -c C lane-download --retries=0` · 전 | 1 | 4 failed. 3건은 파일 0개, WebKit 설계심 1건은 page 여는 단계에서 멈춤 |
| 위 WebKit 설계심만 다시 · 전 | 1 | 첫 번째 파일 0개로 빨강 · 재시도는 page 여는 단계에서 멈춤 |
| `npx playwright test -c C lane-download` · 후 | 0 | 3 passed · 1 flaky(같은 멈춤, 재시도 통과) |
| 기다림을 0.3초 → 6초로 잠깐 바꿔 봄 · Chromium · 설계심 | 0 | 1 passed (바꾼 것은 되돌림) |
| `lane-wrap -g '타임라인: 칸 셋'` · main `79f842aa6a` | Chromium 0 · WebKit 1 | 1 passed · 1 failed |
| 같은 시험 · 갈라진 자리 `59d9b406` · 2번씩 | 1 | Chromium 2 passed · WebKit 1 passed 1 failed |
| 같은 시험 · 이 head | 0 | 2 passed |
| `npx playwright test -c C 'lane-(up\|wrap\|host)' --project=chromium` · 이 head | 0 | 24 passed |
| `bash scripts/sim-charter-check.sh --mode report` · 이 head | 따로 안 잼 | 합계 36 |

- sim-unit 880개는 다시 돌리지 않고 PR CI 초록으로 확인. sim-e2e 는 CI 에서 건너뜀.
- 진짜 AI · 결제 · 메시지 호출 0. 시험은 이 컴퓨터 안의 빈 포트에서만 돌았고 설계심 상시 서버는 건드리지 않음.

## 범용 5항
1. intake app 필드: 해당 없음
2. 레인 수 무관: 통과. 칸 셋(하나는 다른 주소)을 모두 돎. 새 화면은 없음
3. whereOf 레인 3개: 해당 없음
4. 단계 사진: 해당 없음
5. 앱 이름 · 경로 금지: 통과. 바뀐 줄에 앱 이름 없음 · 헌장 합계 36(PR 이 적은 전 값도 36, 전 값은 다시 재지 않음)

## 미검증
- 실제 아이폰 사파리 · 실제 관리자 화면의 단추
- WebKit 에서 오래 기다린 뒤의 내려받기
- `lane-(up|wrap|host)` 전체의 WebKit(타임라인 하나만 돌림)

## 이연 순증감
0 (새로 미룬 것 0 − 끝낸 것 0)

## 뒷정리
- 이미 있던 워크트리 `M1-1219-N` 을 빌려 쓰고 원래 가지로 되돌림. 코드 수정 · push 0.

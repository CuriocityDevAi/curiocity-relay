M0-1217-PA · 착지 · relay PR #331 · 설계심 2단계 E 진짜 상태(intake · 거짓 문구 삭제)

**쉬운 말 결론**
1. 말풍선을 보낸 뒤 화면이 더는 "오케 작업 중"이라고 지어내지 않는다. 감시 장치의 접수 기록(`intake/`)만 보고 "보냄 ✓ HH:MM · 접수 기다리는 중 → 접수됨(일감 ID) → 작업 중 → 답 옴 / 막힘"을 보인다.
2. F(감시 장치 intake 쓰기 · #330)가 설치되기 전에는 6분 뒤 "아직 아무도 안 봄 · 6분째"가 뜨는 것이 정상이다. 왼쪽 사이드바 "접수 상태" 칸에 감시 장치 상태 한 줄과 보낸 말풍선별 상태가 보인다.
3. 단위 367개 · 새 e2e 2회 · 기존 e2e(sidebar·popover·reply·outbox) 초록, PR CI 3개 초록. 머지는 안 함. sim-flow 는 시간 상한으로 103건 중 68건까지만 확인(0 실패) — 나머지 35건 미검증.

- PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/331 (브랜치 `M0-1217-PA` · 커밋 `cb2b54bcb`)
- 기준 main sha: 분기 `183746acf` · PR 시점 origin/main `359ff66f6` (`git merge-tree --write-tree origin/main HEAD` 종료 0 · 충돌 없음)
- 워크트리: `~/projects/curiocity-relay-wts/M0-1217-PA`

## 실제로 친 명령 · 종료 코드 · 합계
| 명령 | 종료 | 합계 |
|---|---|---|
| `cd sim && npm run test:unit` | 0 | 돈 시험 367 · 문제 0 (바닥 341 → 367 로 올림) |
| `node --test` 새 단위 3파일 | 0 | 16 + 10 = 26 pass |
| `npx playwright test -c scripts/__tests__/sim-flow2-intake` × 2 | 0 · 0 | 2 passed · 2 passed |
| 망가뜨리기(scratch · 커밋 안 함): intake 없을 때 working/"오케 작업 중" 돌려주게 | 단위 1 · e2e 1 | 단위 5 fail · e2e 1 failed (빨강 확인) → 되돌린 뒤 16/16 |
| `npx playwright test -c scripts/__tests__/sim-flow2-sidebar` | 0 | 8 passed |
| `… sim-flow2-popover` | 0 | 5 passed |
| `… sim-flow2-reply` | 0 | 12 passed · 2 skipped(기존) |
| `node --test scripts/__tests__/sim-flow2-outbox/outbox.test.mjs` (이 폴더는 playwright 가 아니라 node 시험) | 0 | 138 pass |
| `timeout 590 npx playwright test -c scripts/__tests__/sim-flow` | 124 (내 상한으로 끊음) | 103건 중 68 passed · 0 failed · **35건 미검증** ("⌘A 승인" 흔들림 재돌림도 미실시) |
| `bash scripts/sim-charter-check.sh --mode report` | 0 | TOTAL 36 = ② adapter-check 36 · 모두 `sim/apps/**` 기존 · 이 PR 파일 0 |
| PR CI (`gh pr checks 331`) | — | charter pass · dup-gate pass · sim-unit pass |

로그(scratch · 세션 임시): `/private/tmp/claude-501/s/969713557351/scratchpad/` (unit.log · e2e-run1.log · e2e-run2.log · e2e-break.log · e2e-sim-flow2-*.log · outbox.log · e2e-sim-flow.log)

## 스샷
- `~/.hub-runner/reports/m0/M0-1217-PA/shots/intake-sent-1440.png` — 보낸 직후 "보냄 ✓ · 접수 기다리는 중"
- `~/.hub-runner/reports/m0/M0-1217-PA/shots/intake-unseen-6min-1440.png` — 6분 뒤 "아직 아무도 안 봄 · 6분째"
- `~/.hub-runner/reports/m0/M0-1217-PA/shots/intake-sidebar-section.png` — 사이드바 접수 상태 칸
- `~/.hub-runner/reports/m0/M0-1217-PA/shots/intake-received-1440.png` — received → 일감 ID

## 선택지 · 채택 · 이유
- 옛 `acks/`: A 무시 · B "오케 확인 ✓" · C 중립 문구 → **C** ("옛 확인 파일 있음 (접수 기록은 아직 없음)") — intake 우선 · acks 유지 · intake 없을 때 "오케 확인" 금지를 모두 지킴.
- 60초 캐시: 응답 통째 vs 채널 pull 만 → **pull 만** — 파일 읽기는 싸고 비싼 것은 pull.
- 기존 `scripts/__tests__/sim-approval/approval.e2e.spec.mjs` 의 "오케 작업 중" 기대 → "접수 기다리는 중" 으로 1줄 고침 (계획서와 정면 충돌 · 지시대로 PR 본문에 기록).

## 건드린 파일
새: `sim/core/build/routes/intake.mjs` · `sim/core/shell/intake.js` · `sim/core/shell/intake.css` · `sim/core/shell/__tests__/intake-status.test.mjs` · `sim/core/store/__tests__/intake.test.mjs` · `sim/core/build/__tests__/serve-intake.test.mjs` · `scripts/__tests__/sim-flow2-intake/{playwright.config.mjs,stage2-intake.e2e.spec.mjs}`
고침: `sim/core/build/routes/index.mjs`(import 1 · ROUTES 1) · `sim/core/store/channel.mjs`(readIntake 더하기만) · `sim/core/shell/app.js`(_startAckPoll→intakePoll · 호출 1곳) · `sim/core/shell/renderer.js`(renderSendStateBar 만 · 타임라인 함수 0줄) · `sim/core/shell/index.html`(2줄) · `.github/workflows/sim-unit-floor.txt` · `scripts/__tests__/sim-approval/approval.e2e.spec.mjs`(1줄)
안 건드림: serve.mjs · sidebar.js · flow.js · ui.js · 채널 리포 · 상시 서버 · 러너 폴더

## 이연 순증감
새로 미룬 것 1 (sim-flow 나머지 35건 + "⌘A 승인" 흔들림 3회 재돌림 = 미검증 1묶음) − 끝낸 미룬 것 0 = **+1**

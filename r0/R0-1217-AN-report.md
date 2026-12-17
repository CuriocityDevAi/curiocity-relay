R0-1217-AN · relay #331 CHANGES · blocker 1 nit 5 · 범용 5항 통과 2/해당 3(1항 nit · 3·4항 해당 없음) · sim-flow 103/103 · 본 head cb2b54bcbe75f6fa198e022f6ddfca4966b9c8f6

**쉬운 말 결론**
1. 지어낸 상태는 없다 — 접수 기록이 없으면 "오케 작업 중" · "오케 확인"이 어디에도 안 나오고, 접수됨 · 작업 중 · 막힘 · 답 옴은 기록 값 그대로 보인다.
2. 거짓 빨강이 있다(blocker) — "감시 장치 멈춤" 문턱이 10분인데 감시 장치는 30분마다만 기록을 남겨서, 멀쩡히 돌아도 30분 중 20분은 "🔴 멈춤"이 뜬다. 35분으로 바꾸고 34/36분 경계 시험을 넣어야 한다.
3. 다른 앱도 쓸 수 있는 모양이다 — 접수 상태 칸 · 상태 줄은 레인 수나 앱 이름을 안 본다. 다만 새 자리 `intake/<app>/` 읽기는 아직 없다(U1 몫 · nit).

- PR 리뷰 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/331#pullrequestreview-6386499601 (같은 계정이라 REQUEST_CHANGES 가 막혀 COMMENT 리뷰 · 본문 첫 줄 `판정: CHANGES` · 리포 `CuriocityDevAi/curiocity-relay` · PR 331 올리기 전후 두 번 확인)
- 워크트리: `~/projects/curiocity-relay-wts/R0-1217-AN` (head detach · 코드 수정 없음)

## Blocker
- **B1 `sim/core/shell/intake.js:11` `INTAKE_WATCH_STALE_MS = 10 * 60_000`** — F(#330)는 `_watch.json` 을 30분마다만 커밋(F PR 본문이 E 문턱 35분 요구). 실측(intake.js vm 로드): watch 11 · 20 · 29분 전 → 줄 `watch-stopped` · 사이드바 "🔴 멈춤". 시험(`intake-status.test.mjs` 40–46 · 103줄)도 10/11분을 기대 → 34/36분 경계로 바꿔야 함. 로그: `/private/tmp/claude-501/s/454106944150/scratchpad/stale-demo.log`

## Nit
1. `readIntake` 가 옛 `intake/<id>.json` 만 읽음 · PR 본문에 "따라와야 할 것(intake/<app>/)" 없음(U1 M0-1217-PB 몫)
2. `renderer.js:1983` "오케 확인 ✓" 배지 · `state.ackBubbleIds` 는 채우는 곳이 사라진 죽은 길(지금 안 보임)
3. `app.js:827` 토스트 "오케가 확인하면 여기에 표시돼" → "접수되면"이 맞음
4. `intakeStore.tracked` 가 메모리에만 있어 새로고침하면 상태 줄이 사라짐
5. 새 e2e 가 `#frame-pos` · `#frame-cd` 직접 사용(기존 모양)

## 범용 5항
1. intake app 필드: nit (읽는 쪽 · U1 몫)
2. 레인 수 무관: 통과 (접수 상태 칸 · 상태 줄이 레인을 안 봄)
3. whereOf 레인 3개: 해당 없음
4. 단계 사진 레인 무관: 해당 없음
5. 앱 이름 · 경로 금지: 통과 (charter TOTAL PR 36 = main 36)

## REQ 확인
- REQ1 정직함: 통과 (6분 = `age >= 6분` · acks 중립 문구 C 맞음)
- REQ2 문턱: **CHANGES** (B1)
- REQ3 읽는 자리: nit 1
- REQ4 시험: 아래 표 · REQ5: 위

## 실제로 친 명령 · 종료 코드 · 합계
| 명령 | 종료 | 합계 |
|---|---|---|
| `cd sim && npm run test:unit` | 0 | 367 pass · 바닥 367 · 문제 0 (367 재현 · 바닥 파일 일치) |
| `node --test` 새 단위 3파일(intake-status · store/intake · serve-intake) | 0 | 26 pass |
| `npx playwright test -c scripts/__tests__/sim-flow2-intake` 1회 | 1 | EnvError "pos 의 master 를 찾을 수 없음" — sim-flow 와 동시에 돌려 POS 미러 fetch 경합 · 코드 무관 |
| 같은 것 단독 재돌림 | 0 | 2 passed |
| `… sim-flow2-sidebar` | 0 | 8 passed |
| `… sim-flow2-popover` | 0 | 5 passed |
| `… sim-flow2-reply` | 0 | 12 passed · 2 skipped |
| `node --test scripts/__tests__/sim-flow2-outbox/outbox.test.mjs` | 0 | 138 pass |
| `npx playwright test -c scripts/__tests__/sim-flow` 전체 | 0 | **103/103 passed** (14.3분 · "⌘A 승인" 흔들림 없음 → 재돌림 불필요 · 만든 허브의 미검증 35건 해소) |
| `bash scripts/sim-charter-check.sh --mode report` PR / main(047eb7edb 임시 워크트리) | 0 / 0 | 36 / 36 |
| `git merge-tree --write-tree origin/main HEAD` (main 047eb7edb) | 0 | 충돌 없음 |
| `gh pr checks 331` | — | charter · dup-gate · sim-unit pass |
| `gh pr review 331 --request-changes` | 1 | 자기 PR 이라 거절 → `--comment` 로 올림 |

로그: `/private/tmp/claude-501/s/454106944150/scratchpad/` (unit.log · new3.log · e2e-*.log · e2e-intake2.log · outbox.log · simflow1.log · charter-pr.log · charter-main.log · stale-demo.log · review.md)
실채널 · 8094/8095 · 러너 relay 폴더 · Air 설치본 쓰기 없음(시험 스택은 own-stack 임시 포트). 워크트리에 잠깐 둔 node_modules 심볼릭 링크 · test-results 는 지움.

## 이연 순증감
+0 (새로 미룬 것 0 · 끝낸 미룬 것 0 — B1 · nit 는 PR 작성자 몫으로 리뷰에 남김. 만든 허브의 sim-flow 미검증 35건은 이번에 돌려 확인)

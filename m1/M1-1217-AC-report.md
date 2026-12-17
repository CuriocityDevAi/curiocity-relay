M1-1217-AC · relay #345 · head 373da7960 · 새 시험 2 · sim-flow 103/103 · charter 합계 36(main 36)

## 쉬운 말 결론
1. 설계심 G 리뷰에서 남은 시험 빈틈 3개를 메웠다. 이제 모든 레인에서 화면이 옆으로 넘치지 않는지, [실패로 종료]로 저장해도 "제안 N 위의 말" 표시가 붙는지를 자동 시험이 지킨다.
2. 서버에서 같은 계산을 두 번 하던 곳은 한 번으로 줄였다. 동작은 그대로다(단위 466 · sim-flow 103 초록).
3. 하다 보니 기존 G 시험이 견본 앱에서는 빨강이었다(채널을 앱별 폴더로 옮긴 뒤 시험이 옛 자리에 파일을 올리고 있었다). 같은 파일 안에서 고쳤고, 이제 POS와 견본 앱 둘 다 초록이다.

막힌 것: 없음.

## 한 일
- PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/345 (브랜치 M1-1217-AC · 커밋 2개 · 머지 안 함)
- `scripts/__tests__/sim-flow2-reproposal/stage2-reproposal.e2e.spec.mjs`
  - nit 3: 새 시험 하나. `/sim-config.json`에 있는 레인을 전부 돈다(하드코딩 0). 레인마다 제안 띠 · 시안 위 팝업 · 돌아온 화면의 가로 스크롤이 0인지 본다.
  - nit 4: 새 시험 하나. `/sim/failures` 길에서 시안 위 말풍선에 `on_proposal{bubble,n:2}`(맨 위 키) · `chain_from_bubble_id` · `fail_case_id`가 붙고, 보통 말풍선은 null인지 본다. 걸은 단계와 틀림 말풍선은 다리 메시지(`sim:ui` · `sim:select`)로 넣는다(앱 단추 이름에 기대지 않는다).
  - 오케 흉내 파일을 앱 자리(`bubbles/<어댑터>/` · `proposals/<어댑터>/`)에 올린다. 이것으로 견본 앱에서 빨강이던 문제가 풀렸다.
- `sim/core/build/serve.mjs`(nit 5): inbox · failures 두 길 모두 record 하나에 `bubbleChain`을 한 번만 부른다.
- `sim-unit-floor.txt`: 단위 시험 수가 그대로(466)라 건드리지 않았다.

## 실측 (명령 · 종료 코드 · 합계)
| 명령 | 결과 |
|---|---|
| `cd sim && npm run test:unit` | 종료 0 · 파일 43 · 돈 시험 466 · 바닥 466 (rebase 뒤 다시 돌림) |
| `npx playwright test -c scripts/__tests__/sim-flow2-reproposal` (POS own-stack) ×3 | 3/3 · 3/3 · 3/3 · 종료 0 (rebase 뒤 head 373da7960) |
| 같은 e2e를 견본 앱 `sample-toy`로(레인 ca·la · 시험 채널 · 셸 8296) | 3/3 · 종료 0 (고치기 전에는 기존 시험 포함 3/3 빨강) |
| 망가뜨리기(scratch 워크트리 · 커밋 안 함): failures 길 `on_proposal` 한 줄 삭제 | 새 시험 빨강 · 종료 1 (spec 236줄 `on_proposal` 없음) |
| `npx playwright test -c scripts/__tests__/sim-flow` | 103 passed · 14.0m · 종료 0 (rebase 전 커밋 기준 · rebase로 바뀐 것은 runner 파일뿐) |
| `bash scripts/sim-charter-check.sh --mode report` | 합계 36 · main 36 |

- 실 브라우저(Playwright Chromium) 스샷
  - POS: `~/curiocity-live/m1-1217-ac-shots/` — reproposal-lane-pos.png · reproposal-lane-cd.png · reproposal-3-fail-panel.png · reproposal-1-popover-head.png · reproposal-2-sidebar-chain.png
  - 견본 앱: `~/curiocity-live/m1-1217-ac-shots/toy/` — reproposal-lane-ca.png · reproposal-lane-la.png · reproposal-3-fail-panel.png 등
- 로그: `/private/tmp/claude-501/s/392594563311/scratchpad/` (unit.log · pos1~3.log · simflow.log · toy/e2e.log · toy2/e2e.log = 망가뜨리기)
- 미검증: PR CI 결과(올린 직후라 아직 안 봄). 레인 3개 이상인 설정(지금 있는 설정은 모두 레인 2개).

## 범용 5항
1. intake app 필드 — 해당 없음
2. 레인 수 무관 — 통과(설정의 모든 레인 · 가로 스크롤 0 · 두 앱)
3. whereOf 레인 3개 — 해당 없음
4. 단계 사진 — 해당 없음
5. 앱 이름 · 경로 — 통과(charter 36 = main 36 · e2e는 앱 id를 설정에서 읽음)

## 선택지 · 채택 · 이유
1. 실패 길 시험에서 단계와 말풍선을 만드는 방법: (A) 앱 화면을 실제로 누른다 (B) 다리 메시지를 그대로 보낸다 → B를 채택했다. A는 POS 전용이 되고, 다리 메시지는 어느 레인이든 모양이 같다.
2. 견본 앱에서 기존 시험이 빨강인 것: (A) 범위 밖으로 두기 (B) 같은 spec에서 고치기 → B를 채택했다. 고치지 않으면 "견본 앱으로도 한 번"을 지킬 수 없다.

## 이연 순증감
- 새로 미룬 것 0 − 이번에 끝낸 미룬 것 3(R0-1217-ASA nit 3·4·5) = **−3**
- nit 1(바닥 충돌)은 이미 머지 때 해결됐다. nit 2(`/sim/proposals` 캐시)는 이번 범위 밖이라 그대로 남는다.

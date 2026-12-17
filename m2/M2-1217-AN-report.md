M2-1217-AN · relay #344 · head 1bb0a306c902ee91c08abc30c0d88a9a7b076852 · sim-timeline 13/13 ×3 · sample-toy 1/1

## 쉬운 말 결론
- 가림 구멍을 막았다: 다른 레인 화면(iframe)이 고른 카드를 덮어도 예전엔 "안 가림"으로 통과했는데, 이제 덮은 iframe 이 어느 레인 것인지 보고 다른 레인이면 "가림"이라고 한다. 일부러 덮는 시험을 새로 넣었고, 옛 판정으로 되돌리면 빨강이 되는 것을 확인했다.
- 앱 이름을 뺐다: `/cd` · `/pos` 를 글자로 박아 두던 경로 시험이 이제 설정의 모든 레인을 돈다. Wing · Todoboss 레인이 붙어도 이 시험은 고칠 필요가 없다. 레인 id 가 전혀 다른 견본 앱(sample-toy) 설정으로도 한 번 돌려 초록이었다.
- 머지 준비됨: 3회 연속 13/13 초록, charter 합계가 main 과 같다(36 = 36). 바꾼 파일은 `scripts/__tests__/sim-timeline/**` 뿐이고 앱 코드는 건드리지 않았다.

## PR
- https://github.com/CuriocityDevAi/curiocity-relay/pull/344 · 가지 `M2-1217-AN` (origin/main 28d0c0938 에서 시작 · 801e875f3 이후 확인됨) · 커밋 1개 · 머지 안 함

## 바뀐 것
- `timeline.e2e.spec.mjs`: `coveredBy` 가 이제 대상 레인 iframe 과 비교한다(다른 레인이면 `iframe#<id>`) + 대상 iframe 안도 한 번 더 본다 · 새 시험 `가림 판정: 다른 레인 iframe 이 대상을 덮으면 가림이다` · "POS 로 새지 않는다" 주석 → "앱(레인)으로" · `/cd`·`/pos` 시험은 빠짐(새 파일로 옮김)
- `lanes.e2e.spec.mjs`(새 파일): 설정의 모든 레인에 대해 `/<id>` · `/<id>?x=1` → 302 · 설계심이 서빙하는 레인은 `/<id>/` 200 + 화면이 그려짐 + 라우트 오류 없음 + mountPath 레인은 주소가 mountPath 밑
- `lanes.mjs`(레인 규칙을 한 곳에) · `lanes.test.mjs`(node:test 3개 · 레인 3개 예시 · `sim/apps/*` 설정 전부)
- `playwright.sample-toy.config.mjs` + `sample-toy-stack.mjs`: sample-toy 로 serve.mjs 를 빈 포트 · 임시 폴더 · SIM_CHANNEL=off 로 띄움
- `playwright.config.mjs`: testMatch 에 lanes 시험 추가

## 선택지 · 채택 · 이유
- 레인 시험: 기존 파일 안 describe 로 감싸 재들여쓰기(A) vs 새 파일로 분리(B · 채택) — diff 가 작고, sample-toy 는 이 파일만 돌면 된다(나머지는 상품 카드를 걷는 시나리오라 sample-toy 에서 못 돈다).
- 덮개 iframe: `position: fixed` 만으로는 레인 칸의 transform 때문에 엉뚱한 곳에 그려져서(첫 실행에서 null 로 실패) body 로 옮긴 뒤 덮는다.
- 경로 단언: POS 는 앱 라우터가 `/sell` 로 옮겨서(첫 실행에서 실패) 경로 단언은 mountPath 가 있는 레인에만 둔다.

## 실측 (worktree ~/projects/curiocity-relay-wts/M2-1217-AN · own-stack 임시 포트 · SIM_PORT 비움 · 상시 8094/8095 · 실채널 · 러너 폴더 · Air 설치본 안 씀)
| 명령 | 종료 | 결과 |
|---|---|---|
| `npx playwright test -c scripts/__tests__/sim-timeline` ×3 | 0/0/0 | 13 passed ×3 (1.3m 씩) |
| `npx playwright test -c scripts/__tests__/sim-timeline/playwright.sample-toy.config.mjs` | 0 | 1 passed (레인 ca · la) |
| `node --test scripts/__tests__/sim-timeline/lanes.test.mjs` | 0 | 3 pass |
| 망가뜨리기(scratch · 커밋 안 함): `topAt` 을 옛 판정(IFRAME → null)으로 | 1 | `가림 판정` ✘ Expected `iframe#frame-cd` / Received null · 원복 |
| `bash scripts/sim-charter-check.sh --mode report` | 0 | head TOTAL:36 · origin/main TOTAL:36 |
- 첫 실행(고치기 전 2 실패 → 원인 고친 뒤 위 3회): 로그 /private/tmp/claude-501/s/454010105630/scratchpad/logs/tl1.log
- 로그: /private/tmp/claude-501/s/454010105630/scratchpad/logs/ (run1-3.log · toy.log · break.log · charter-head.log · green-shot.log)
- 스샷(실 브라우저 Playwright):
  - 망가뜨렸을 때(덮인 상태): /private/tmp/claude-501/s/454010105630/scratchpad/shots/timeline.e2e-가림-판정-다른-레인-iframe-이-대상을-덮으면-가림이다/test-failed-1.png
  - 초록: /private/tmp/claude-501/s/454010105630/scratchpad/shots-green/ (가림 판정 · 레인 시험 test-finished-1.png 2장)
- 미검증: PR 의 CI 결과는 올린 뒤 확인하지 않았음. 커밋 직전에 `lanes.e2e.spec.mjs` 2번째 줄 주석만 고쳤고 그 뒤로는 다시 돌리지 않았음(주석이라 동작 변화 없음).

## 범용 5항
1. intake app 필드 — 해당 없음
2. 레인 수 무관 — 통과 (모든 레인을 돈다 · sample-toy 로 1회 · 레인 3개 단위 예시)
3. whereOf 레인 3개 — whereOf 자체는 해당 없음 · 이번 레인 규칙은 3레인 예시와 sample-toy 로 돈다
4. 단계 사진 레인 무관 — 해당 없음
5. 앱 이름 · 경로 금지 — 통과 (charter 36 = main 36 · 새 파일에 앱 이름/경로 0)

## 이연
- 새로 미룸 1 (`lanes.test.mjs` 를 CI sim-unit 에 붙이기 — 워크플로 수정이라 범위 밖) · 끝낸 미룸 2 (#340 리뷰 nit 2 · nit 3) → 순증감 −1

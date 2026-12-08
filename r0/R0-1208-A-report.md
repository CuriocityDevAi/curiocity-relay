R0-1208-A · #224 APPROVE · #223 APPROVE · 러너 실측 4/4 · 테스트 70/70

## 작업
- 저장소: `CuriocityDevAi/curiocity-relay`
- 리뷰 대상 PR: **#224** (M1-1207-L · 러너 크래시·입양·사건기록·설치가드) · **#223** (M3-1207-M · tower STEP 실기 대기 표기)
- 경계: 코드 수정 금지 · 코멘트만 · 머지 금지 · 60분 상한.
- 워크트리: `~/projects/curiocity-relay-wts/R0-1208-A` (detached · pr-224/pr-223 fetch 후 체크아웃).

## 판정

### PR #224 — APPROVE
- CI(`sim-charter-check`): charter·dup-gate 2건 SUCCESS · mergeable=MERGEABLE.
- `node scripts/test/m1-1207-l.test.mjs` → **15/15 passed** (`logs/m1-1207-l-test.log`).
- REQ 실측 4/4
  - **①** `runClaim` const 재할당 크래시 — `let { note } = op;` 패치 · 테스트에서 old 코드 TypeError 재현 + 새 코드 정상 결과 2종 PASS.
  - **②** 재기동 입양 — `findStartedClaim(hub)` 블록이 skip 분기(mainGuard/runner-paused/cwd-missing) 보다 먼저 위치 · pane=claude·elapsed<timeout 시 `setHubDecision(hub, 'adopted', { current: id })` · `setHubDecision` 스프레드 패턴 덕에 후속 skip 호출이 current 를 지우지 않음 · `buildState()` 883 라인에서 all.json 으로 흘러감. 테스트 3/3 PASS.
  - **③** main-guard 위반 연속 1건 갱신 — 신설 `causeSlug` + `upsertMainGuardEvent` 로 `events/main-guard-<kind>-<slug>.md` 1개가 `count·first_at·last_at` 로 갱신 · abort/rescue 두 경로 모두 적용 · 같은 cause 3회→파일 1개(count=3), 다른 cause→새 파일 PASS · 기존 44건 폭주 분도 신 포맷 리네임 통합.
  - **④** 설치 스크립트 가드 — `REPO_ROOT≠$HOME/projects/curiocity-relay` 또는 HEAD≠main 이면 exit≠0 + 복구 bash 명령 1줄 안내 · 테스트에서 가짜 relay 폴더 + HOME 오버라이드로 subprocess spawn 하여 두 메시지 모두 확인 PASS.
- 부수: `scripts/hub-runner-v8.11.mjs` 전체 `const { ... } = ...` 패턴 중 **블록 내 재할당 0건** (await import 패턴만 잔존).

### PR #223 — APPROVE
- mergeable=MERGEABLE · CI 체크 없음(fork 리포 워크플로 정상 범위).
- `node --test scripts/__tests__/tower-reqs-format.test.mjs` → **tests 55 · pass 55 · fail 0**.
- `node scripts/tower.mjs --once` 실측(`logs/tower-once.log`)
  - 머리줄: `실기 대기 33 (손 27 · 자동 6)` → **27+6=33 합 일치**.
  - **[f] 실기 대기만 뷰**: 33줄 전부 cyan `실기 대기` 레이블(샘플 R006·R080·R090·R078·R072·R074·…) · 정렬 최근 doneAt 순.
  - 일반 뷰 R084 `✓(Done 17h48m)` 는 reps 부분 진행 상태(연결 프롬프트 전부 done 아님) · `computeAutoReqState` 가 '실기 대기' 아님 → 설계 의도대로이며 PR 범위 밖.
- 코드 변경: `tower.mjs` 버전 1.47→1.48 · `reqs-view.mjs` `computeHeadCounts`/`renderHeader` 손·자동 나눔 · 신설 `latestDoneAtMs` · filterWaiting 정렬 역순 적용 · 테스트 +148 LOC.

## 머지 안내
- 두 PR 모두 APPROVE 코멘트 완료 · 머지는 러너·오케 쪽 책임.
- #224 먼저 머지 권장(러너 안정화 선순위 · 오늘 오케 손 claim 9회 해제 재발 방지).

## 코멘트
- #224: https://github.com/CuriocityDevAi/curiocity-relay/pull/224#issuecomment-7503653175
- #223: https://github.com/CuriocityDevAi/curiocity-relay/pull/223#issuecomment-7503654341

## 첨부 로그
- `logs/m1-1207-l-test.log` — 15/15 PASS
- `logs/tower-once.log` — 머리줄·정상뷰·[f] 뷰 스냅샷

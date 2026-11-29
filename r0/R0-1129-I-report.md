# R0-1129-I — 3-PR 리뷰

#490 APPROVE · relay#84 APPROVE · fork#302 APPROVE

- **#490**: M1-1129-D e2e 5/5 pass(badge 4 + transition 1) · R0-1129-E CHANGES 2건 해소 확인(실 app/index.tsx 2단계 전이 + Cash 폴백 제거) · heavy-mac SUCCESS · rehearsal-dispatch FAILURE 는 workflow curl 옵션 호환 문제(PR 무관).
- **relay#84**: 179/179 unit tests pass + redgreen 데모 3종 모두 수정 후 올바른 판정 · busy widening(`thinking`/N shells/◼◻)·login-required 조합·usage-limit·Add funds 금지 보존 확인 · PR 본문 재시작 명령+안전 시점 명시.
- **fork#302**: 최종 diff(d62c20a)에 snapshot_id 주입 완전 제거 확인 · `gh workflow run e2e-cd-pos.yml -f storeport_sha=aa3906b...` run 46204984164 success(3m57s · case1c 포함 glob 초록) · master 충돌 없음(#303 handover spec 과 파일 서로 다름).

## 세부

### storeport#490 @ 1f119e3 (M1-1129-D)
- 워크트리: `~/projects/storeport-wts/M1-1129-B`(PR head 로 detach 체크아웃)
- `pnpm build:web` 재빌드(이전 dist 는 PR 변경 미반영 — qris-no-list 토큰 없음) 후
- `pnpm e2e m1-1129-d-receipt-method-badge.spec.ts m1-1129-d-skipped-to-main-transition.spec.ts` → **5 passed (2.2s)**.
- Cash 폴백 제거 확인: `ReceiptScreen.tsx:167-171` badgeLabel 조건부 null · `qris-no-list`(payment_method=qris + tenders=[]) view-model V4-5 폴백으로 "QRIS" 라벨 유지 · `none`(둘 다 없음) 배지 숨김 · 일반 `qris`/`cash` 회귀 안전.
- 2단계 전이 테스트: `page.route` + `page.clock.fastForward(5_500)`→`fastForward(3_500)` 로 paid+skipped → PhoneFlowScreen + receipt-mini + payment-complete → keypad → 새 snapshot(building+none+items=0) → main-screen visible / order-list·receipt-mini·phone-flow hidden. 검증의 검증(`setLocalCustomerFlow(null)` 리셋 깨뜨리면 빨강)까지 커버.
- CI 상태: markers-and-forbidden/check/changes-filter/route/feature-map-check SUCCESS · heavy-mac SUCCESS · heavy-cloud SKIPPED · rehearsal-dispatch `fork e2e-cd-pos 트리거` FAILURE(원인: 러너 curl 이 `--fail-with-body` 미지원 · PR 변경과 무관 · 머지 blocking 아님).
- 코멘트: https://github.com/CuriocityDevAi/storeport/pull/490#issuecomment-7247965921

### curiocity-relay#84 @ 9c9026f2 (v8.3.8 · M2-1129-D)
- 워크트리: `~/projects/curiocity-relay-wts/R0-1129-I` (PR head detach)
- `node scripts/test/selftest-m2-1129-d-redgreen.mjs` → 픽스처 ①(login-expiry) ②(pane busy monitor-wait) ③(intermediate report) 전부 빨강(수정 전)→초록(수정 후) 데모.
- `node --test scripts/test/hub-runner-*.test.mjs` → **179 tests pass · 0 fail** (hub-runner-login-expiry 16/16 + hub-runner-landing-v2 9/9 포함).
- 위험 검토
  - busy widening(`lib/pane-busy.mjs`): `to interrupt`/`thinking`/`\d+ shells?,? \d+ monitors?`/`◼`/`◻` — 마지막 4000자만 검사 · `idle-done.txt` 가 정상 idle 복귀 보증(정상 착지 감지 속도 회귀 없음).
  - login-required pause(`lib/login-expiry.mjs`): please-run-login / oauth-revoked / authentication_error+(API Error:401 OR 401 Unauthorized) 중 하나 필요 · 단독 "401" 숫자(커밋 해시 `f9c0ba5→4013435` 포함)는 `false-positive-401-hash.txt` 픽스처로 미발동 확인.
  - 한도 감지(`lib/usage-limit.mjs::detectUsageLimitInScreen`): 그대로 유지 · onPoll + post-landing 2 위치에서 호출.
  - Add funds 금지: usage-limit·login-required 두 경로 모두 `claim.mjs blocked` + `status/runner-pause.json` 작성으로만 반응 · 자동 액션 없음 · Kyu 수동 해제 전제.
- PR 본문에 재시작 명령(`launchctl kickstart -k gui/501/com.curiocity.hub-runner`) · 자동 경로(self-update tick · preflight 7종) · 안전 시점 check(`status/claims/` 에 `started` 없음 OR `all.json` current==null) · "지금 재시작하지 말 것" 가이드 포함.
- land-detect-v2 `needs-proxy-land` 가드: `paneIdleNow=true` 일 때만 proxy-land 발동 · busy 중이면 전체 60m 예산까지 대기(M3-1129-C 재발 방지).
- 코멘트: https://github.com/CuriocityDevAi/curiocity-relay/pull/84#issuecomment-7247969829

### agilo-medusa-pos-fork#302 @ d62c20a (M2-1128-F case1c)
- 최종 diff 검사: `git show d62c20a:e2e/cd-pos/case1c-existing-customer.spec.ts` 에서 `cdPage.on("response", ...)` · `cdPage.route("**/customer-display/customer-flow", ...)` · `snapshot_id` 문자열 0회. commit d62c20a 가 M2-1129-B 의 injection 블록(37줄) 전부 revert.
- 리허설: `gh workflow run e2e-cd-pos.yml --repo CuriocityDevAi/agilo-medusa-pos-fork --ref test/M2-1128-F-existing-customer-green -f storeport_sha=aa3906bbab9d9e6e20471f71deaa7242150f31ca` → run **46204984164 success** (3m57s). Playwright 리허설 케이스 스텝(case1·case1b·case1c glob) 전부 초록. 참고: storeport#493 머지 전 fix branch(dffa4d5c) 기준 run 46202293441 도 success(동일 패치).
- master 충돌: `git merge-tree origin/master pr-302` exit 0 · 추가 파일 `e2e/cd-pos/m3-1129-c-handover.spec.ts`(#303) 와 case1c 는 서로 다른 파일 · `e2e/cd-pos/helpers/pos-auth.ts` 변경(seedExistingCustomer export 추가) 도 #303 에서 미수정.
- 코멘트: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/302#issuecomment-7247972234

## 메타
- 리뷰 범위 외 수정 없음 · 자동 approve 불가(자기 PR) → comment 로 판정 명시.
- 모든 PR reviewThreads 비어 있어 resolve 대상 없음.
- 러너 폴더는 claim/report push 전용으로 건드리지 않음 · 리뷰 작업은 전부 worktree(`storeport-wts/M1-1129-B` · `curiocity-relay-wts/R0-1129-I` · `agilo-medusa-pos-fork`(원본은 리뷰 전용 fetch)).

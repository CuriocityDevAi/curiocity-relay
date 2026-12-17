M0-1217-E · 착지 · storeport PR #596 · 입력 중 Hand over 손님 화면 유지

쉬운 말 결론:
1. 올라갔다. Air 에만 있던 커밋을 main 최신(`20a1933`)에 맞췄고 충돌은 없었다. push 훅도 이번에는 통과했다. PR #596 을 열었고 머지는 하지 않았다.
2. 로컬 시험은 모두 초록이다. 새 순서 시험 2/2, 점유 15/15, PIN 112/112, 단위 1138 통과(1개 건너뜀), typecheck 0, 이름 검사와 STALE 검사도 통과했다. CI 는 빠른 체크 4개가 초록이다. 무거운 시험(heavy-cloud)은 30분 대기가 끝날 때까지 아직 돌고 있었다(최대 55분). fork e2e 트리거는 대기열에 있었다. 둘 다 **미확정**이다.
3. Kyu 실기 때 볼 것: 손님 화면에서 번호를 몇 자리 넣은 채 POS 에서 Hand over 를 누른다. 넣던 자리가 그대로 남아야 한다. 그다음 OK → Points earned → 감사합니다 → Welcome(또는 카트 #2)으로 가는지 본다. 그동안 카트 #2 Payment 가 잠겨 있는지도 본다.

## 1. main 에 맞추기
- 워크트리 `~/curiocity-live/storeport-wts/M0-1216-B` · 시작할 때 git status 는 깨끗했다 · HEAD = `1423160`(그대로 있었다)
- `git fetch origin` → origin/main = `20a1933` (#595)
- `git rebase origin/main` → 종료 0 · "Successfully rebased" · 충돌 없음 · 새 sha = `45a119c`
- 선택지: rebase / merge → **rebase 채택**. 커밋이 1개뿐이고 충돌이 없어서 merge commit 을 만들 이유가 없었다.
- 바뀐 파일은 7개 그대로다(`git diff --stat origin/main..HEAD` = 7 files, +497/−72). 고정 머리 범위 밖 수정 0 · 기능 수정 0.

## 2. 시험 재실행 (apps/commerce-core · 로컬 Postgres · `NODE_OPTIONS=--experimental-vm-modules`)
| 명령 | 종료 | 합계 |
|---|---|---|
| `TEST_TYPE=unit npx jest --runInBand --forceExit m1-1203-y` | 0 | 7 passed |
| `PORT=23961 TEST_TYPE=integration:pos npx jest … /cd-occupancy-server.spec` | 0 | 15 passed |
| `PORT=23963 TEST_TYPE=integration:pos npx jest … /m0-1216-b-handover-during-entry.spec` | 0 | 2 passed |
| `PORT=23962 TEST_TYPE=integration:pos npx jest … /m0-1213-ah-reopened-pin.spec` | 0 | 112 passed |
| `TEST_TYPE=unit npx jest --silent --runInBand --forceExit` (전체 · link-pin-sequences 포함) | 0 | 93 suites · 1138 passed · 1 skipped |
| `npx tsc --noEmit` (commerce-core) | 0 | error TS 0 |
| `bash scripts/naming-check.sh` | 0 | PASS (출력 줄 기준) |
| `bash scripts/upstream-tracking-check.sh` | 0 | PASS · 4곳 last_rebase=2026-12-17 fresh |
| `pnpm run check:pr` | 0 | PASS=5 FAIL=0 (머지 여부 · main 충돌 · lint · typecheck · 단위) |

로그 폴더: `/private/tmp/claude-501/s/541412879462/scratchpad/` 안의 `unit.log` `m1y.log` `cdocc.log` `new.log` `pin.log` `tsc.log` `up.log` `checkpr.log` `ci.log`. 임시 폴더라 지워질 수 있다.

## 3. push · PR
- `git push -u origin M0-1216-B` → 종료 0. pre-push 훅을 통과했고 `--no-verify` 는 쓰지 않았다.
- `gh pr create` → https://github.com/CuriocityDevAi/storeport/pull/596
- 본문 구성:
  - 맨 위 "main `20a1933` 에 맞춤 · 충돌 없음"
  - M0-1216-B "PR 본문 초안": 바꾼 것 · 규칙 대사표 · PIN ④ · 순서 시험 · 선택지 · 시험 표
  - rebase 뒤 재실행 표
  - Kyu 실기 항목
  - precheck 요약 블록
  - `processes: [commerce-core.customer-display-snapshot]`

## 4. CI (push 22:11Z → 확인 22:41Z · 30분)
| 체크 | 상태 |
|---|---|
| ci / markers-and-forbidden | ✅ pass |
| ci / changes-filter | ✅ pass |
| ci / route | ✅ pass |
| feature-map-check / check | ✅ pass |
| ci / heavy-cloud | ⏳ 진행 중 (22:13Z 시작 · 한도 55분 · #590) — **미확정** |
| rehearsal-dispatch / fork e2e-cd-pos 트리거 | ⏳ QUEUED (러너 대기) — **미확정** |
- 빨강은 0개다. 남은 두 체크는 오케가 머지 전에 확인해야 한다: `gh pr checks 596`

## 미검증
- heavy-cloud 와 fork e2e-cd-pos 의 CI 결과(위 표)
- 브라우저/아이패드 실화면 e2e와 POS Payment 비활성 표시. M0-1216-B 때부터 미검증이었고, Kyu 실기로 넘긴다.

## 이연 순증감
- 새로 미룸: 1 (CI heavy-cloud · fork e2e 결과 확인)
- 끝낸 미룬 것: 1 (M0-1216-B 가 미룬 "storeport push · PR")
- 순증감 = **0**

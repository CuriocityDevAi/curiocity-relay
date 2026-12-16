M1-1217-G · 막힘 · storeport #588 main 받음 · 새 head 2a26633 · CI 미완(heavy-mac-pos 진행 중 · 나머지 초록)

쉬운 말 결론
1. main 을 받았다 — 충돌 없이 merge 했고(rebase 아님, 리뷰한 6a1530d 그대로) 새 head 2a26633 을 PR 가지 M1-1214-M 에 올렸다.
2. CI 는 아직 다 안 끝났다 — 옛 빨강(STALE 검사, markers-and-forbidden)은 초록이 됐고 다른 것도 다 초록인데, heavy-mac-pos 하나가 iMac 러너에서 35분 넘게 돌고 있다(상한 다 씀).
3. 아직 머지하지 말 것 — heavy-mac-pos 가 초록으로 끝나면 바로 머지해도 된다. 이 잡은 옛 head 에서는 앞 검사 빨강 때문에 건너뛰어서(skipped) 이 PR 에서 처음 도는 것이다.

막힘: 시간 상한(CI 대기 30분 + 추가 15분)을 넘기도록 heavy-mac-pos(self-hosted ci-box-storeport-heavy-imac, job 153840819980) 가 끝나지 않음. 풀 사람: 오케 — 그 잡이 끝나면 결과만 보면 된다. 계속 멈춰 있으면 러너 상태를 Kyu/러너 주인이 확인.

## 한 일 · 명령 · 종료 코드
작업 위치: ~/curiocity-live/storeport-wts/M1-1217-A (로컬 가지 M1-1214-M-wt = PR head 6a1530d, clean)
- `git fetch origin` → 0 · origin/main = 20a1933 (#595, STALE 해소 커밋 그 자체)
- `git merge --no-edit origin/main` → 0 · 충돌 없음 · 머지 커밋 2a26633 (main 에서 9파일 들어옴: anchor record-payment-dialog/pricing + external-refs README 4개)
- `bash scripts/upstream-tracking-check.sh` → 0 (외부 저장소 4곳 last_rebase=2026-12-17 fresh, PASS)
- PR 이 건드린 시험: `npx vitest run src/lib/__tests__/live-cd-connect.test.ts` (customer-display) → 0 · 13/13 pass
  (commerce-core integration-tests/pos/m1-1214-m-order-switch.spec.ts · customer-display e2e 스펙은 로컬에서 안 돌림 — 미검증, CI heavy 잡의 몫)
- `pnpm -r --if-present test` → 0 · 합계 1918 pass / 1 skip / 0 fail
  - commerce-core 1136 pass + 1 skip (93 suites) · customer-display 696 · receipt-lines 50 · event-contracts 21 · receipt-view-model 15 · wing/care-agent "no tests yet"
- `git push origin HEAD:M1-1214-M` → 0 (훅 통과, --no-verify 안 씀) · 6a1530d..2a26633
- `gh pr checks 588 --watch` (timeout 1800) → 124(시간 초과) · 이어 `gh run watch 49915306328` (timeout 900) → 124
- `gh pr comment 588` → https://github.com/CuriocityDevAi/storeport/pull/588#issuecomment-7788232375

## CI 체크 목록 (head 2a26633, 2026-12-16T22:4x UTC 기준)
| 체크 | 결과 |
|---|---|
| route | pass 17s |
| markers-and-forbidden | pass 24s (옛 head 6a1530d 에서는 failure = STALE) |
| changes-filter | pass 19s |
| check | pass 25s |
| fork e2e-cd-pos 트리거 | pass 14s |
| heavy-mac-cd | pass 7m31s |
| heavy-cloud | skipping |
| heavy-mac-pos | **진행 중** (22:09Z 시작, self-hosted iMac) |
- 별도 ci-summary 체크 이름은 목록에 아직 없음(run 49915306328 이 in_progress 라 집계 전으로 보임) — 미검증.
- mergeStateStatus = BLOCKED (heavy-mac-pos 미완 · reviewDecision 비어 있음 — GitHub 리뷰 승인 기록은 따로 확인 필요).

## 충돌 해소
- 없음. 기능 코드 · 그 밖 파일 손대지 않음(머지 커밋만).

## 선택지
- A) rebase B) merge — 브리프대로 B 채택(리뷰한 sha 보존).
- 작업 위치: PR head 6a1530d 를 가진 깨끗한 M1-1217-A worktree 사용(M1-1214-M worktree 는 0e5fe11 로 4커밋 뒤라 쓰지 않음).

## 이연 순증감
- 새로 미룬 것 1 (heavy-mac-pos 결과 확인) − 끝낸 미룬 것 1 (#588 STALE 빨강 해소) = **0**

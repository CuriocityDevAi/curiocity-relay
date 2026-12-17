R0-1217-AG · storeport #609 APPROVE · fork #366 APPROVE · blocker 0 nit 4 · 본 head 44cd625a9c3c06c247b3a2dc54e307f7e8fc8e01 / db2af49616e95da2d8b04a0d51dff8634ba68e77

## 쉬운 말 결론
1. **꺼진 화면이면 30초 뒤 풀리나**: 풀린다. 29초에는 막혀 있고 31초에 풀리며 "Customer display not responding" 이 뜬다(3번 반복 초록). 결제 뒤 입력 중이든 결제 전 입력 중(#602)이든 같다.
2. **켜진 화면에서 잘못 풀리는 길은 없나**: 찾지 못했다. 손님 화면 iPad 는 화면 상태와 상관없이 1초마다 조회한다. 서버는 그 조회만 "살아 있음"으로 적는다. POS 조회 · 결제 · Reset 은 그 기록을 바꾸지 않는다. POS 조회도 세게 일부러 망가뜨리면 새 시험이 빨강이 된다.
3. **앞 손님 번호와 결제 뒤 규칙은 그대로인가**: 그대로다. 풀려도 앞 손님 화면 · 친 번호 · 입력 상태는 남는다. 화면이 다시 붙으면 2초쯤 안에 다시 막힌다. #584 · #588 · #596 · #602 · 화면 점유 시험이 모두 초록이다.

막힌 것 없음. 코드 수정 · 커밋 없음. 남은 확인: storeport heavy-mac-cd · heavy-mac-pos · fork e2e 트리거가 리뷰 시점(05:16Z)까지 queued 였다(러너 안 잡힘 · 미검증 · 머지 전에 초록 확인 필요).

## PR 리뷰 (리포 · 번호 · head 를 시작 때와 올리기 직전에 두 번 확인 · 바뀌지 않음)
- https://github.com/CuriocityDevAi/storeport/pull/609#pullrequestreview-6385537694 · storeport/pull/609 맞음 · COMMENTED · commit 44cd625 · 첫 줄 `판정: APPROVE`
- https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/366#pullrequestreview-6385537945 · agilo-medusa-pos-fork/pull/366 맞음 · COMMENTED · commit db2af49 · 첫 줄 `판정: APPROVE`
- `gh pr review --approve` 는 "Can not approve your own pull request" 로 거절돼서 COMMENT 리뷰로 올렸다.

## REQ 판정
1. **살아 있음 기록**: `customer_display_device.updated_at` 을 바꾸는 곳은 두 군데뿐이다. ① `recordDisplayPoll`. 화면 전용 `GET /customer-display/snapshots/active` 에서만 부르고, 이 길은 기기 토큰이 있어야 하며 POS fork 는 부르지 않는다(grep 0). ② 짝짓기 upsert(`now()`). 짝 끊기(softDelete)를 하면 그 행은 목록에서 빠져 "짝 없음 = 응답 없음"이 된다. POS 조회 route · 결제 완료(`markSnapshotPaid`) · Reset(`releaseCdForRegister`) · late notice 는 `order_snapshot` 만 바꾸거나 읽기만 한다. → 채택 A 의 전제가 맞다(리뷰 본문에 표).
2. **경계**: 29초 막힘 · 31초 풀림 · 다시 조회하면 바로 막힘 · `cd_occupant`=A · `entering` · `0812` · `cd_released_at` null 그대로. `stock_location_id` 가 unique 라 **한 매장에 화면 둘은 생길 수 없다**(두 번째 짝짓기가 첫 화면을 대체). 짝지은 화면이 없으면 `cd_unresponsive=true` 다(결정 2 문구). POS 는 다른 주문이 화면을 잡고 있을 때만 그 줄을 보인다. 시각은 적는 쪽과 비교하는 쪽 모두 실제 시각(`new Date()`)이라 설계심 시계와 섞이지 않는다.
3. **G2 수정**: 기대값 3줄(A · in_progress · `payment_locked=true`)은 그대로다. 화면을 짝지어 둔 동안 보고 finally 에서 끊는다. 약해지지 않았다(15/15).
4. **POS 짝**: 두 결제 화면이 같은 `cdPaymentLock` 을 쓴다. 옛 서버면 `=== true` 가 아니어서 전처럼 잠근다. 새 서버 + 옛 POS 면 옛 로컬 판정이라 전처럼 잠근다(기능은 안 켜지지만 잘못 풀리지 않음). 서버 결제 잠금 스위치 `CD_OCCUPANCY_PAYMENT_GUARD` 는 코드 기본값이 `off` 이고, 원장(decision-kyu-20261129-2307 "켜기로 결정 · 나중에 · Kyu 가 직접")에 켰다는 기록이 없다 → 지금은 일어나지 않는다 = nit. Railway 값은 직접 보지 않았다(금지 · 미검증).
5. 시험 아래 표.

## 실제로 친 명령 (storeport = 새 worktree `~/projects/storeport-sim-wts/R0-1217-AG` · 로컬 임시 DB · PORT=25317 · 끝나고 worktree 삭제 / fork = pos-r0 worktree 에서 db2af49 · db6d202 를 차례로 꺼내 대조 · 끝나고 b86a114 로 복귀)
로그: `~/curiocity-live/r0-1217-ag-logs/`
| 명령 | 종료 | 합계 |
|---|---|---|
| `pnpm install --frozen-lockfile --prefer-offline` | 0 | — |
| `bash scripts/it.sh m0-1217-j-cd-offline-unlock` ×3 | 0 ×3 | 2/2 ×3 (`pay_locked=false last_display_poll=31s ago`) |
| `it.sh m0-1217-i-pre-pay-entry-guard` | 0 | 7/7 |
| `it.sh m0-1216-b-handover-during-entry` | 0 | 2/2 |
| `it.sh cd-occupancy-server` | 0 | 15/15 |
| `it.sh m1-1214-m-order-switch` | 0 | 3/3 |
| `it.sh m0-1213-ah-reopened-pin` | 0 | 112/112 |
| `pnpm test` (commerce-core) | 0 | 95 suites · 1149 pass · 1 skip |
| `npx tsc --noEmit` (commerce-core) | 0 | 0 |
| 망가뜨리기: admin snapshot route 에 `recordDisplayPoll` 추가 → `it.sh m0-1217-j…` (scratch · `git checkout` 으로 복구) | 1 | 2 fail / 2 (`pay_locked=true last_display_poll=0s ago`) |
| scratch 결제 전 입력(#602) + 31초 조용 (m0-1217-i 사본에 it.only · 실행 뒤 삭제) | 0 | 1/1 (첫 시도 2번은 내 시험 준비가 틀려 빨강 · 고쳐서 초록) |
| `git merge-tree --write-tree origin/main(131dd71) HEAD` · HEAD vs #606(016da34) | 0 · 0 | 충돌 없음 · main ⊆ HEAD |
| `gh pr checks 609` | — | changes-filter · check · markers-and-forbidden · route pass / heavy-mac-cd · heavy-mac-pos · fork e2e-cd-pos 트리거 **queued (04:48Z~05:16Z)** / heavy-cloud skipping |
| fork `npx vitest run __tests__/m0-1217-j-cd-offline-unlock.test.ts` | 0 | 6/6 |
| fork `npx vitest run` PR / master | 0 / 0 | 1614 / 1608 pass (+6 새 시험) · 실패 0 / 0 (M0 리포트의 "5 fail" 은 지금 master 에서 재현 안 됨) |
| fork `npx tsc --noEmit` PR / master | 2 / 2 | 15 / 15 · 목록 같음 · 새 에러 0 |
| `gh pr checks 366 -R CuriocityDevAi/agilo-medusa-pos-fork` | — | assertions · flow-tests · lint · playwright · route · unit-tests pass / e2e case 1 fail (아래) / sim-replay neutral |
| `gh run rerun 49977421746 --failed` (fork e2e 실패 잡만 다시) | — | 1차 3 fail → 2차 2 fail · 14 passed. m1-1213-t(1차 ECONNRESET)는 통과. 남은 m3-1129-c · m3-1213-j 는 master 최근 4번과 같은 실패 → 무관 |

## fork sim-replay 체크 결과 문구 (그대로)
- 체크 `sim-replay · 승인한 길` · conclusion **neutral** (gh 표시 skipping) · 2026-12-17 04:53Z · 실제 재생은 **돌지 않았다**.
- 제목: "⏹ 재생 안 함 — 러너 설정 필요 (PR 을 막지 않음)"
- 본문: "러너 설정 필요 — 재생하지 않음(중립): 러너에 POS 저장소 사본 ~/projects/pos-m3 (sim.config.json build_sources.pos.local_mirror) / 러너에 storeport 사본 ~/projects/storeport (build_sources.cd.local_mirror) / 위 사본 중 하나에 npm/pnpm 설치(Playwright 를 빌려 씀) / 채널 저장소 curiocity-sim-channel 읽기 권한 (러너 git 자격 증명 또는 저장소 시크릿 SIM_CHANNEL_TOKEN · contents:read)"

## nit 4
1. 서버 결제 잠금 스위치(tenders 409)는 `cd_unresponsive` 를 보지 않는다. 지금은 꺼져 있다. Kyu 가 켜기 전에 같은 예외를 넣어야 한다(M0 이연 그대로).
2. 결제 전 입력 중(#602)일 때 서버 `payment_locked` 는 원래부터 false 다(main 도 같음 · POS 는 무시). 스위치를 켤 때 함께 봐야 한다.
3. 새 시험에 결제 전 입력(#602) 경우가 없다. scratch 와 같은 1건을 넣기를 권한다.
4. fork sim-replay 가 러너 설정이 없어 재생하지 않는다(중립 · PR 을 막지 않음). 러너 설정은 오케 몫이다.

## 미검증
- storeport heavy-mac-cd · heavy-mac-pos · fork e2e-cd-pos 트리거(queued) — 머지 전에 확인.
- 개발 서버 Railway 의 실제 `CD_OCCUPANCY_PAYMENT_GUARD` 값(직접 조회 금지 · 코드 기본값과 원장 기록으로 판정).
- 실제 iPad 와이파이 끄기 실기(Kyu).

## 이연
순증감 **+1** (새로 미룸 1: 새 시험에 결제 전 입력(#602) 경우 넣기(nit 3) / 끝냄 0. 결제 잠금 스위치 건은 M0 이연 그대로라 증감 없음).

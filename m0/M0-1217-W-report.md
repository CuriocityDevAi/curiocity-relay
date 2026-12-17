M0-1217-W · 착지 · storeport PR #613 (POS PR 없음) · 입력 중 거절 안내 · main 빨강 6 → 가지 0

## 쉬운 말 결론
1. 손님 A 가 손님 화면에서 번호를 넣는 중에 캐셔가 다른 주문 B 에서 Ask phone 을 누르면, 이제 실제 POS 에서도 "Display busy — 다른 주문 입력 중" 안내가 뜬다. A 화면과 넣던 번호는 그대로다.
2. "10분이 지나면 풀린다"는 주석은 iPad 조회가 끊겼을 때만 맞아서 바로잡았다. iPad 가 켜져 있으면 푸는 길은 캐셔 Reset 이다.
3. 거절된 뒤 B 가 다시 번호 입력을 시작할 수 있는 길 5가지(Skip · Reset · 번호 확인 · 결제 뒤 Skip · 조회 끊김 10분)를 시험으로 남겼다. 모두 초록이다.

## PR
- https://github.com/CuriocityDevAi/storeport/pull/613 · 가지 `M0-1217-W` · head 5df9224 · 바탕 origin/main 129a530 · 머지 안 함
- 워크트리: `~/curiocity-live/storeport-wts/M0-1217-W`

## 선택지 · 채택 · 이유
- 선택지: (A) 서버가 대상 주문이 입력 중이면 POS 출처 start_entry 를 `phone_entry_busy` 로 답한다 / (B) POS 가 snapshot_id 를 보내 #602 형제 검사에 닿게 한다.
- 채택: (A) 서버.
- 이유: POS 는 이미 `phone_entry_busy` 토스트를 가지고 있다(pos origin/master b3ad5a9 `components/customer-display/useAskPhoneOnDisplay.ts` · "Display busy" + `Other order <id> entering…`). 그래서 POS PR 이 필요 없고, 모든 Ask phone 경로를 서버 한 곳에서 덮는다.

## 건드린 파일 (범위 메모)
- `apps/commerce-core/src/lib/customer-flow/orchestrator.ts` — start_entry 거절 부분 +17줄. #602 `phone_entry_busy` 형제 검사가 있는 곳의 `invalid_transition` 직전이다. ⚠ 발부서에는 `service.ts` 로 적혀 있지만, #602 의 그 검사(`prePayBusy`)는 orchestrator.ts 에 있다. service.ts 에는 start_entry 거절 코드가 없다. 같은 지점을 가리킨 것으로 보고 진행했다.
- `apps/commerce-core/src/modules/register_session/lifecycle.ts` — 주석만 바꿨다(nit 2).
- `apps/commerce-core/integration-tests/pos/m0-1217-i-pre-pay-entry-guard.spec.ts` — (r) 와 y1~y5 를 추가했다.
- 새 파일 없음 → feature-map 변경 없음(세 파일 모두 이미 등록됨).
- 손대지 않음: patchSnapshotReceiptByOrder · markSnapshotPaid · 조회 기록 · cd_unresponsive · 포인트/PIN 규칙. 시간 초과 닫기도 넣지 않았다.

## 실제로 친 명령 · 종료 · 합계 (로그: /private/tmp/claude-501/s/092514900606/scratchpad/logs/)
| 명령 | 종료 | 합계 | 로그 |
|---|---|---|---|
| `pnpm install --frozen-lockfile --prefer-offline` | 0 | — | install.log |
| 빨강: main 129a530 + 새 시험 `bash scripts/it.sh m0-1217-i` | 1 | 6 failed / 13 ((r) 응답 = `invalid_transition` · y1~y5 는 그 단계에서 막힘) | it-red-main.log |
| 가지 1차 `it.sh m0-1217-i` | 1 | 1 failed / 13 (y4: 결제 뒤 Skip 은 건너뜀 화면 10초를 지켜서 → 시험에 10초 경과 반영) | it-green-1.log |
| 가지 `it.sh m0-1217-i` | 0 | 13/13 | it-green-2.log |
| 반복 `it.sh m0-1217-i` × 10 | 0 | 10/10 (매회 13/13) | rep-1..10.log |
| 망가뜨리기: orchestrator 고침만 stash → `it.sh m0-1217-i` → 복구 (scratch · 커밋 안 함) | 1 | 6 failed / 13 (r · y1~y5) | mutation.log |
| `it.sh m0-1217-j-cd-offline-unlock` | 0 | 2/2 | it-m0-1217-j-*.log |
| `it.sh m0-1216-b-handover-during-entry` | 0 | 2/2 | it-m0-1216-b-*.log |
| `it.sh cd-occupancy-server` | 0 | 15/15 | it-cd-occupancy-server.log |
| `/admin/pos/customer-flow` 쓰는 다른 시험 9개(m3-1213-q 46 · m1-1213-q 28 · loyalty-off-no-phone 25 · m0-1213-ah 112 · cd-pos-sync-v4 4+3+20 · m0-1129-c-race 2 · v4-next-customer 4 · m1-1214-m 3 · pos-cd-sync 31+8 skip) | 0 | 전부 초록 | it-*.log |
| `pnpm test` (commerce-core) | 0 | 95 suites · 1159 passed · 1 skipped | unit.log |
| `npx tsc --noEmit` | 0 | 에러 0 | tsc.log |
| `pnpm run check:pr` (커밋 뒤) | 0 | PASS=5 FAIL=0 | check-pr-2.log |
| `git push -u origin M0-1217-W` (pre-push 훅 포함 · --no-verify 안 씀) | 0 | — | — |
| `gh pr checks 613` | — | check · changes-filter · markers-and-forbidden · route = pass / heavy-cloud skipping / heavy-mac-cd · heavy-mac-pos · fork e2e-cd-pos 트리거 = pending | — |

## 미검증
- heavy-mac-cd · heavy-mac-pos · fork e2e-cd-pos 트리거: 리포트 시점에 pending 이었다. 무거운 시험이라 상태만 적는다.
- 실제 iPad · POS 화면의 토스트 모양. POS 코드를 읽어서 확인했고, 서버 응답은 시험으로 확인했다. Kyu 실기는 개발 서버 배포 뒤에 한다.

## 관찰 (고치지 않음 · 범위 밖)
- A 를 결제한 뒤 Skip 하면, 건너뜀 화면 10초 동안은 register 만 보내는 Ask phone 의 대상이 A 로 잡힌다. 이 동안의 동작은 기존 "Ask again" 흐름 그대로이고, 이번 변경과 무관하다. y4 는 10초가 지난 뒤를 시험한다.

## 이연
- 순증감 **−1**: 이번에 끝낸 미룬 것 1개(H-1217-18 · R0-1217-AC nit 3), 새로 미룬 것 0개.

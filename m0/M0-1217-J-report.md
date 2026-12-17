M0-1217-J · 착지 · storeport PR #609 (+ POS PR #366) · 꺼진 손님 화면 30초 뒤 결제 버튼 풀기 · main 빨강 2 → 가지 0

## 쉬운 말 결론
1. 손님 화면이 30초 동안 서버에 조회하지 않으면(꺼짐 · 와이파이 끊김 · 짝지은 화면 없음) POS 다음 주문의 결제 버튼이 풀리고 "Customer display not responding" 한 줄이 보인다.
2. 앞 손님이 넣던 번호는 닫지 않는다. 손님 화면이 다시 붙으면 원래대로 막힌다. 29초 끊김으로는 풀리지 않는다.
3. 전에는 POS 의 조회도 화면 조회로 세어 꺼진 화면이 늘 "0초 전 연결됨"이었다. 이제 서버는 손님 화면의 조회만 센다. 실제 iPad 확인은 Kyu 실기가 남았다(미검증).

막힌 것 없음. 단, 파일 주인 범위 밖 시험 파일 1개를 최소로 고쳤다(아래 "범위 밖").

## PR
- storeport https://github.com/CuriocityDevAi/storeport/pull/609 · 가지 `M0-1217-J` · HEAD 44cd625 (커밋 4ec96a5 + origin/main 131dd71 머지)
- POS fork https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/366 · 가지 `M0-1217-J` · db2af49 (master db6d202 기준)
- 머지 안 함.

## 실측 (명령 · 종료 코드 · 합계 · 로그)
로그 폴더: `~/curiocity-live/m0-1217-j-logs/`
| 명령 | 종료 | 결과 | 로그 |
|---|---|---|---|
| `bash scripts/it.sh m0-1217-j-cd-offline-unlock` (서버 코드 = main 65434d9) | 1 | 2 fail · `pay_locked=true last_display_poll=0s ago` → (a)(b) 둘 다 빨강 | red-main.log |
| 같은 명령 (가지) | 0 | 2/2 · `pay_locked=false last_display_poll=31s ago` | green-1.log |
| 같은 명령 ×10 (PORT=24877) | 0 ×10 | 10/10 | rep-1..10.log |
| 망가뜨리기: POS 조회도 화면 조회로 세게 되돌림 (scratch · 복구 · 커밋 안 함) | 1 | 2 fail (다시 0s ago · 막힘) | mutation.log |
| `it.sh m0-1217-i-pre-pay-entry-guard` | 0 | 7/7 | reg-m0-1217-i-*.log |
| `it.sh m0-1216-b-handover-during-entry` | 0 | 2/2 | reg-m0-1216-b-*.log |
| `it.sh cd-occupancy-server` | 1 → 0 | 1 fail(G2) → G2 수정 뒤 15/15 | reg-cd-occupancy-server(-2).log |
| `it.sh m1-1214-m-order-switch` (#588) | 0 | 3/3 | reg-m1-1214-m-*.log |
| `it.sh m0-1213-ah-reopened-pin` (#584) | 0 | 112/112 | reg-m0-1213-ah-*.log |
| `bash scripts/it.sh` (pos + loyalty 전체 · PORT=24931) | 0 | 92/92 파일 | it-all.log |
| `pnpm test` (commerce-core 단위) | 0 | 94 suites · 1146 pass · 1 skip | unit.log |
| `npx tsc --noEmit` (commerce-core) | 0 | 에러 0 | – |
| `pnpm run check:pr` (main 머지 뒤) | 0 | PASS=5 FAIL=0 | check-pr-2.log |
| 머지 뒤 새 시험 다시 | 0 | 2/2 | green-merged.log |
| `bash scripts/naming-check.sh` | 0 | PASS | – |
| POS `npx vitest run __tests__/m0-1217-j-cd-offline-unlock.test.ts` | 0 | 6/6 | – |
| POS `npx vitest run` 전체 | 1 | 1609 pass · 5 fail = `m1-1127-m-receipt-lines-sync` (master 에서도 5 fail · 형제 storeport 해시 비교 · 무관) | pos-unit.log |
| POS `npx tsc --noEmit` | 2 | 19건 모두 master 에 있던 것(FlashList 등) · 새로 0 | pos-tsc.log |
| POS eslint (바뀐 4파일) | 0 | error 0 | – |

CI (push 뒤 · 빠른 체크):
- storeport #609: changes-filter · check · markers-and-forbidden · route = pass. 무거운 heavy-mac-cd · heavy-mac-pos · fork e2e-cd-pos 트리거 = 제출 때 pending (상태만).
- POS #366: assertions · flow-tests · lint · route · unit-tests = pass. playwright = pending. `e2e · case 1 (실서버)` = fail — 이번 변경과 무관. 같은 e2e-cd-pos 가 master db6d202 · 9c5fa3b 에서도 계속 실패 중이고, 실패한 곳(`m1-1213-t` Points earned 안 보임 · `m3-1129-c` · `m3-1213-j` · ECONNRESET)은 손님 화면 적립 흐름이다. 새 서버 칸이 없는 서버라 이번 POS 변경은 동작을 바꾸지 않는다.

## 29 / 31초 표 (새 통합 시험)
| 상황 | 결제 버튼(POS 판정식) | cd_unresponsive | 마지막 화면 조회 |
|---|---|---|---|
| 화면 켜짐 | 막힘 | false | 0초 전 |
| 29초 조용 | 막힘 | false | – |
| 31초 조용 (main) | **막힘** | 없음 | **0초 전** |
| 31초 조용 (가지) | 풀림 | true | 31초 전 · A 번호 `0812` · `entering` · 안 놓임 |
| 화면 다시 조회 | 막힘 | false | 5초 안 |

## 선택지 · 채택 · 이유
- 서버: (A) 기기 기록 `customer_display_device.updated_at` 에 화면 조회만 적기 (B) 새 칸 + 마이그레이션 (C) 주문 기록 `polled_at` 을 화면 길에서만 → A 채택. DB 구조 변경 금지 조건에 맞고, C 는 POS 결제 완료 애니메이션 · QRIS 안내가 `polled_at` 을 읽어 영향이 크다.
- "짝지은 화면 없음"도 응답 없음으로 본다(결정 2 문구). 살아 있음은 실제 시각으로 적고 비교한다(설계심 시계와 섞이지 않게).
- POS: 판정 함수 `cdPaymentLock` 을 `pos-loyalty.ts` 에 두고 두 화면이 같이 쓴다. "응답 없음" 줄은 다른 주문이 손님 화면을 잡고 있어 원래라면 잠겼을 때만 보인다(화면 없는 매장에 늘 뜨지 않게). POS 에는 i18n 틀이 없어 키 → 영어 문구 표(`CD_LOCK_COPY['checkout.cd_unresponsive']`)로 두었다.

## 건드린 파일
- 서버: `src/api/customer-display/snapshots/active/route.ts` · `src/api/admin/pos/registers/[id]/snapshot/route.ts` · `src/modules/register_session/service.ts`(recordDisplayPoll · displayLastSeenAt · isDisplayUnresponsive · getDeviceStatus 가 같은 기록을 읽음) · `integration-tests/pos/m0-1217-j-cd-offline-unlock.spec.ts`(새) · `docs/feature-map.yaml` 1줄
- POS: `api/hooks/pos-loyalty.ts` · `app/checkout/[draftOrderId].tsx` · `app/checkout/tender-cash/[draftOrderId].tsx` · `__tests__/m0-1217-j-cd-offline-unlock.test.ts`(새)
- 손대지 않음: `patchSnapshotReceiptByOrder` · `markSnapshotPaid` · M0-1217-I 번호 흐름 · Reset · 포인트/PIN 규칙(#584).

## 범위 밖 (알림)
- `integration-tests/pos/cd-occupancy-server.spec.ts` G2: 짝지은 손님 화면 없이 `payment_locked=true` 를 기대하던 시험이라 결정 2 와 부딪혔다. 잠금을 확인하는 동안만 손님 화면을 짝지어 두고 끝나면 끊도록 고쳤다(시험만 · 기대값 그대로 · +11/−5줄). 받아들일 수 없으면 R0 이 되돌리라고 판정하면 된다.
- 상한 60분을 넘겼다(전체 통합 92파일 실행 시간 때문). 서버 · POS PR 둘 다 열었다.

## Kyu 실기 (개발 서버 배포 뒤 · 미검증)
- 손님이 번호를 넣는 중 손님 화면 iPad 의 와이파이를 끄고 30초 기다리면 POS 다음 주문 결제 버튼이 풀리고 "Customer display not responding" 이 보이면 정상.
- 와이파이를 다시 켜면 표시가 사라지고 다시 막힘.
- 손님 화면이 켜져 있는 동안에는 30초가 지나도 계속 막혀 있어야 정상.
- 두 PR 이 다 배포되어야 보인다. 어느 쪽이 먼저 배포되어도 안전하다(옛 POS 는 새 칸을 무시하고, 옛 서버면 POS 가 전처럼 잠근다).

## 미검증
- 실제 iPad · POS 앱 화면(위 실기).
- 30초가 매장 와이파이에 맞는지(시험은 29초 = 막힘 · 31초 = 풀림만 확인).
- 무거운 CI(heavy-mac-* · playwright)의 최종 결과.

## 이연
순증감 **0** (새로 미룸 1: 서버 결제 잠금 스위치(tenders 405/409 · 기본 꺼짐)가 `cd_unresponsive` 를 보지 않음 — 스위치를 켜면 POS 가 풀어도 서버가 거절할 수 있음 / 끝냄 1: plan.json held order 1 의 "꺼진 손님 화면 30초 뒤 결제 버튼 풀기" (Kyu 실기 남음)). QRIS "여기서 스캔" 안내는 그대로 `polled_at` 기준(M3-1214-H 이연 그대로 · 증감 없음).

M2-1212-H 완료 · PR 열림(머지 전) · storeport CI 초록 — 단, 머지하면 적립 꺼진 곳의 POS 번호 버튼이 바로 사라지고, fork e2e 는 따로 손봐야 함

**쉬운 말 결론**
1. 서버가 "적립 켜짐/꺼짐"을 손님 화면 자료와 POS 설정 응답에 실어 보내게 했고, 꺼짐→켜짐→꺼짐이 바로 반영되는 것을 실제 서버에서 확인했습니다.
2. 지시문은 "화면 변화 없음"이었지만 POS 앱이 이미 서버의 버튼 목록을 쓰고 있어, 적립이 꺼진 곳에서는 이 PR 만으로도 Ask phone · Re-enter 버튼이 사라집니다(코드 확인 · 화면은 미검증). 켜진 곳은 그대로이고 Kyu 실기는 없습니다.
3. POS 앱 쪽 자동 화면 테스트(fork e2e)는 이 PR 없이도 이미 실패 중이며, 이 PR 때문에 1건(case1c)이 더 걸리는 것으로 보입니다. 시험 DB 에서 적립을 켜는 후속 일감이 필요합니다.

PR: https://github.com/CuriocityDevAi/storeport/pull/554 (브랜치 `M2-1212-H` · 커밋 5ba29c9)

## 추가한 필드 (W2~W5 가 읽는 곳)
- `OrderSnapshot.loyalty_enabled?: boolean` — `apps/commerce-core/src/types/customer-display.ts:257`
- 채우는 곳 `attachEarnPreviewToSnapshot` — `apps/commerce-core/src/lib/loyalty/snapshot-earn.ts:97` (필드 :123 · 꺼짐이면 `customer_flow.actions=[]` :125)
- 설정만 읽는 함수 `loadLoyaltyEnabled` — 같은 파일 :53 (W2 서버 거절에서 그대로 사용 가능)
- `GET`/`PUT /admin/pos/settings` 응답 **최상위** `loyalty_enabled` (`settings` 안 아님) — `apps/commerce-core/src/api/admin/pos/settings/route.ts:86`, `:228`
- **읽는 규칙: 필드가 없으면 = 켜짐.** `=== false` 일 때만 숨김. 타입 주석과 PR 본문에 명시.
- 설정 캐시 없음 → 저장 다음 응답부터 반영. 브랜드 공통이며 매장별 스위치 없음.

## W2~W5 가 주의할 것
- `ask-phone-on-display` · `phone-entry` 라우트가 돌려주는 스냅샷에는 깃발이 없습니다(=켜짐으로 읽힘). 파일 주인 밖이라 두었습니다. W2 거절 응답에 스냅샷을 실으면 깃발도 실어야 합니다.
- 스냅샷이 `null` 인 응답에는 깃발이 없습니다. POS 는 이때 설정 응답 값을 써야 합니다.

## 테스트
- `tsc --noEmit` 에러 0
- 단위: 85 suites · 1002 passed · 1 skipped
- `pnpm run check:pr` exit 0 · PASS=5 FAIL=0 (`checkpr.log`) — PR 을 연 뒤에 돌려 본문에 덧붙였습니다.
- 통합(로컬 일회용 DB · `it.log`): loyalty-enabled-flag 1 · cd-pos-sync-v4 20 · next-customer 4 · pos-chip-skipped 3 · link-earn 7 · customer-link 12 · m0-1212-e 13 · checkout-snapshot 7 = 67 passed
- storeport CI: check · markers-and-forbidden · route · changes-filter · heavy-mac-cd · heavy-mac-pos 모두 pass (heavy-cloud 는 skip) · mergeState CLEAN
- 기존 통합 spec 3개(cd-pos-sync-v4 · -next-customer · -pos-chip-skipped)는 적립 꺼짐 기본값에서 `actions` 를 검사하고 있어, 적립을 켠 상태로 돌리도록 고쳤습니다. 기대값은 그대로입니다.

## 실서버 실측 (포트 8091 · `measure-8091.log`)
| 설정 | 손님 화면 · POS 레지스터 | POS 설정 |
|---|---|---|
| 꺼짐 | `false` · `actions=[]` · 예상 적립 0 | `false` |
| 켜짐 | `true` · `['ask']` · 330 | `true` |
| 다시 꺼짐 | `false` · `[]` · 0 | `false` |

## 계획서 재현 절차 판정: 그대로는 안 됨
- Air 에서 8097 은 금지 범위(8093~8098) → 8091 사용
- `SIM_APP_ID=meros-pos-cd` 를 안 주면 `unbound variable` 로 종료 (실제로 겪음)
- fallback seed 는 꺼짐이 아니라 **켜짐**으로 시작
- 설정 저장 본문에 `reason` · `apply` 필요. 계획서 본문 그대로면 400. 고친 본문: `{"settings":{"enabled":false},"reason":"sim toggle","apply":{"mode":"now"}}`
- "꺼짐이면 키패드 안 뜸"은 W2·W3 전에는 확인 불가 — 미검증

## fork e2e (PR 댓글에도 기록)
| 런 | storeport | 결과 |
|---|---|---|
| 48981692664 | 이 PR | 7 failed · 1 passed · 1 skipped |
| 48982466953 | main c1f8413 | 4 failed · 1 flaky · 3 passed · 1 skipped |
- main 도 이미 실패: case1 · case1b · case1c 가 결제 버튼 단계에서 멈춤.
- case1c: 이 PR 런은 `cd-phone-status-reenter` 가 없어 실패. 적립 꺼진 시험 DB 와 일치하지만 main 런은 그 단계까지 못 가 직접 비교 불가(추론).
- m1-1129-e · handover · 3-6(b) 는 이 PR 런에서만 실패(결제 버튼 단계 · 각 1회 실행 · 원인 미판정).
- 중간에 짧은 SHA 로 건 런 48982355667 은 체크아웃 실패로 무효입니다.
- 로그: `fork-e2e-48981692664.log` · `fork-e2e-baseline-48982466953.txt`

## 후속 (오케 판단 필요)
1. fork e2e 시험 DB 에서 적립 켜기 (`start-test-env.sh` 또는 storeport `seed-soopsok.ts`) — 범위 밖이라 안 고침
2. fork e2e 의 결제 버튼 단계 실패(main 에서도 발생) 진단
3. 이 PR 머지 시점: 적립 꺼진 운영 매장에서 POS 버튼이 W4 전에 사라져도 되는지 (R093 방향과는 일치)

## 선택 (선택지 · 채택 · 이유)
`actions` 비우는 위치: A `lifecycle.ts` 에 설정 전달 / B 스냅샷 공통 함수에서 덮어쓰기
채택 B — `lifecycle.ts` 는 고치지 않음
이유: 공통 함수가 이미 설정을 읽고 스냅샷 조회 라우트가 모두 거칩니다.

## 이연 순증감: +3 (새로 미룸 3 · 끝낸 것 0)
- fork e2e 적립 켜기 · 두 라우트 응답의 깃발(W2) · 계획서 재현 절차 문구 수정

증거 폴더: `/Users/kyu.lee/.hub-runner/reports/m2/M2-1212-H/`

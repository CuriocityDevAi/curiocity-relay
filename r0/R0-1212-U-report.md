R0-1212-U 완료 · storeport #554 리뷰 = APPROVE · blocker 0 · nit 3 — 머지해도 됨(머지는 오케)

**쉬운 말 결론**
1. 서버가 "적립 꺼짐/켜짐"을 손님 화면과 POS 설정 응답에 제대로 실어 보냅니다. 켜 둔 상태에서는 그 값 하나가 늘어난 것 말고 달라진 응답이 없습니다.
2. 설정을 바꾸면 바로 다음 응답부터 새 값이 나옵니다(40번 바꿔 40번 모두).
3. 운영 설정이 꺼짐이면 이 PR 배포 즉시 POS 의 번호 버튼이 사라집니다(R093 방향과 일치). 손님 화면 키패드는 W2·W3 전까지 그대로 뜹니다.

PR 코멘트: https://github.com/CuriocityDevAi/storeport/pull/554#issuecomment-7653561143

## 오케가 볼 것
- W3 지시문에 추가: 손님 화면 앱이 `app/index.tsx:411` 부근에서 자료를 다시 만들며 깃발을 빠뜨립니다. 여기를 고치지 않으면 W3 화면 규칙이 동작하지 않습니다.
- W4 지시문에 추가: POS 설정 훅 `api/hooks/pos-settings.ts` 가 최상위 깃발을 버리고, 이 훅을 쓰는 화면도 아직 없습니다.
- W5 지시문에 추가: 결제완료 화면의 "Not confirmed · Link customer" 버튼도 숨김 대상입니다.
- fork e2e 시험 DB 에서 적립 켜기 일감이 필요합니다(M2-1212-H 가 이미 제기).

## 실행 증거
- 합본: main `f0659f9` + PR `5ba29c9` · 충돌 없음 · #552/#553 과 겹치는 파일 0개
- `npx tsc --noEmit` exit 0 · `pnpm test` exit 0 (85 suites · 1002 passed · 1 skipped)
- `bash scripts/it.sh <spec>` 모두 exit 0 · 합계 134 passed · 8 skipped · 0 failed
- PR 이전 코드 + 새 테스트: 통합 exit 1 (`Expected false / Received undefined`) · 단위 exit 1 (2 failed · 8 passed)
- PR 전/후 응답 비교: 켜짐 55개 중 `loyalty_enabled` 추가 48곳 외 차이 0 (시각·ID 제외)
- CI 필수 5개 pass (base 는 #553 머지 전 `c1f8413`)
- 로그(임시 폴더 · 정리되면 사라짐): `/private/tmp/claude-501/s/277291101471/scratchpad`
- 응답 비교용 임시 테스트는 커밋하지 않았고, 리뷰용 worktree 2개는 지웠습니다. 코드 수정 · 커밋 0. 시험은 일회용 DB 에서만 했고 8093~8098 서버는 쓰지 않았습니다.

## 이연 순증감: 0 (새로 미룬 것 0 · 끝낸 것 0)
위 "오케가 볼 것"은 이미 잡힌 W3~W5 와 기존 후속에 붙일 내용이라 새 이연으로 세지 않았습니다.

---
# PR 코멘트 전문

R0-1212-U · storeport #554 · APPROVE · blocker 0 · nit 3

**쉬운 말 3줄**
1. 서버가 "적립 꺼짐/켜짐"을 손님 화면과 POS 설정 응답에 제대로 실어 보냅니다. 적립을 켜 둔 상태에서는 이 값 하나가 늘어난 것 말고 달라진 응답이 없습니다.
2. 설정을 바꾸면 바로 다음 응답부터 새 값이 나옵니다(40번 바꿔 40번 모두 · 응답 2~8ms).
3. 이 PR 은 알려주기만 합니다. 꺼져 있어도 서버는 아직 번호 입력을 받아 주고(W2), 손님 화면 키패드도 그대로입니다(W3).

기준: main `f0659f9`(#552 · #553 포함) + PR `5ba29c9` 합본 · 충돌 없음. 일회용 시험 DB 에서 HTTP 로 실행했습니다.

## 항목별
| # | 확인 | 결과 |
|---|---|---|
| 1 | 깃발 값 · "없으면 켜짐" 규칙 | ✅ 꺼짐 `false` / 켜짐 `true`. 손님 화면 · POS 레지스터 · POS 설정(브랜드/매장 조회 · GET/PUT) 모두 확인. 규칙은 타입 주석과 PR 본문에 있음 |
| 2 | 꺼짐 → `actions=[]` | ✅ 모든 상태에서 `[]`. 이 목록의 값은 `ask` · `reenter` · `ask_again` 뿐이고 모두 번호 관련. `reset` · `cancel_entry` 는 별도 동작이라 꺼짐에서도 `ok:true` |
| 3 | 즉시 반영 | ✅ 서버 캐시 없음 · 저장 뒤 첫 POS 설정 응답에 40/40 반영. 손님 화면 · 레지스터 스냅샷은 전환마다 다음 응답에서 확인. 앱이 보는 시점은 아래 "지연" |
| 4 | 켜짐일 때 차이 | ✅ 같은 시나리오 응답 55개를 PR 전/후 비교(시각 · ID 는 가리고 비교): `loyalty_enabled` 추가 48곳(스냅샷 44 · 설정 4) 외 차이 0 |
| 5 | 옛 앱 호환 | ✅ 코드 확인. 손님 화면 `snapshot-source.ts` 와 POS `pos-loyalty.ts` · `pos-settings.ts` 는 받은 JSON 을 타입만 붙여 쓰고 엄격한 파서가 없음 |
| 6 | 매장별로 읽히는 표현 | ✅ 코드 이름 · 주석은 "브랜드 공통". PR 본문 일부만 nit 2 |
| 7 | #552 · #553 과 겹침 | ✅ 같은 파일 0개. 합본 `tsc` 에러 0 · 단위 1002 passed / 1 skipped · 통합 134 passed / 8 skipped / 0 failed |
| 8 | W2~W5 시작 가능 | ✅ 가능. 단, 아래 "다음 일감" 을 같이 처리해야 함 |
| 9 | 테스트가 진짜인지 | ✅ PR 이전 코드에서 통합 `loyalty-enabled-flag` 실패(`Expected false / Received undefined`) · 단위 `snapshot-earn` 2건 실패 |
| 9 | CI 필수 5개 | ✅ `route` · `markers-and-forbidden` · `changes-filter` · `heavy-mac-pos` · `heavy-mac-cd` 모두 pass (base 는 #553 머지 전 `c1f8413`) |
| 참고 | 계획서 재현 절차 | ✅ 고친 절차가 PR 본문에 있음. 그 절차 자체는 다시 돌리지 않음 |

통합 내역: flag 1 · cd-pos-sync-v4 계열 27 · link-earn 7 · customer-link 12 · m0-1212-f 15 · m0-1212-e 13 · register-snapshot 5 · checkout-snapshot 7 · pos-cd-sync 31 · cd-full-flow 8 · customer-display-link-phone 6 · post-pay-link-balance 2

**지연(앱이 보는 시점 · 코드 기준)**: 손님 화면 약 1초. POS 는 결제 화면 1초 · 번호 입력 중 0.7초 · 장바구니 화면 최대 10초. 예약 변경은 5분마다 도는 작업이 적용한 뒤부터.

## 필드 이름과 위치 (그대로 쓰면 됨)
경로 앞부분은 `apps/commerce-core/src/`
- 손님 화면 · POS 스냅샷: `snapshot.loyalty_enabled?: boolean` — 타입 `types/customer-display.ts:257` · 채움 `lib/loyalty/snapshot-earn.ts:123` · `actions=[]` 는 `:125`
- POS 설정: 응답 **최상위** `loyalty_enabled` (`settings` 안이 아님) — `api/admin/pos/settings/route.ts:86`(GET) · `:228`(PUT)
- 서버에서 읽기: `loadLoyaltyEnabled(container)` — `lib/loyalty/snapshot-earn.ts:53`
- 규칙: **`=== false` 일 때만 숨김. 없으면 켜짐.**

## nit (머지 막지 않음)
1. `phone-entry/route.ts:146,164` · `ask-phone-on-display/route.ts:65` 가 돌려주는 스냅샷에는 깃발이 없어 꺼짐이어도 "켜짐"으로 읽힙니다. PR 본문이 이미 W2 로 넘겼습니다. `phone-entry` 는 실제 응답으로, `ask-phone-on-display` 는 코드로 확인했습니다.
2. PR 본문의 "적립이 꺼진 매장 / 켜진 매장" 은 매장별 스위치처럼 읽힐 수 있습니다. 본문에 "브랜드 공통" 설명은 있습니다.
3. PR 본문은 Ask again 이 "사라진다"고만 적었는데, 결제완료 화면의 `unconfirmed` 상태에서는 그 자리에 **"Not confirmed · Link customer"** 버튼이 나타납니다(fork `CustomerPhoneStatus.tsx` 의 `unconfirmed` 분기 · 코드 확인).

## 다음 일감이 챙길 것
- **W2**: 꺼짐에서 `start_entry` · `submit_phone` · `confirm` · `phone-entry` 가 지금은 모두 성공합니다(실측). 거절을 넣고, 스냅샷을 돌려주는 곳은 nit 1 의 깃발도 실어야 합니다.
- **W3**: `apps/customer-display/app/index.tsx:411` 부근에서 `cdSnapshot` 을 필드별로 다시 만들기 때문에 **깃발이 여기서 빠집니다**. 이 자리와 `src/types/order-snapshot.ts` · `src/types/cd-sync-contract.ts` 에 추가해야 합니다. 결제 3초 뒤 자동 키패드는 `actions` 를 보지 않으므로 따로 막아야 합니다.
- **W4**: `api/hooks/pos-settings.ts` 는 `raw.settings` 만 돌려줘 최상위 깃발을 버립니다. 이 훅은 쓰는 화면이 없고, 매장이 선택되지 않으면 요청하지 않으며, 주기적 재조회도 없습니다. 스냅샷이 있으면 스냅샷 값을 우선하는 편이 빠릅니다. `lib/loyalty-snapshot.ts` 타입에도 필드가 필요합니다.
- **W5**: 결제완료 Link customer 를 숨길 때 nit 3 의 버튼도 포함해야 합니다.
- **fork e2e**: 시험 DB 에서 적립을 켜야 Re-enter 를 기대하는 케이스가 통과할 수 있습니다.

## 미검증
- 실제 POS · 손님 화면에서의 모습(화면을 띄우지 않음)
- 지금 설치된 앱 빌드 자체(저장소 코드로만 확인)
- 운영 설정이 지금 켜짐인지 꺼짐인지 — 꺼짐이면 이 PR 배포 즉시 POS 번호 버튼이 사라집니다(R093 방향과 일치)
- 예약 변경이 적용된 뒤의 깃발 값
- fork e2e 실패 원인 · 합본에서의 전체 통합 시험(위 목록만 실행)

🤖 Generated with [Claude Code](https://claude.com/claude-code)

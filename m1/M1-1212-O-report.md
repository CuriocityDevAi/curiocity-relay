PASS 264 a609ce49b — 적립 명세의 틀린 6곳과 "캐셔가 직접 붙인 손님은 확인으로 인정" 확정을 문서에 반영했습니다 (머지 안 함)

## 쉬운 말 결론
1. 명세를 지금 코드(storeport 372f77a)에 맞췄습니다. 문서 두 개만 고쳤고, 환불 · 회수 부분은 storeport #557 이 머지된 뒤 고치기로 표시만 했습니다.
2. "캐셔 직접 연결 = 인정"에는 코드상 빈틈이 있어 보입니다. 같은 주문에 손님 화면 번호 입력이 열렸다가 확인 없이 끝나면, 캐셔가 붙였어도 결제 때 적립되지 않습니다(코드만 읽은 판단).
3. 번호를 A에서 B로 바꿀 때 A 회수가 실패하면, 포인트는 A에 남고 B는 못 받는 것으로 읽힙니다(역시 실행은 안 해 봤습니다).

## 항목 1~9 처리
| # | 내용 | 처리 |
|---|---|---|
| 1 | 요약표 · §1.2 적립 조건 | 완료 — "paid 이고, 흐름 상태가 있으면 confirmed. 없으면 확인 없이 적립" |
| 2 | §1.4 `phone_e164` 주의 · 알려진 한계 | 완료 — 결정 ⑤ 보다 넓다고 명시. 악용 절차는 안 적음 |
| 3 | 결정 원장 문구 인용 | 완료 — ⑤ 행 원문 그대로 |
| 4 | 취소 · 환불 미검사 주의 | 완료 — #557 뒤 일감 예정 한 줄 포함 |
| 5 | 없는 경로 교체 (§1.3 · §2.3 · §3.3) | 완료 — 같이 틀린 손님 화면 `파일:줄`(EarnedPanel · selector)도 현행으로 |
| 6 | "M0-1126-P 진행 중" · 번호 변경 로직 | 완료 — 요약표 · §3.3 · §6(Re-enter · PB1). §3.2 "한 트랜잭션"은 현행과 다르다고 주의만 붙임 |
| 7 | 캐셔 직접 연결 확정 | 완료 — 원문 "인정" · 인정 범위 · 손님 화면 길 · 위험 |
| 8 | 적립 꺼짐 §8 | 완료 — 서버 깃발 구현됨 · 화면 미반영 · 만료는 꺼짐이면 안 돎 · Q1~Q3 "결정 대기"를 A 확정으로. INDEX 2줄도 갱신 |
| 9 | §7 변경 이력 | 완료 |

## 코드와 달랐던 점 (리뷰 6건 외에 새로 본 것)
- #553 때문에 "영수증 번호가 없으면 적립 안 함 · Admin · 온라인 주문은 적립 안 됨"이 틀려졌습니다. 결제 완료 판정 · 이미 적립된 주문 제외 조건으로 다시 썼습니다.
- §8 "만료는 그대로"는 읽는 사람이 만료가 계속 돈다고 볼 수 있었습니다. 코드는 꺼짐이면 아무것도 안 합니다(`lib/loyalty/expiry-runner.ts:78-85`).
- **확인 필요 (결과물 2번):** `subscribers/loyalty-earn-on-paid.ts:163-166` 은 누가 붙였는지가 아니라 손님 흐름 상태로 가릅니다. Kyu "인정"과 어긋날 수 있습니다. 명세에는 "읽기 판정 · 실행 미확인"으로 적었습니다.
- **확인 필요 (결과물 3번):** `lib/link-customer-order.ts:543-549` 의 "재시도 가능" 주석과 달리, 손님이 이미 B로 바뀌어 다시 시도해도 회수 분기를 타지 않는 것으로 읽힙니다.
- **고치지 않음:** §5.2 의 `fork/components/loyalty/LinkCustomerCard.tsx` 는 없는 파일입니다. 실제로는 `components/payment/SuccessReceiptAnim.tsx` 안에 있습니다(meros-pos `84e3a7e`). 일감 항목 밖이라 두었습니다.
- **확인 안 함:** §6 "손님 번호 입력 입구 A … 진행 중" 행. 일감 항목 밖입니다.

## "storeport #557 머지 뒤 갱신"으로 남긴 곳
(#557 은 작업 시점에 OPEN)
- §2 회수 전체 (절 머리에 한 줄. §2.3 의 파일 경로만 교체)
- §6 의 환불 · 회수 행
- §3.3 의 회수 금액 계산
- §8 "적립" 행의 환불 회수 부분
- 요약표 "회수(환불)" 행은 손대지 않았고 §2 표시를 따릅니다.

## 선택 1건
- 선택지: §2.3 을 A 그대로 둠 / B 없는 경로만 교체하고 #557 표시
- 채택: B
- 이유: 항목 5 가 §2.3 경로를 지목했고, 파일 경로는 #557 과 무관합니다.

## 실행 증거
- `git worktree add` → `~/projects/curiocity-relay-wts/M1-1212-O`, `git push -u origin M1-1212-O` 종료 0, PR https://github.com/CuriocityDevAi/curiocity-relay/pull/264
- `git diff --stat`: 2 files changed, 70 insertions(+), 33 deletions(-)
- storeport 는 읽기만 했습니다(`git fetch` 종료 0 · `git archive 372f77a` 를 임시 폴더에 풀어 읽음).
- `파일:줄` 표본 19개(`apps/commerce-core/src/`)를 `sed -n` 으로 출력해 모두 해당 코드 줄임을 확인했습니다:
  `lib/loyalty/earn.ts:120·121·262` · `lib/loyalty/expiry-runner.ts:81` · `lib/loyalty/snapshot-earn.ts:123` · `lib/loyalty/recover.ts:94` · `subscribers/loyalty-earn-on-paid.ts:164` · `lib/link-customer-order.ts:203·225·330·416·482·589·643` · `lib/customer-flow/orchestrator.ts:256` · `lib/customer-flow/transitions.ts:95` · `api/admin/pos/settings/route.ts:86` · `types/customer-display.ts:255` · `lib/order-metadata/patch-order-metadata.ts:55`
  추가로 `apps/customer-display` 의 `app/index.tsx:165` · `EarnedPanel.tsx:39·54·63` · `cd-screen-selector.ts:78` 확인.
- 명세 검사 스크립트: 없음 (`scripts/` 의 검사는 sim 용).
- `scripts/build-index.mjs --help` 를 실행했다가 `index.json` 이 다시 만들어져 `git checkout` 으로 되돌렸습니다. 커밋에는 없습니다.
- PR CI(charter · dup-gate): 작성 시점 pending — 미확인.

## 미검증
- 테스트 실행 없음(문서만).
- 결과물 2 · 3번의 실제 재현.
- "화면 미반영" 은 storeport `372f77a` · meros-pos `84e3a7e` 에서 `loyalty_enabled` 를 읽는 앱 코드가 검색되지 않는다는 근거입니다. 열린 브랜치 · PR 은 보지 않았습니다.
- §6 의 실기 여부.

## 이연 순증감
**−3** (새로 미룬 것 4 = #557 뒤 환불 · 회수 갱신 · 캐셔 연결과 흐름 상태 빈틈 확인 · 번호 변경 회수 실패 확인 · §5.2 없는 경로 / 끝낸 것 7 = 리뷰의 명세 6건 · 캐셔 직접 연결 확정)

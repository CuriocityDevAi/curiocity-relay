R0-1216-A · storeport #588 · CHANGES · blocker 1 · nit 2 · 본 head 0e5fe11 · ci-summary 0e5fe11(=head) ❌3 (heavy-cloud 시간 초과 cancelled · heavy-mac-pos/cd 는 그 연쇄 · 제품 탓 아님)

세 번째 CHANGES — 오케가 Kyu 에게 가져갈 것
막힌 길: 잠긴 B 에서 앞 손님이 Skip → 잠금이 풀림 → 건너뜀 화면 `Enter phone number` 단추가 앞 화면 `0` 키 아래쪽과 겹쳐 Continue 없이 키패드가 열리고, 이어 누른 번호가 B 로 제출됨.

쉬운 말 결론
1. 앞선 두 길(키패드로 뜸 · 주문 화면 9 아래 단추)은 막혔고, 6개 화면 크기에서 키를 가장자리까지 눌러도 번호가 나가지 않는다. 정상 손님이 막히는 경우도 못 찾았다.
2. 새 길 하나: 잠긴 동안에도 Skip 은 눌리고 Skip 이 잠금을 푼다. 그다음 화면의 번호 단추가 `0` 키 바로 아래라, 앞 손님이 `0` 을 조금 낮게 누르면 B 주문에 앞 손님 번호가 들어간다.
3. 고칠 방향: 잠긴 동안 Skip 은 B 를 건너뛰되 잠금은 Continue 로만 풀리게 (또는 건너뜀 화면에도 잠금 막). 시험 1개 추가.

## 링크
- PR 리뷰(판정 REQUEST_CHANGES · 같은 계정 PR 이라 GitHub 가 request-changes 를 막아 COMMENT 리뷰로 냄): https://github.com/CuriocityDevAi/storeport/pull/588#pullrequestreview-6371244603
- 중간 결과 코멘트: https://github.com/CuriocityDevAi/storeport/pull/588#issuecomment-7770779335

## 1. 앞선 재현 전/후 (흉내 서버가 받은 번호 요청 건수)
| 재현 | 앞 (CHANGES 때) | 지금 0e5fe11 |
|---|---|---|
| (가) `12` 뒤 B 키패드로 뜸 · 이어 누름 + OK | 뒷부분이 B 에 붙음 | 0 건 · B partial 없음 |
| (나) B 가 주문 화면 · 9 아래 `Enter phone number →` (1180×820 · 1210×834 · 1024×768) | 잠금 없는 키패드 열림 | 0 건 (PR 시험 3건 통과) |

## 2. 화면 × 자리 (번호 요청 건수)
| B 가 뜬 화면 | 누른 자리 | 번호 요청 |
|---|---|---|
| 키패드 · 6개 크기(1180×820 · 820×1180 · 744×1133 · 1133×744 · 1024×768 · 768×1024) | 키 10 · 지우기 · OK (가장자리 9점) + 끝까지 스크롤 뒤 다시 | 0 |
| 주문 화면 · QR · 건너뜀 · 번호 확인 | 같은 sweep (PR 시험) | 0 |
| 결제 완료 → 3.5초 뒤 키패드 | sweep | 0 · Continue 뒤 정상 submit@B |
| 최초 화면 5초 거친 뒤 C 키패드 | sweep | 0 (잠금 유지) |
| 조회 실패 2회 뒤 B 키패드 | sweep | 0 (잠금 유지) |
| 키 자리 3회 연타 (Continue 우연히 눌림?) | 키 13자리 가운데 | 0 · 안내 그대로 |
| **잠긴 B 키패드 → Skip → 건너뜀 화면** | `0` 키 아래쪽(가운데 3px 아래부터) → 숫자 + OK | **skip · start_entry · submit_phone@snap_B 1건 (blocker)** |
| 같은 순서 · 키 가운데만 | 3456789 + OK / 0812345678 + OK | 0 (단추 y 453 > 0 키 가운데 y 450) |
| 같은 순서 · 820×1180 | 단추 x 417~677 y 633~688 · 키와 안 겹침 | 0 |

## 3. Continue 자리 (Continue · key-1 · OK)
| 화면 | Continue x / y | key-1 y | OK y | 겹침 |
|---|---|---|---|---|
| 1180×820 | 1021~1149 / 13~77 | 175 | 415~485 | 없음 |
| 820×1180 | 661~789 / 13~77 | 175 | 415~485 | 없음 |
| 744×1133 | 585~713 / 13~77 | 175 | 415~485 | 없음 |
| 768×1024 | 609~737 / 13~77 | 175 | 415~485 | 없음 |
| 1133×744 | 974~1102 / -63~1 | 175 | 415~485 | 없음 · 처음엔 화면 위로 밀려 안 보임(nit) |
| 1024×768 | 865~993 / -39~25 | 175 | 415~485 | 없음 · 위쪽 잘림(nit) |
(1133×744 · 1024×768 의 y 는 끝까지 스크롤한 상태에서 잰 값)

## 4. 정상 손님
- PR 시험 "잠기면 안 되는 때"(같은 주문 다시 그림 · 조회 한 번 실패 · 아무 숫자 안 누름/다 지움 · A 제출·B Skip 뒤 · 최초 화면 30초) 모두 통과(단독 재실행).
- 결제 완료 뒤 잠김 → Continue → 번호 → OK → submit_phone@snap_B 정상(P5).
- 새 글자: "The order has changed." = 주문이 바뀌었어요 · "Tap Continue to enter your number." = 번호를 넣으려면 Continue 를 누르세요 · "Continue" = 계속.

## 5. 시험 · CI (실제로 돌린 명령)
| 명령 | 종료 | 합계 |
|---|---|---|
| `pnpm install --frozen-lockfile --filter customer-display...` | 0 | — |
| `npx vitest run` (apps/customer-display) | 0 | 696 passed |
| `pnpm build:web` | 0 | Exported: dist |
| `CI=1 npx playwright test` (전체) | 1 | 292 passed · 9 failed · 8 skipped — 탐침 시험과 동시 실행(부하) |
| 실패 9건만 단독 재실행 | 0 | 16 passed (루프 포함) → 전체 301 통과 · 8 건너뜀 주장과 일치 |
| 탐침 `e2e/r0-probe.spec.ts` (커밋 안 함 · 포트 4181) | P2 실패(=blocker 재현) · P1·P3~P9 통과 · P10 재현 로그 | |
| commerce-core 통합 시험 | 미검증 (임시 DB 안 띄움) | |

| CI 체크 (2026-12-14 run 49194631723 · head 0e5fe11) | 결과 | 원인 |
|---|---|---|
| check · markers-and-forbidden · changes-filter · route · fork e2e-cd-pos 트리거 | ✅ | |
| heavy-cloud | ❌ cancelled 35m19s | 시간 초과 (#590 이 고치는 중) |
| heavy-mac-pos · heavy-mac-cd | ❌ 15~16s | 로그 "heavy-cloud = cancelled" 게이트 — 제품 탓 아님 |
- 서버 파일(register_session/service.ts · lifecycle.ts): 이 PR diff 에 없음.

## 기타
- 코드 수정 없음 · 실제 Xendit/DB/Air 서버(8093~8098) 안 씀 · 가짜 번호만 · PIN 없음.
- 이연 순증감: 0 (새로 미룬 것 1: commerce-core 통합 시험 미검증 − 끝낸 미룬 것 1: 앞선 CHANGES 두 길 확인).
- 소요 약 40분.

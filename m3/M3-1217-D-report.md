M3-1217-D · 착지 · storeport PR #600 · 영수증 칸 합치기 · 포인트 덮임 main 60회 → 가지 0회

## 쉬운 말 결론
1. QR 손님 약 40명 중 1명꼴로 포인트는 쌓였는데 손님 화면이 0("Payment complete")으로 보이던 것을 고쳤다. 결제 처리와 적립이 같은 영수증 칸을 통째로 덮어쓰던 네 곳을 "바뀐 값만 DB 가 한 번에 합치기"로 바꿨다.
2. 시험에서 두 일을 억지로 겹쳤더니 main 은 60번 모두 손님 화면 포인트가 사라졌고(빨강), 고친 가지는 60번 모두 320 이 남았다(초록). 포인트 적립 규칙은 그대로다.
3. 머지 전 남은 것: 무거운 CI(heavy-cloud · fork e2e)는 아직 돌아가는 중이고, Kyu 실기(개발 서버 배포 뒤 iPad 에서 번호 확인 손님 QR 결제 → "Points earned!" + 포인트가 보이면 정상)가 남았다.

## 무엇을 했나
- 리포 storeport · 가지 `M3-1217-D` (main `35a2bc0` 기준) · 커밋 `c6a9e82` · 워크트리 `~/curiocity-live/storeport-wts/M3-1217-D`
- PR: https://github.com/CuriocityDevAi/storeport/pull/600 (머지 안 함)
- 고친 곳 4개 (모두 `receipt = coalesce(receipt,'{}') || 바뀐 값`):
  1. `service.ts` `patchSnapshotReceiptByOrder`
  2. `service.ts` `markSnapshotPaid` (포인트 · 잔액 0 과 번호 null 은 넣지 않음 · 칸이 아예 없을 때만 0 으로 채움)
  3. `loyalty-earn-on-paid.ts` (포인트 · 잔액만 · `payment_method ?? "cash"` 뺌) → 고친 1번을 부름
  4. `link-customer-order.ts` (포인트 · 잔액 · 가린 번호만) → 고친 1번을 부름
- 새 시험 `integration-tests/pos/m3-1217-d-receipt-merge.spec.ts` (억지 겹치기 3길 + (b) 번호/QRIS 지킴 + 같은 손님 세 번에 화면 값 확인) · `docs/feature-map.yaml` 1줄
- ⚠ 발부 파일 목록 밖: 단위 시험 3개(`m0-1129-j-mark-paid-earned-preserve` · `m0-1130-a-loyalty-earn-preconfirm` · `m0-1130-a-loyalty-scenarios`)가 옛 ORM 통째 쓰기를 mock 으로 보고 있어 새 경로에 맞췄다(보는 값은 그대로). M0-1217-F(#598 · 열림)는 이 파일들과 `service.ts` 를 안 건드려 겹침 없음. PR 본문에 "M0-1217-F 와 같은 파일 · 다른 함수" 적음.
- `service.ts` 바뀐 줄은 두 함수 안뿐(diff hunk 1291~1346 · 1903~1912).

## 선택지 · 채택 · 이유
- 선택지: A) DB 한 문장 합치기 · B) 네 곳 같은 잠금 · C) 쓰기 직전 다시 읽기
- 채택: A (M1-1214-N 4절 권장안). 적립 · 링크는 새 메서드 대신 고친 `patchSnapshotReceiptByOrder` 재사용.
- 이유: B 는 네 곳이 모두 같은 잠금을 잡아야 하고 C 는 틈을 없애지 못함. A 는 같은 파일 늦은 적립 알림이 이미 쓰는 방식.

## 발견 (b) "영수증 번호 지워짐"은 억지 재현 안 됨
Medusa `update` 가 JSON 키를 합쳐 넣는다(`mergeObjectProperties: true` · `@medusajs/utils` mikro-orm-repository.js:226). 그래서 키가 지워지는 틈은 ORM 안의 읽기→쓰기 사이뿐이라 시험 바깥에서 멈춰 세울 수 없었다 — main 에서도 (b) 칸은 초록. 이번 고침(DB 한 문장)이 그 틈도 없앤다. (b) 칸은 "적립이 Cash 를 적거나 번호를 지우지 않는지" 지키는 칸으로 남겼다.

## 실측 (실제로 친 명령 · `apps/commerce-core` 에서)
| 명령 | 종료 코드 | 합계 | 로그 |
|---|---|---|---|
| `M3_1217_D_REPEAT=3 bash scripts/it.sh m3-1217-d` (main 코드) | 1 | 4 실패 · 1 통과 — (a) 3칸 9/9 덮임 + "세 번" 칸 저절로 1번 null | `~/curiocity-live/m3-1217-d-logs/main-r3.log` |
| `M3_1217_D_REPEAT=20 bash scripts/it.sh m3-1217-d` (main 코드) | 1 | 3 실패 · 2 통과 — 덮임 **60/60** | `…/main-r20.log` |
| `M3_1217_D_REPEAT=20 bash scripts/it.sh m3-1217-d` (가지) | 0 | 5/5 통과 — 덮임 **0/60** | `…/branch-r20.log` |
| `M3_1217_D_REPEAT=5 …` ((1)만 되돌린 scratch · 커밋 안 함) | 1 | 2 실패(웹훅 · tenders 덮기) · 3 통과 | `…/break1-r5.log` |
| `bash scripts/it.sh m0-1216-b-handover-during-entry` | 0 | 2/2 | `…/it-m0-1216-b-handover-during-entry.log` |
| `bash scripts/it.sh cd-occupancy-server` | 0 | 15/15 | `…/it-cd-occupancy-server.log` |
| `bash scripts/it.sh loyalty/` | 0 | 28/28 파일 · 418 테스트 | `…/it-loyalty.log` |
| `npm test` (단위 전체) | 0 | 93 스위트 · 1138 통과 · 1 건너뜀 | `…/unit.log` |
| `pnpm run check:pr` (리포 루트) | 0 | PASS 5 · FAIL 0 | `…/check-pr.log` |
| `gh pr checks 600` | — | check · markers-and-forbidden · route · changes-filter 통과 / heavy-cloud · fork e2e-cd-pos 트리거 진행 중 | — |

- `npx tsc --noEmit` 은 check:pr 의 typecheck 로 통과.
- 실제 POS · 개발 서버 배포 · Xendit 호출 없음(흉내). 임시 DB 는 it.sh 가 정리.

## 남긴 것 / 미검증
- `snapshot.loyalty` 칸(`src/lib/customer-flow/orchestrator.ts:433` · `:546`)도 `{...prevLoyalty}` 로 읽고 통째로 쓰는 같은 꼴 — 고치지 않음, PR "남긴 것"에 적음.
- 미검증: 실제 iPad 손님 화면 · 개발/운영 서버 빈도 · 카드 결제 억지 겹치기 · 무거운 CI 결과(진행 중).

## 이연 순증감
0 (새로 미룸 1: `loyalty` 칸 같은 꼴 · 끝냄 1: M1-1214-N 이 미룬 "네 곳 고치기")

# M0-1213-P · 판정: 둘 다 옮김 (막힌 것 없음 · 머지는 안 함)

## 쉬운 말 결론
1. 승인된 PR 두 개(#568 서랍 현금 · fork #356 QR 환불 확인 화면)를 지금 main/master 위로 옮겼고, 둘 다 GitHub 에서 `MERGEABLE` 입니다.
2. 코드 내용은 바뀌지 않았고 설명 문서 한 곳만 충돌을 풀었습니다. 다시 돌린 시험은 전부 통과했습니다. CI 는 시작만 확인했고 초록은 아직입니다.

## 새 head
- storeport #568: `7817e09c7fd131badc573006c1b7588396c34d14` (main `37b2223` 을 merge 커밋 1개로)
- fork #356: `05f380e824b13540d8c5ca7ed6267b94dbdde700` (master `a6cd22b` 위로 rebase · base `master`)

## 충돌 푼 자리
- #568: 1곳 · `docs/feature-map.yaml:289` (`pos-void-refund` 요약 한 줄). main 의 문장(`/qris-refund-resolve` 설명 추가)을 바탕으로, 이 PR 의 서랍 문장(`-실제로 나간 현금 몫` · 반품/Void 같은 규칙 · `cash_out_amount`)을 합쳤습니다.
  - 병합 결과를 `git merge-tree` 자동 병합과 비교하니 다른 파일은 이 파일뿐입니다(커밋 훅 prettier 로 바뀐 것 없음).
  - DB 마이그레이션: 이 PR 에는 추가가 없습니다. #567 은 이미 브랜치에 들어 있어 순서·이름 겹침이 없습니다.
- fork #356: 0곳. `git rebase --onto origin/master 5acee64` (5acee64 = #355 의 옛 head 확인). `range-diff` 3개 커밋 모두 `=`. 바뀐 파일은 #356 자기 파일 11개뿐입니다.
- 두 PR 본문 맨 위에 옮긴 시각 · 새 head · 충돌 파일 수를 적었습니다.

## 시험 결과
로그 폴더: `/private/tmp/claude-501/s/798165580309/scratchpad/` (임시 폴더라 지워질 수 있음)

| 대상 | 명령 | 결과 |
|---|---|---|
| #568 통합 시험 13파일 (로컬 Postgres 임시 DB) | `bash scripts/it.sh <이름>` | 196 통과 / 0 실패 · 전부 rc=0 (`it-summary.txt`, `it-*.log`) |
| #568 QR 환불 단위 시험 3파일 | `npx jest --testPathPattern='xendit-refund-simulate\|m2-1213-h-refund\|qris-xendit-bd'` | 55 통과 |
| #568 타입 검사 (commerce-core) | `npx tsc --noEmit` | rc=0 · 에러 0 |
| fork #356 단위 시험 | `npx vitest run __tests__/m0-1213-k-qris-refund-resolve.test.ts` | 20 통과 · rc=0 |
| fork #356 e2e (+ #355 cash-out) | `expo export -p web` 뒤 `PW_PORT=4356 npx playwright test <2파일>` | 27 통과 · rc=0 (`e2e.log`) |

- 통합 시험 13파일: `m0-1213-i-drawer` 36 · `net-refund-preview-small` 4 · `refund-qris-tender` 4 · `refund-retry-qris` 46 · `m0-1203-f-return` 2 · `m2-1212-l-void` 47 · `void-refund-restock` 6 · `partial-refund-anytime` 3 · `refund-decision-bc` 3 · `refund-receipt-kind` 4 · `refund-ghost` 5 · `m0-1212-i-refund-recover-api` 30 · `refund-recover` 6 (recover-api 는 이름 패턴 때문에 두 번 돌았고 합계에는 한 번만 셈).
- e2e 로그의 `unmocked: ... api.meros.id` 는 시험의 가짜 응답이 받은 것이라 실제 서버로 나가지 않습니다(`e2e/helpers/api-mocks.ts:45-47`).
- CI (12:13 WIB): #568 은 대기열(QUEUED). #356 은 lint · unit · flow · assertions 성공, playwright 진행 중.

## 리뷰를 다시 받아야 할 만큼 바뀐 곳
**없다.** #568 은 코드가 자동 병합 그대로이고 손댄 것은 문서 한 줄입니다. #356 은 `range-diff` 로 커밋 3개가 승인된 것과 같습니다. 두 PR 모두 main/master 쪽 새 변경과 겹친 코드 파일이 없습니다.

## R0-1213-U nit 2 (고치지 않음)
**옮긴 뒤에도 그대로입니다.** 서버 `GET /admin/pos/orders/:id` 의 `qris_refund_unresolved` 는 배열 `[{payment_id, amount, at}]` 이고, fork `lib/qris-refund-resolve.ts` 는 `{결제번호: {reference_id, amount}}` 를 기대합니다. 지금 주문 화면은 `sdk.admin.order.retrieve`(`api/hooks/orders.ts:76`)를 써서 이 칸이 없는 응답을 받고 `metadata` 로 판단하므로 당장 영향은 없어 보입니다(코드로만 확인). 화면이 POS 경로를 읽도록 바뀌면 깨집니다.

## 미검증
- CI 최종 초록.
- 실제 Xendit · 실제 태블릿 · 개발/운영 서버.
- 옮긴 두 head 를 서로 붙여 돌리는 시험(실제 서버 + 화면)은 다시 하지 않았습니다.
- 통합 시험은 환불·서랍 관련 13파일만 돌렸고 전체 묶음은 CI 몫입니다.

## 배포 순서 메모
fork #356 은 서버(#566) 배포 뒤에 배포해야 합니다(기존 PR 본문 그대로). #568 은 원장 대사(Kyu 12-13 답 14)에 따라 새 POS 앱 설치를 기다릴 필요가 없습니다.

## 이연 순증감
0 (새로 미룬 것 0 − 끝낸 미룬 것 0)

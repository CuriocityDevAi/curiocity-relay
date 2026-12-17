M0-1217-L · 착지 · storeport PR #605 · NET 환불 회수 도중 죽어도 더 안 걷음 · 미리보기 같은 값(② 미착지 · 범위 밖 시험에 막힘)
- **덜 돌려준 환불(NET)의 회수가 도중에 죽어도, 다음 환불 때 손님 포인트를 더 걷지 않습니다.** 실측은 안 죽은 경우 260 · main 319 · 이 가지 260 입니다.
- **방법:** 회수할 때 포인트 장부 줄(note)과 빚 줄(meta)에 "요구한 포인트 · 덜 돌려준 돈"을 같이 적습니다. 기록이 사라져도 이 값으로 정확히 되살립니다. DB 구조는 바꾸지 않았고, 평소 회수 금액도 그대로입니다.
- **미리보기 금액 맞추기(②)는 만들었지만 이번 PR 에는 넣지 않았습니다.** 넣으면 범위 밖 시험(m0-1212-i)의 옛 기대값 하나가 빨강이 됩니다. 그 시험이 기대하는 값 자체가 미리보기 과대 버그입니다. 그 시험을 고칠 다음 발부가 필요하고, 넣을 diff 는 PR 본문 "남긴 것"에 있습니다.

## 막힌 것 (②만)
- ② 를 넣으면 `integration-tests/loyalty/m0-1212-i-refund-recover-api.spec.ts` 의 "회수 기록이 없는 주문(적립 640 이 그대로)도 나머지 확인 환불 → 빚 0" 이 빨강이 됩니다(부족분 640 → 320).
- 그 시험은 기록을 지우고 320 을 다시 넣어 주지만, 옛 회수 장부 줄은 남겨 둡니다. 실제 회수는 #601 부터 그 줄을 세므로 요구가 320 이고, 미리보기만 640 입니다. 그래서 main 에서도 손님이 현금 320 을 덜 받습니다.
- 이 파일은 M0-1217-L 파일 주인 범위 밖입니다. 오케가 후속 발부로 그 시험의 재현(장부 줄도 지우기) 또는 기대값을 바꾸고 ② diff 를 넣으면 풀립니다.

## 선택지 · 채택 · 이유 (고침 ①)
- 선택지: (가) 장부 · 빚 줄에 withheld 를 같이 적기 (나) 기록을 장부보다 먼저 쓰기(write-ahead).
- 채택: (가). `debitAccounts` 가 metadata 를 버려서 장부 줄은 `note` 에, 빚 줄은 기존 `meta` 칸에 적습니다.
- 이유: 장부를 쓰는 같은 줄에 함께 들어가므로 중간에 죽을 틈이 없습니다. (나)는 "기록은 있는데 장부는 안 깎임"이라는 새 틈이 생기고, M1-1217-K 기존 시험의 의미도 바뀝니다.

## 실측 (워크트리 ~/curiocity-live/storeport-wts/M0-1217-L · 가지 M0-1217-L · HEAD 9325e82 · 로컬 Postgres 임시 DB)
| 단계 | 명령 | 종료 | 합계 |
|---|---|---|---|
| main 빨강 | `npx jest recover-ledger-guard` (새 경우 · 코드 main) | 1 | 3 실패 7 통과 (r2 requested 219 · 미리보기 320) |
| main 빨강 | `bash scripts/it.sh m0-1217-l` (코드 main) | 1 | 1 실패 1 통과 · `{"base":[260,160],"crash":[319,319]}` |
| 가지 (①+②) | `npx jest recover-ledger-guard preview-recover` | 0 | 31/31 |
| 가지 (①+②) | `it.sh m0-1217-l` | 0 | 2/2 · `{"crash":[260,160]}` |
| 가지 (①+②) | `it.sh refund-recover` · `it.sh m0-1212-i` | 1 · 1 | 각 1 실패(위 범위 밖 시험) → ② 를 뺌 |
| 망가뜨리기 ① (note 줄 뺌 · 커밋 안 함) | `npx jest recover-ledger-guard` · `it.sh m0-1217-l` | 1 · 1 | 단위 2 실패 · 통합 crash 319 → 잡음 |
| 망가뜨리기 ② (미리보기 되살리기 뺌) | `npx jest recover-ledger-guard` | 1 | 2 실패 → 잡음 |
| 최종 (① 만) | `npx jest recover-ledger-guard` | 0 | 8/8 |
| 최종 | `bash scripts/it.sh m0-1217-l` | 0 | 2/2 · `{"base":[260,160],"crash":[260,319]}` |
| 최종 | `bash scripts/it.sh m1-1217-k` | 0 | 4/4 |
| 최종 | `bash scripts/it.sh refund-recover` | 0 | 30 + 6 |
| 최종 | `bash scripts/it.sh link-earn` | 0 | 7/7 |
| 최종 | `bash scripts/it.sh m0-1212-i` | 0 | 30/30 |
| 최종 | `pnpm test` (commerce-core 단위) | 0 | 94 묶음 · 1146 통과 · 1 건너뜀 |
| 최종 | `npx tsc --noEmit` | 0 | 오류 0 |
| 최종 | `git merge-tree --write-tree origin/main HEAD` (main 9c2fc96) | 0 | 충돌 없음 |
| PR CI | `gh pr checks 605` (push 2분 뒤) | — | Check · markers-and-forbidden pass · 나머지 pending → **CI 초록 미검증** |

로그: `/private/tmp/claude-501/s/942723476842/scratchpad/m0-1217-l-logs/` (unit-main-red, it-main-red, unit-branch, mut1-*, mut2-unit, final-it-*, unit-all-final, tsc-final, fix2-preview.patch). 이 폴더는 세션 임시 폴더라 지워질 수 있습니다.

## 건드린 파일
- `apps/commerce-core/src/lib/loyalty/recover.ts`
- `apps/commerce-core/src/lib/loyalty/__tests__/recover-ledger-guard.unit.spec.ts` (새 경우 1건 · mock 이 note 를 보관하도록 1줄)
- `apps/commerce-core/integration-tests/loyalty/m0-1217-l-net-recover-crash.spec.ts` (신규)
- `recover-rule.ts` 는 바꾸지 않았습니다. 미리보기는 `apps/commerce-core/src/lib/loyalty/preview-recover.ts` 의 `previewRecoverForOrder` 이며, 이 PR 에서는 바꾸지 않았습니다.

## 미검증
- PR CI 전체 초록(heavy 포함)은 아직 돌고 있어 확인하지 못했습니다.
- 실제 POS · 개발 서버 · Railway · Xendit 는 쓰지 않았습니다. 서버 내부 고침이라 Kyu 실기는 없습니다.
- 잔액 0 인 NET 환불(장부 줄 · 빚 줄이 모두 없는 회수)은 중간에 쓰는 것이 기록 하나뿐이라 "도중 죽음" 틈이 없습니다. 다만 그 기록 저장이 실패하면 흔적이 남지 않습니다(main 과 같음 · 시험 안 함).

## 이연 순증감
- 이번에 끝낸 미룬 것 1건: ① NET 회수 도중 죽음의 과다 회수.
- 이번에 새로 미룬 것 1건: ② 미리보기 되살리기 연결(m0-1212-i 시험 수정이 필요해 범위 밖).
- 순증감 = **0**

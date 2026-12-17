M1-1217-U · 착지 · storeport PR #610 · 조회 실패 뒤 재시도 합계 320(목표 320) · 새 head b208290

쉬운 말 결론
1. 장부를 못 읽어 "덜 돌려준 돈만" 적어 둔 환불 줄을 이제 끝난 것으로 보지 않아서, 리뷰가 찾은 경우에 손님이 420(적립보다 100 많음) 대신 정확히 320 을 냅니다.
2. 같은 환불을 다시 시도하면 장부를 다시 읽어 바르게 고쳐 쓰고, 이미 깎은 포인트는 다시 깎지 않습니다. 그래서 남은 몫 100 도 다음 환불을 기다리지 않고 바로 걷습니다(nit 1).
3. 시험은 고치기 전 빨강 3개, 고친 뒤 15/15 초록입니다. 로컬 시험은 모두 초록이고, CI heavy-mac 둘은 13:05 WIB까지 pending 이라 미검증입니다.

## 바뀐 것
- 파일: `apps/commerce-core/src/lib/loyalty/recover.ts`(idempotent 확인 · restoreUnrecordedRecovers), `apps/commerce-core/src/lib/loyalty/__tests__/recover-ledger-guard.unit.spec.ts`(+3 시험). preview-recover.ts 는 고치지 않았습니다. 새 파일은 없습니다.
- 커밋: ae871d3 (고침 + 시험) · b208290 (origin/main 167eefc 병합 · 충돌 없음). 로컬 브랜치 M1-1217-U → `git push origin HEAD:M1-1217-S` 로 올렸습니다. M1-1217-S 이름은 다른 워크트리가 쓰고 있어서 이렇게 했습니다. 새 PR 없음 · 머지 안 함.
- 워크트리: ~/curiocity-live/storeport-wts/M1-1217-U

## 선택지 · 채택 · 이유
- (가) 같은 ref 재시도 때 ledger_lookup_failed 자리표시를 빼고 다시 계산합니다. (나) 되살리기에서 자리표시 ref 에 장부 줄이 있으면 장부 값으로 바꿔 셉니다.
- 둘 다 채택했습니다. (가)만으로는 리뷰 재현 순서(같은 ref 재시도 없이 바로 r2)가 그대로 420 입니다(망가뜨리기 ①로 확인). (나)만으로는 nit 1(같은 ref 재시도 no-op)이 남습니다(망가뜨리기 ②로 확인).
- 미리보기도 같은 restoreUnrecordedRecovers 를 거치므로 preview-recover.ts 는 고치지 않았습니다.

## 실측 (명령 · 종료 · 합계 · 로그는 ~/curiocity-live/m1-1217-u-logs/)
| 명령 | 종료 | 합계 | 로그 |
|---|---|---|---|
| 고치기 전 recover.ts(38481ee) + 새 시험 `npx jest recover-ledger-guard` | 1 | 3 failed · 12 passed (r2 요구 260 → 합계 420) | red-before.log |
| `npx jest recover-ledger-guard` | 0 | 15/15 | unit-guard.log |
| `npx jest preview-recover-restore` | 0 | 4/4 | unit-preview.log |
| `bash scripts/it.sh m0-1212-i` | 0 | 30/30 | it-m0-1212-i.log |
| `bash scripts/it.sh m0-1217-l` | 0 | 2/2 | it-m0-1217-l.log |
| `bash scripts/it.sh m1-1217-k` | 0 | 4/4 | it-m1-1217-k.log |
| `bash scripts/it.sh refund-recover` | 0 | 30 + 6 | it-refund-recover.log |
| `bash scripts/it.sh link-earn` | 0 | 7/7 | it-link-earn.log |
| `pnpm test` (commerce-core) | 0 | 95 suites · 1157 passed · 1 skipped | unit-all.log |
| `npx tsc --noEmit` | 0 | 오류 0 | tsc.log |
| 망가뜨리기 ① 되살리기에서 자리표시를 "기록됨"으로 (scratch · 커밋 안 함) | 1 | 1 failed (420 시험) | mut1-restore-off.log |
| 망가뜨리기 ② 같은 ref 자리표시 확인 끄기 (scratch · 커밋 안 함) | 1 | 2 failed (재시도 · nit 1) | mut2-idem-off.log |
| 병합 뒤 jest guard+preview / tsc / it.sh m1-1217-k | 0/0/0 | 19/19 · 0 · 4/4 | unit-after-merge.log 등 |
| `npm run check:pr` | 0 | PASS=5 FAIL=0 | precheck.log |
| `gh pr checks 610` (12:57 ~ 13:05 WIB, 약 8분 기다림) | — | check · changes-filter · markers · route pass · heavy-cloud skipping · **heavy-mac-cd/pos pending → 미검증** | — |

- 그대로여야 할 것(평소 260 · M0-1217-L 도중 죽음 260 · 조회 실패 단독 320 · 같은 ref max 고침 160)은 기존 12개 시험이 모두 초록입니다.
- PR #610 본문에 "R0-1217-AI 고침" 절(쉬운 말 3줄 · 빨강→초록 표 · 선택지/채택/이유)을 더했습니다. "남은 것" 둘째 줄은 고침으로 표시했습니다.

## 이연 순증감
- 새로 미룬 것 0 − 이번에 끝낸 미룬 것 1(#610 "남은 것" 둘째 줄 = 겹침 경우) = **−1**
- 남은 미검증: CI heavy-mac-cd · heavy-mac-pos (iMac 줄 대기)

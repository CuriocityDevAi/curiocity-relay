M0-1213-B · 완료 — relay PR #264 재리뷰 **APPROVE · blocker 0 · nit 6** (머지 안 함)

**쉬운 말 결론**
1. 적립 명세의 무거운 잘못 3개는 모두 고쳐졌고, Kyu 가 하지 않은 말이 Kyu 말로 남은 곳은 찾지 못했습니다.
2. 환불 때 가져가는 포인트 계산을 실제 코드로 돌려 보니 명세의 예시 숫자와 모두 같아서, 머지해도 됩니다.
3. Kyu 에게 물을 두 질문(일부 환불 · 취소 주문 적립)에는 예시 숫자가 없어, 아래 문장으로 물으시길 권합니다.

PR 코멘트(판정 표 · 인용 대조 표 · 계산 결과 전부): https://github.com/CuriocityDevAi/curiocity-relay/pull/264#issuecomment-7657624064

## Kyu 에게 물을 권장 문장
- D1: "2개 Rp 64,000 을 사서 640 포인트를 받은 손님이 1개(32,000)를 환불하면 320 을 가져갑니다(320 남음). 이대로 할까요, 다른 규칙으로 할까요?"
- D2: "취소하거나 전액 환불한 Rp 64,000 주문에 나중에 번호를 붙이면 0 포인트, 절반 환불한 주문이면 320 포인트만 쌓습니다. 이대로 할까요?"

## 머지 뒤 고칠 것 (nit 6)
1. D1 · D2 에 예시 숫자 없음(위 문장).
2. §8 · INDEX "#558 열림" → 머지됨(`3f8d996`).
3. §2.5 분할 결제 두 배 적립 "원인 미상 · 일감 없음" → 원인 확정(M1-1212-Q) · M1-1213-B 진행.
4. #558 로 밀린 줄: `snapshot-earn.ts:119-126` → `:154-159` · `orchestrator.ts:256-` → `:308-`.
5. 요약표 11-15 근거 `:39` → `:38` (이 PR 전부터).
6. Re-enter 행의 "앞선 환불 몫은 B 에서 차감"은 Kyu 결정이 아닌 코드 동작(D1 에 따름)으로 표시.

## 증거
- 대상: 명세 `bf44a35fa` · relay `origin/main` `cb15f51ef` · storeport `origin/main` `3f8d996`.
- 계산: `recover.ts` · `recover-rule.ts` · `payment-utils.ts` 를 esbuild 로 묶어 가짜 DB 실행, `exit=0`. 예시 표 전 행 일치 · 반례 640 · 320 확인. 번호 변경은 호출 순서를 흉내 낸 것(`link-customer-order.ts` 는 안 돌림). 스크립트: `/private/tmp/claude-501/s/782318564386/scratchpad/sim/src/sim.ts`(임시 폴더 · 지워질 수 있음).
- 인용 대조: 원장 파일에 글자 검색(`q.py`) — 인용 12건 일치 · "1,2,3,4,5" 는 11-25 원장에 없음(삭제가 맞음).
- `gh pr view 264`: `bf44a35fa MERGEABLE CLEAN charter=SUCCESS dup-gate=SUCCESS` · `git merge-tree` 종료 코드 0.
- 코드 · 문서 수정과 커밋 없음. worktree `~/projects/curiocity-relay-wts/M0-1213-B` 는 남겨 둠.

## 미검증
실제 DB · 운영 배포 · POS 실기 · storeport 테스트 · 명세에 적힌 재현 절차 3건 실행 · 안 바뀐 `파일:줄` 전체 재대조.

## 이연 순증감
+6 (새로 미룬 nit 6 − 끝낸 미룬 것 0)

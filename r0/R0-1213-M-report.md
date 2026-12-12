R0-1213-M · relay #266 · APPROVE · blocker 0 · nit 9

**쉬운 말 결론**
1. 적립 명세에 Kyu 가 하지 않은 말이 Kyu 결정으로 적힌 곳은 없습니다. 머지해도 됩니다.
2. 실기 표의 640 · 320 · 0 은 적립 기준이 "세금 빼고(Paid pre-tax)"일 때 맞습니다. 코드 기본값이면 704 · 352 가 나옵니다.
3. Kyu 에게 넘기기 전에 개발 서버 Admin → Loyalty → Earn base 를 확인해 주세요. 저장됐다는 기록을 찾지 못했습니다.

PR 코멘트: https://github.com/CuriocityDevAi/curiocity-relay/pull/266#issuecomment-7660637114

## 실측
- 대상 head `6e67fc1` · 기준 storeport `13c076c` · meros-pos `1e5e391`
- `recover-rule.ts` + `receipt-preview.ts` esbuild 실행 exit 0 · 로그는 화면 출력만 남음(스크립트 `/private/tmp/claude-501/s/208947530328/scratchpad/sim/run.ts`)
  - pre-tax: 640 (PB1 0% · 10%) / 기본값 `paid_non_credit` + PB1 10%: 704
  - 받은 돈 70,400: 절반 320 · 전액 640 · 세금 뺀 32,000 만 환불 시 290
- `git merge-tree` 통과 · CI charter · dup-gate SUCCESS
- storeport #557~#562 MERGED · #563 · #564 OPEN (#563 은 R0-1213-L APPROVE)

## 머지 뒤 고칠 것 (다음 명세 일감 · 전문은 PR 코멘트 5절)
Earn base 전제와 PB1 금액 / 1개 반품에는 확인창 없음 / 버튼 순서 / 31줄 `:991`→`:979` 와 `/refund` 메모 / 22:00 뒤 번호 붙이기 거절 / "오케 기본값"→"오케 권장" / D2·D3·D8 예시 표기 / #563 상태 / 한계 표의 POS 안내 문구 누락

## 판단 1건
- 선택지: Earn base 전제 누락을 CHANGES 로 / APPROVE + 사전 확인. 채택: APPROVE.
- 이유: 11-16 Kyu 결정이 "세금 빼고"이고 고칠 곳이 한 줄이라, 오케가 설정만 확인하면 아침 실기에 쓸 수 있음.

## 미검증
개발 서버 설정 · 배포 여부 / POS · 손님 화면 실기 / 실제 DB / `earnForOrder` · `linkCustomerToOrder` 직접 실행 / QR 400 · Admin 미회수 직접 재현

## 그 밖
- 리포 수정 · 커밋 · 머지 없음. 리뷰용 worktree `~/projects/curiocity-relay-wts/R0-1213-M` (detached)는 남아 있음.
- 어설션 파일: 문서 리뷰 · 커밋 금지라 추가하지 않음.
- 이연 순증감: **+9** (새로 미룬 nit 9 − 끝낸 0)

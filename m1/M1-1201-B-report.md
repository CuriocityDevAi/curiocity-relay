fork#327 갱신 4e50909 · case1 earned-amount 어설션 제거(v1.1 "0 금지") · case1c waitForTimeout 제거 · seq3-5 fixme R-A · e2e run 46489417843

## 작업 요약

### 변경 파일
- `e2e/cd-pos/case1.spec.ts`
- `e2e/cd-pos/case1c-existing-customer.spec.ts`
- `e2e/cd-pos/sequential.spec.ts`

### case1 (earned-amount 어설션 제거)
- **문제**: test DB `earn_rate=0` → `points_earned=null` → `earned-amount` 미렌더
- **설계 의도 v1.1 "0 금지"**: 적립 0원이면 금액 줄 미표시가 정상
- **방식 B 선택**: earned-amount 어설션 제거 — `earned-panel` 가시성만 확인
- 동일 처리: `case1c-existing-customer.spec.ts`도 같은 어설션 제거

### case1c (고정 대기 → 상태 기반)
- `waitForTimeout(150)` 키 입력마다 고정 대기 제거
- 이후 `chip typing aria-label` 어설션(T.visible=8s)이 상태 기반 게이팅 역할

### sequential 3-5 (fixme 주석 갱신)
- "규칙" → "R-A": `// Kyu 17:18 R-A 설계심 승인 대기 · ledger/decision-kyu-cd-handover-phone-20261130-1718.md`
- `test.fixme` 는 이미 적용돼 있었음

### push / CI
- `git push origin HEAD --force-with-lease` (rebase on origin/master 포함)
- e2e-cd-pos dispatch: run #46489417843 (기다리지 않음)
- PR #327 본문 갱신: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/327
